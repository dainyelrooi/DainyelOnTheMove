"""Create one explicitly owner-approved private enquiry for a reply-to-owner test."""
import importlib.util
import os
from pathlib import Path
import re

spec=importlib.util.spec_from_file_location('owner_reply_delivery',Path(__file__).with_name('postcard-delivery.py'))
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
TEST_ID='7f3d50e07fee4b4cb57b0bfd7cd9f006'

def seed(store,recipient):
    if not re.fullmatch(r'[^\s@<>]+@[^\s@<>]+\.[A-Za-z]{2,}',recipient):raise RuntimeError('Fixed owner recipient unavailable')
    path=d.ROOT+'/contactSpaces/production/messages/'+TEST_ID
    expected={'schemaVersion':1,'name':'Website reply test','email':recipient,'topic':'website-feedback','brand':'Owner-approved delivery test','timing':'','budget':'','message':'This private enquiry is for the owner-approved admin reply delivery test. No visitor is involved.','consent':True,'status':'closed'}
    existing=store.optional(path)
    if existing:
        if any(d.unpack(existing.get('fields',{}).get(k,{}))!=v for k,v in expected.items()):raise RuntimeError('Existing test differs; not overwritten')
    else:
        store.call(d.ROOT+':commit','POST',{'writes':[{'update':{'name':path,'fields':{k:d.pack(v) for k,v in expected.items()}},'updateTransforms':[{'fieldPath':k,'setToServerValue':'REQUEST_TIME'} for k in ['createdAt','updatedAt']],'currentDocument':{'exists':False}}]})
    print('Private owner reply-test enquiry ready: '+TEST_ID+'. Closed to avoid a second owner alert; no email sent.')

if __name__=='__main__':
    try:
        if os.environ.get('GITHUB_REF')!='refs/heads/staging':raise RuntimeError('Approved staging release required')
        seed(d.Store(),os.environ.get('QUESTION_NOTIFY_TO','').strip())
    except Exception:raise SystemExit('Owner reply-test preparation stopped safely; no visitor data logged.') from None
