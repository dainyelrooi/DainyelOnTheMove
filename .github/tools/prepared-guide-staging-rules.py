"""Check or explicitly apply an additive staging-only guide Rules extension."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path

spec=importlib.util.spec_from_file_location('guide_rules_delivery',Path(__file__).with_name('postcard-delivery.py'))
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
API='https://firebaserules.googleapis.com/v1/'
RELEASE='projects/'+d.helpers.PROJECT+'/releases/cloud.firestore/'+d.helpers.DATABASE
START='    // BEGIN private prepared guide staging extension\n'
END='    // END private prepared guide staging extension\n'

def overlay():
    source=(Path(__file__).parents[2]/'firestore.rules').read_text(encoding='utf-8')
    begin=source.index('    // Staging-only companion copy:')
    end=source.index('    match /cmsSpaces/{space}/drafts/{entryId}',begin)
    return START+source[begin:end]+END

def candidate(source):
    block=overlay()
    if START in source:
        if source.count(START)!=1 or source.count(END)!=1 or source[source.index(START):source.index(END)+len(END)]!=block:raise RuntimeError('Guide extension changed')
        return source
    anchor='    match /{document=**} {'
    if source.count(anchor)!=1 or 'function validGuideRelease(' in source:raise RuntimeError('Rules require review')
    result=source.replace(anchor,block+anchor)
    if result.replace(block,'',1)!=source:raise RuntimeError('Underlying policy changed')
    return result

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--apply',action='store_true');parser.add_argument('--expected-sha',default='');parser.add_argument('--output',type=Path);args=parser.parse_args()
    if os.environ.get('GITHUB_REF')!='refs/heads/staging':raise RuntimeError('Staging branch required')
    store=d.Store();metadata=store.call('projects/'+d.helpers.PROJECT+'/databases/'+d.helpers.DATABASE)
    if metadata.get('databaseEdition')!='ENTERPRISE' or metadata.get('freeTier') is not True:raise RuntimeError('Existing free database required')
    def call(path,method='GET',body=None):return d.helpers.request('Firebase Rules',API+path,store.headers,method,body)
    release=call(RELEASE);files=call(release['rulesetName']).get('source',{}).get('files',[])
    if len(files)!=1 or not isinstance(files[0].get('content'),str):raise RuntimeError('Unexpected named Rules source')
    source=files[0]['content'];reviewed=candidate(source);digest=hashlib.sha256(source.encode()).hexdigest()
    print(json.dumps({'activeSha256':digest,'candidateSha256':hashlib.sha256(reviewed.encode()).hexdigest(),'productionSourceUnchanged':reviewed.replace(overlay(),'',1)==source or reviewed==source}))
    if args.output:args.output.write_text(reviewed,encoding='utf-8')
    if not args.apply:return
    if not args.expected_sha or args.expected_sha!=digest:raise RuntimeError('Explicit observed Rules baseline required')
    if reviewed!=source:
        path=d.ROOT+'/_automation/prepared-guide-rules-'+digest
        if not store.optional(path):store.call(d.ROOT+':commit','POST',{'writes':[{'update':{'name':path,'fields':{'source':d.pack(source),'rulesetName':d.pack(release['rulesetName']),'sourceSha256':d.pack(digest)}},'currentDocument':{'exists':False}}]})
        created=call('projects/'+d.helpers.PROJECT+'/rulesets','POST',{'source':{'files':[{'name':files[0]['name'],'content':reviewed}]}})
        if call(RELEASE).get('rulesetName')!=release['rulesetName']:raise RuntimeError('Concurrent Rules change')
        call(RELEASE,'PATCH',{'release':{'name':RELEASE,'rulesetName':created['name']},'updateMask':'rulesetName'})
    actual=call(call(RELEASE)['rulesetName'])['source']['files'][0]['content']
    if actual!=reviewed:raise RuntimeError('Named Rules readback failed')
    print('Staging-only prepared guide permissions active; underlying policy preserved. No production access or Auth change.')

if __name__=='__main__':
    try:main()
    except Exception as error:
        code='http-'+str(error.status) if isinstance(error,d.helpers.RemoteError) else 'guide-rules-unconfirmed'
        raise SystemExit('Prepared guide Rules stopped safely: '+code) from None
