"""Verify deployed public pages; write private display evidence only.

Never reads/deletes drafts, publishes content, invokes Brevo or changes a plan.
Uses the existing complete public-copy validator (including photographs).
"""
import argparse
from datetime import datetime, timezone, timedelta
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import tempfile
import time
import urllib.request

def module(name,file):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file));value=importlib.util.module_from_spec(spec);spec.loader.exec_module(value);return value
snapshot=module('verified_snapshot','public-content-snapshot.py')
delivery=module('verified_delivery','postcard-delivery.py')
KEYS=['kind','title','excerpt','body','place','sources','videoUrl','photoIds','photoPlacements','heroPhotoId','heroPosition','heroLayout','storyLabel','tripPeriod']
def digest(value):return hashlib.sha256(json.dumps(value,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def entry_digest(entry):
    date=lambda value:delivery.date(value).isoformat(timespec='milliseconds').replace('+00:00','Z')
    return digest([entry[key] for key in KEYS]+[date(entry['publishedAt']),date(entry['updatedAt'])])
def page_digest(page):return digest([1,page['pageId'],dict(sorted(page['values'].items())),page['photoIds']])

class PublicReader:
    def __init__(self,space):self.host=snapshot.CDN_HOSTS[space];self.deadline=time.monotonic()+100;self.calls=0
    def __call__(self,url,headers=None,method='GET',body=None,*,maximum,missing_ok=False):
        if method!='GET' or body is not None or not url.startswith(self.host+'/') or time.monotonic()>self.deadline:raise RuntimeError('public-read-bound')
        self.calls+=1
        if self.calls>400:raise RuntimeError('public-read-bound')
        request=urllib.request.Request(url,headers={'Cache-Control':'no-cache','User-Agent':'Dainyel-publication-verification/1.0'})
        try:
            with urllib.request.build_opener(delivery.helpers.NoRedirect()).open(request,timeout=8) as response:
                if response.status!=200:raise RuntimeError('public-response')
                raw=response.read(maximum+1)
                if len(raw)>maximum:raise RuntimeError('public-byte-bound')
                return raw
        except Exception:
            if missing_ok:return None
            raise RuntimeError('public-unavailable') from None

def verify(space,previous,now,reader):
    host=snapshot.CDN_HOSTS[space]
    manifest=json.loads(reader(host+'/data/public-content/manifest.json',maximum=16384))
    captured=snapshot.validate_manifest(manifest,space,now)
    if now-captured>timedelta(hours=24):raise RuntimeError('public-copy-expired')
    if previous.get('state')=='complete' and previous.get('generation')==manifest['generation'] and now-delivery.date(previous['checkedAt'])<timedelta(hours=12):return None
    with tempfile.TemporaryDirectory(prefix='dotm-public-proof-') as folder:
        result=snapshot.retain_snapshot(folder,space,now=now,fetch=reader)
        if result['status']!='PASS':raise RuntimeError('public-copy-unavailable')
        cms=json.loads((Path(folder)/'data/public-content/cms.json').read_text(encoding='utf-8'))
        website=json.loads((Path(folder)/'data/public-content/website.json').read_text(encoding='utf-8'))
    if cms['generation']!=manifest['generation'] or website['generation']!=manifest['generation']:raise RuntimeError('public-copy-changed')
    entries,pages={},{};checked=0;htmls={};items=[]
    def html(path):
        if path not in htmls:htmls[path]=reader(host+path,maximum=2*1024*1024).decode('utf-8')
        return htmls[path]
    for entry in cms['entries']:
        items.append(('entries',entry['id'],entry_digest(entry),entry))
    for section in website['sections']:
        items.append(('pages',section['id'],page_digest(section),section))
    proofs={'entries':entries,'pages':pages}
    recent=now-delivery.date(previous.get('checkedAt',now.isoformat()))<timedelta(hours=12)
    for kind,identifier,key,_ in items:
        if recent and previous.get(kind,{}).get(identifier)==key:proofs[kind][identifier]=key
    # A failing early page must not consume every batch forever. Resume the
    # bounded scan after its last attempt, without treating skipped items as proof.
    cursor=previous.get('cursor',0)
    if previous.get('generation')!=manifest['generation'] or type(cursor) is not int or not 0<=cursor<len(items):cursor=0
    next_cursor=cursor
    for offset in range(len(items)):
        index=(cursor+offset)%len(items);kind,identifier,key,value=items[index]
        if identifier in proofs[kind]:continue
        if checked>=20:break
        checked+=1
        next_cursor=(index+1)%len(items)
        try:
            if kind=='entries':
                page=html('/entry/'+identifier)
                listing=html({'fact':'/did-you-know','tip':'/travel-tips'}.get(value['kind'],'/stories'))
                if 'data-server-entry' not in page or 'data-server-content-hash="'+key+'"' not in page or 'href="/entry/'+identifier+'"' not in listing:raise RuntimeError('public-entry-not-current')
                hero=value['heroPhotoId'] or next(iter(value['photoIds']),'')
                visible={photo_id for index,photo_id in enumerate(value['photoIds']) if photo_id==hero or value['photoPlacements'][index]>=0}
                if any(photo['src'] not in page for photo in value['photos'] if photo['id'] in visible):raise RuntimeError('public-photo-reference')
            else:
                page=html('/' if value['pageId'] in {'index','shared'} else '/'+value['pageId'])
                if 'data-site-field="'+identifier+'/' not in page or 'website-public.js' not in page:raise RuntimeError('public-section-not-current')
            proofs[kind][identifier]=key
        except Exception:pass
    pending=len(items)-len(entries)-len(pages)
    return {'version':1,'source':'public-cdn','space':space,'state':'partial' if pending else 'complete','generation':manifest['generation'],
        'checkedAt':now.isoformat(),'generatedAt':manifest['generatedAt'],'entries':entries,'pages':pages,'pending':pending,'cursor':next_cursor if pending else 0}

def run(store,space,now,reader):
    path=delivery.ROOT+'/adminOperations/'+space+'/status/publicReading';old=store.optional(path)
    previous={key:delivery.unpack(value) for key,value in (old or {}).get('fields',{}).items()}
    proof=verify(space,previous,now,reader)
    if proof is None:return {'unchanged':True}
    # CAS protects concurrent verification. An uncertain receipt is never replayed.
    store.call(delivery.ROOT+':commit','POST',{'writes':[{'update':{'name':path,'fields':{key:delivery.pack(value) for key,value in proof.items()}},
        'currentDocument':{'updateTime':old['updateTime']} if old else {'exists':False}}]})
    return {'state':proof['state'],'entries':len(proof['entries']),'pages':len(proof['pages']),'pending':proof['pending']}

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--space',choices=['staging','production'],default='staging');args=parser.parse_args()
    snapshot.sync_guard(args.space)
    result=run(delivery.Store(),args.space,datetime.now(timezone.utc),PublicReader(args.space))
    print('Public publication verification complete. '+json.dumps(result)+' No draft deletion, publication or email action.')
if __name__=='__main__':
    try:main()
    except Exception:print('Public verification unavailable; unconfirmed drafts remain active. No content or email changed.');raise SystemExit(1)
