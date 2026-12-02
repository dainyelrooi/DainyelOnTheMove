"""Once-only, owner-authorized release of the reviewed atlas-only Firestore policy."""
import hashlib
import difflib
import re
import importlib.util
import os
from pathlib import Path
import subprocess

OLD = 'aed8429330e60e96f24fe872cae5694a703fb0d7'
NEW = 'a205096d66848e9c8aa9411b3887a382b546ef59'
START = '    // Owner-shared broad location and visited-year ledger.'
END = '    // Visitors may opt into occasional Field Notes emails.'
spec = importlib.util.spec_from_file_location('release_helpers', Path(__file__).with_name('postcard-staging-rules.py'))
staging = importlib.util.module_from_spec(spec)
spec.loader.exec_module(staging)
d = staging.d

def require(condition, reason):
    if not condition:
        raise RuntimeError(reason)

def source_at(sha):
    return subprocess.check_output(['git','show',sha+':firestore.rules'],text=True)

def block(source):
    require(source.count(START) == 1 and source.count(END) == 1,'unexpected-location-policy-layout')
    a, b = source.index(START), source.index(END)
    require(a < b,'unexpected-location-policy-order')
    return source[a:b]

def main():
    require(os.environ.get('GITHUB_REPOSITORY') == 'dainyelrooi/DainyelOnTheMove','wrong-repository')
    require(os.environ.get('GITHUB_REF') == 'refs/heads/release/atlas-location-rules-20261202','wrong-ref')
    old, new = source_at(OLD), source_at(NEW)
    old_block, new_block = block(old), block(new)
    require(old_block != new_block and old.replace(old_block,new_block,1) == new,'approved-commit-has-unrelated-rule-changes')
    store = d.Store()
    metadata = store.call('projects/'+d.helpers.PROJECT+'/databases/'+d.helpers.DATABASE)
    require(metadata.get('databaseEdition') == 'ENTERPRISE' and metadata.get('freeTier') is True,'unexpected-target-database')
    def call(path, method='GET', body=None):
        return d.helpers.request('Firebase Rules', staging.API + path, store.headers, method, body)
    def files(ruleset):
        result = call(ruleset).get('source',{}).get('files',[])
        require(len(result)==1 and isinstance(result[0].get('content'),str),'unknown-active-source-shape')
        return result[0]
    prior = call(staging.RELEASE)
    sourcefile = files(prior['rulesetName'])
    source = sourcefile['content']
    active_block = block(source)
    if active_block == new_block:
        print('The exact reviewed atlas rules were already active. No mutation.')
        return
    if active_block != old_block:
        # Diagnostics for this public-source-shaped block only; don't print
        # comments or quoted literals that do not already appear in repo.
        literals = set(re.findall(r"'[^'\\n]*'|\"[^\"\\n]*\"", old_block + new_block))
        def safe(s):
            s = re.sub(r'//[^\\n]*', '', s)
            s = re.sub(r"'[^'\\n]*'|\"[^\"\\n]*\"",lambda m:m[0] if m[0] in literals else "'<different literal>'",s)
            return [line.strip() for line in s.splitlines() if line.strip()]
        print(''.join(line+'\\n' for line in difflib.unified_diff(safe(old_block),safe(active_block),fromfile='reviewed base',tofile='deployed policy (sanitized)',n=2)))
        raise RuntimeError('active-location-rules-differ-from-reviewed-baseline')
    print('Reviewed baseline matches; diagnostic is read only.')
    return
    candidate = source.replace(active_block,new_block,1)
    require(candidate != source and candidate.replace(new_block,active_block,1) == source,'unrelated-policy-change')
    digest = hashlib.sha256(source.encode()).hexdigest()
    path = d.ROOT + '/_automation/atlas-location-rules-' + digest
    existing = store.optional(path)
    if existing:
        require(d.unpack(existing.get('fields',{}).get('source',{})) == source,'private-backup-does-not-match')
    else:
        store.call(d.ROOT+':commit','POST',{'writes':[{'update':{'name':path,'fields':{
          'source':d.pack(source),'rulesetName':d.pack(prior['rulesetName']),'sourceSha256':d.pack(digest)
        }},'currentDocument':{'exists':False}}]})
    created = call('projects/'+d.helpers.PROJECT+'/rulesets','POST',{'source':{'files':[
        {'name':sourcefile['name'],'content':candidate}]}})
    require(created.get('name','').startswith('projects/'+d.helpers.PROJECT+'/rulesets/'),'ruleset-creation-unconfirmed')
    current = call(staging.RELEASE)
    require(current.get('rulesetName') == prior['rulesetName'],'active-rule-release-changed-concurrently')
    call(staging.RELEASE,'PATCH',{'release':{'name':staging.RELEASE,'rulesetName':created['name']},'updateMask':'rulesetName'})
    after = call(staging.RELEASE)
    require(after.get('rulesetName') == created['name'] and files(after['rulesetName'])['content'] == candidate,'readback-unconfirmed')
    print('Reviewed atlas block active on the exact named database. Unrelated policy preserved. Private backup saved. Exact readback passed.')

if __name__ == '__main__':
    try:
        main()
    except d.helpers.RemoteError as error:
        raise SystemExit('Atlas rules release stopped: HTTP '+str(error.status)) from None
    except RuntimeError as error:
        import re
        reason = str(error)
        if not re.fullmatch('[a-z-]+',reason):
            reason = 'unconfirmed'
        raise SystemExit('Atlas rules release stopped: '+reason) from None
