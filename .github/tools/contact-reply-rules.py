"""Prepare the reply extension; apply only the explicitly approved exact candidate."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path

spec=importlib.util.spec_from_file_location('contact_rules_base',Path(__file__).with_name('prepared-guide-staging-rules.py'))
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
d=base.d
START='    // BEGIN private contact reply extension\n'
END='    // END private contact reply extension\n'

def overlay():
    source=(Path(__file__).parents[2]/'firestore.rules').read_text(encoding='utf-8')
    begin=source.index('    // Immutable owner-authored reply requests.')
    end=source.index('    match /contactSpaces/{space}/limits/submission',begin)
    return START+source[begin:end]+END

def candidate(source):
    block=overlay()
    if START in source or END in source:
        if source.count(START)!=1 or source.count(END)!=1 or source[source.index(START):source.index(END)+len(END)]!=block:
            raise RuntimeError('Reply extension changed')
        return source
    anchor='    match /{document=**} {'
    if source.count(anchor)!=1 or source.count('function contactSpace(')!=1 or source.count('function isOwner(')!=1 or 'function validContactReply(' in source:
        raise RuntimeError('Active contact policy requires review')
    reviewed=source.replace(anchor,block+anchor)
    if reviewed.replace(block,'',1)!=source:raise RuntimeError('Underlying policy changed')
    return reviewed

def activate(store,call,release,files,source,reviewed,expected_source_sha,expected_candidate_sha):
    digest=hashlib.sha256(source.encode()).hexdigest()
    if not expected_source_sha or not expected_candidate_sha or hashlib.sha256(reviewed.encode()).hexdigest()!=expected_candidate_sha:
        raise RuntimeError('Explicit reviewed policy hashes required')
    if source==reviewed:return
    if digest!=expected_source_sha:raise RuntimeError('Active policy changed since review')
    path=d.ROOT+'/_automation/contact-reply-rules-'+digest
    backup=store.optional(path)
    if backup:
        if d.unpack(backup['fields']['source'])!=source or d.unpack(backup['fields']['rulesetName'])!=release['rulesetName']:
            raise RuntimeError('Private recovery baseline mismatch')
    else:
        store.call(d.ROOT+':commit','POST',{'writes':[{'update':{'name':path,'fields':{'source':d.pack(source),'rulesetName':d.pack(release['rulesetName']),'sourceSha256':d.pack(digest)}},'currentDocument':{'exists':False}}]})
    created=call('projects/'+d.helpers.PROJECT+'/rulesets','POST',{'source':{'files':[{'name':files[0]['name'],'content':reviewed}]}})
    if call(base.RELEASE).get('rulesetName')!=release['rulesetName']:raise RuntimeError('Concurrent policy change')
    call(base.RELEASE,'PATCH',{'release':{'name':base.RELEASE,'rulesetName':created['name']},'updateMask':'rulesetName'})
    actual=call(call(base.RELEASE)['rulesetName'])['source']['files'][0]['content']
    if actual!=reviewed:raise RuntimeError('Named reply policy readback failed')

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path,required=True);parser.add_argument('--apply',action='store_true');parser.add_argument('--expected-sha',default='');parser.add_argument('--candidate-sha',default='');args=parser.parse_args()
    if os.environ.get('GITHUB_REF')!='refs/heads/staging':raise RuntimeError('Reviewed staging branch required')
    store=d.Store();metadata=store.call('projects/'+d.helpers.PROJECT+'/databases/'+d.helpers.DATABASE)
    if metadata.get('databaseEdition')!='ENTERPRISE' or metadata.get('freeTier') is not True:raise RuntimeError('Existing free database required')
    def call(path,method='GET',body=None):return d.helpers.request('Firebase Rules',base.API+path,store.headers,method,body)
    release=call(base.RELEASE);files=call(release['rulesetName']).get('source',{}).get('files',[])
    if len(files)!=1 or not isinstance(files[0].get('content'),str):raise RuntimeError('Unexpected named Rules source')
    source=files[0]['content'];reviewed=candidate(source)
    args.output.write_text(reviewed,encoding='utf-8',newline='\n')
    print(json.dumps({'activeSha256':hashlib.sha256(source.encode()).hexdigest(),'candidateSha256':hashlib.sha256(reviewed.encode()).hexdigest(),'unrelatedPolicyUnchanged':reviewed.replace(overlay(),'',1)==source or reviewed==source}))
    if args.apply:
        activate(store,call,release,files,source,reviewed,args.expected_sha,args.candidate_sha)
        print('Exact approved reply extension active and read back. Unrelated policy preserved; no email sent.')
    else:print('Read-only contact reply candidate prepared. No remote Rules, data or email changed.')

if __name__=='__main__':
    try:main()
    except Exception as error:
        code='http-'+str(error.status) if isinstance(error,d.helpers.RemoteError) else 'contact-rules-unconfirmed'
        raise SystemExit('Contact reply Rules check stopped safely: '+code) from None
