#!/usr/bin/env python3
"""Snapshot YouTube's public feed/format tabs, without a key or paid API."""
import argparse
from datetime import datetime,timezone
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time
from urllib.parse import urlsplit
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from youtube_collection import CHANNEL,VIDEO,validate

def download(url,maximum):
    request=urllib.request.Request(url,headers={'User-Agent':'DainyelOnTheMovePublicFeed/1.0','Accept-Language':'en'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request,timeout=25) as response:raw=response.read(maximum+1)
            if len(raw)>maximum:raise ValueError('Public response exceeds bound')
            return raw
        except (urllib.error.URLError,TimeoutError) as error:
            if attempt==2:raise
            if isinstance(error,urllib.error.HTTPError):
                if error.code not in {429,500,502,503,504}:raise
                after=error.headers.get('Retry-After','') if error.headers else ''
                # A longer provider cooldown belongs to the next hourly run.
                if after and (not after.isdigit() or int(after)>30):raise
                delay=max((5,15)[attempt],int(after or 0))
            else:delay=(5,15)[attempt]
            print('::notice::Temporary public YouTube response; bounded retry '+str(attempt+1)+'.')
            time.sleep(delay)

def public_feed(raw,now):
    root=ET.fromstring(raw);ns={'a':'http://www.w3.org/2005/Atom','yt':'http://www.youtube.com/xml/schemas/2015'}
    if root.findtext('yt:channelId',namespaces=ns) not in {CHANNEL,CHANNEL[2:]}:raise ValueError('Unexpected channel')
    rows=[]
    for entry in root.findall('a:entry',ns):
        identifier=entry.findtext('yt:videoId',namespaces=ns);title=entry.findtext('a:title',namespaces=ns);published=entry.findtext('a:published',namespaces=ns)
        if not VIDEO.fullmatch(identifier or '') or not title or len(title)>240:raise ValueError('Invalid public video')
        at=datetime.fromisoformat(published.replace('Z','+00:00'))
        if at.tzinfo is None:raise ValueError('Missing publication timezone')
        if at<=now:rows.append({'videoId':identifier,'title':title,'publishedAt':published})
    if not rows or len(rows)>30 or len({x['videoId'] for x in rows})!=len(rows):raise ValueError('Invalid public feed')
    return sorted(rows,key=lambda row:row['publishedAt'],reverse=True)

def walk(value,key):
    if isinstance(value,dict):
        if key in value:yield value[key]
        for child in value.values():yield from walk(child,key)
    elif isinstance(value,list):
        for child in value:yield from walk(child,key)

def duration(value):
    if not isinstance(value,str) or not re.fullmatch(r'\d{1,2}:\d{2}(?::\d{2})?',value):return None
    parts=[int(x) for x in value.split(':')]
    if any(x>59 for x in parts[1:]):return None
    seconds=0
    for part in parts:seconds=seconds*60+part
    return seconds if 0<seconds<=86400 else None

def public_tab(raw,kind):
    text=raw.decode('utf-8');marker=re.search(r'(?:var\s+ytInitialData\s*=|window\["ytInitialData"\]\s*=)\s*',text)
    if not marker:raise ValueError('Public channel metadata unavailable')
    data=json.JSONDecoder().raw_decode(text[marker.end():])[0]
    identities=list(walk(data,'channelMetadataRenderer'))
    if len(identities)!=1 or identities[0].get('externalId')!=CHANNEL:raise ValueError('Unexpected public channel page')
    rows={}
    for item in walk(data,'lockupViewModel' if kind=='film' else 'shortsLockupViewModel'):
        if kind=='film':
            identifier=item.get('contentId');seconds=next((duration(badge.get('text')) for badge in walk(item.get('contentImage',{}),'thumbnailBadgeViewModel') if duration(badge.get('text'))),None)
            if item.get('contentType')!='LOCKUP_CONTENT_TYPE_VIDEO' or not seconds:continue
            image=item.get('contentImage',{}).get('thumbnailViewModel',{})
            title=item.get('metadata',{}).get('lockupMetadataViewModel',{}).get('title',{}).get('content')
        else:
            identifier=item.get('onTap',{}).get('innertubeCommand',{}).get('reelWatchEndpoint',{}).get('videoId');seconds=None;image=item.get('thumbnailViewModel',{})
            title=item.get('overlayMetadata',{}).get('primaryText',{}).get('content')
        if not VIDEO.fullmatch(identifier or ''):continue
        poster=None
        for source in sorted(image.get('image',{}).get('sources',[]),key=lambda row:row.get('width',0),reverse=True):
            value=source.get('url','');url=urlsplit(value)
            if url.scheme=='https' and url.hostname=='i.ytimg.com' and not url.username and not url.port and url.path.startswith('/vi/'+identifier+'/') and len(value)<=2000:poster=value;break
        rows[identifier]={'kind':kind,'durationSeconds':seconds,'title':title,'sourcePoster':poster or 'https://i.ytimg.com/vi/'+identifier+'/hqdefault.jpg'}
    if not rows:raise ValueError('No verified public format cards')
    return rows

def public_watch(raw,identifier,now):
    """Exact publication metadata from a public watch page, never player media."""
    text=raw.decode('utf-8');marker=re.search(r'var\s+ytInitialPlayerResponse\s*=\s*',text)
    if not marker:raise ValueError('Public video metadata unavailable')
    data=json.JSONDecoder().raw_decode(text[marker.end():])[0]
    video=data.get('videoDetails',{});micro=data.get('microformat',{}).get('playerMicroformatRenderer',{})
    if video.get('videoId')!=identifier or video.get('channelId')!=CHANNEL:raise ValueError('Unexpected public video owner')
    if video.get('isPrivate') is not False or data.get('playabilityStatus',{}).get('status')!='OK' or video.get('isLiveContent'):return None
    title=video.get('title');published=micro.get('publishDate','')
    at=datetime.fromisoformat(published.replace('Z','+00:00'))
    if at.tzinfo is None:raise ValueError('Missing exact public video time')
    if at>now:return None
    if not isinstance(title,str) or not 1<=len(title)<=240:raise ValueError('Invalid public video title')
    return {'videoId':identifier,'title':title,'publishedAt':at.astimezone(timezone.utc).isoformat()}

def snapshot(root,fetch=download,now=None,check=False):
    now=now or datetime.now(timezone.utc)
    def read(url,maximum,label):
        try:return fetch(url,maximum)
        except Exception as error:
            error.add_note(label)
            raise
    try:feed=public_feed(read('https://www.youtube.com/feeds/videos.xml?channel_id='+CHANNEL,1000000,'public feed'),now)
    except urllib.error.HTTPError as error:
        if error.code not in {500,502,503,504}:raise
        print('::notice::YouTube feed is temporarily unavailable; verifying the public channel and video metadata instead.')
        feed=None
    films=public_tab(read('https://www.youtube.com/channel/'+CHANNEL+'/videos',4000000,'public films tab'),'film')
    shorts=public_tab(read('https://www.youtube.com/channel/'+CHANNEL+'/shorts',4000000,'public Shorts tab'),'short')
    if set(films)&set(shorts):raise ValueError('Ambiguous public video format')
    formats={**films,**shorts};rows=[];images={}
    if feed is None:
        cached=root/'data/youtube-videos.json'
        previous=validate(json.loads(cached.read_text(encoding='utf-8')))['videos'] if cached.is_file() else []
        known={row['videoId']:row for row in previous};feed=[]
        if len(formats)>30:raise ValueError('Public fallback collection exceeds bound')
        for identifier,metadata in formats.items():
            if identifier in known:
                item={key:known[identifier][key] for key in ('videoId','title','publishedAt')}
                if isinstance(metadata['title'],str) and 1<=len(metadata['title'])<=240:item['title']=metadata['title']
            else:item=public_watch(read('https://www.youtube.com/watch?v='+identifier,4000000,'public video metadata'),identifier,now)
            if item:feed.append(item)
        feed=sorted(feed,key=lambda row:datetime.fromisoformat(row['publishedAt'].replace('Z','+00:00')),reverse=True)[:15]
    for item in feed:
        identifier=item['videoId'];metadata=formats.get(identifier)
        if not metadata:continue
        poster='/assets/optimized/youtube/'+identifier+'.jpg'
        rows.append({**item,'kind':metadata['kind'],'durationSeconds':metadata['durationSeconds'],'poster':poster})
        target=root/poster.lstrip('/')
        if not check and not target.is_file():
            image=read(metadata['sourcePoster'],500000,'public thumbnail')
            if not image.startswith(b'\xff\xd8\xff'):raise ValueError('Invalid public thumbnail')
            images[target]=image
    latest=next((row for row in rows if row['kind']=='film'),None)
    if not latest:raise ValueError('No published film verified')
    catalogue=validate({'schemaVersion':1,'channelId':CHANNEL,'latestFilmId':latest['videoId'],'videos':rows})
    if check:return catalogue
    selected=root/latest['poster'].lstrip('/')
    poster=images.get(selected) or selected.read_bytes()
    legacy={'schemaVersion':1,'channelId':CHANNEL,'videoId':latest['videoId'],'title':latest['title'],'publishedAt':latest['publishedAt'],'poster':'/assets/optimized/youtube-latest.jpg'}
    writes={**images,root/'assets/optimized/youtube-latest.jpg':poster,root/'data/latest-youtube.json':(json.dumps(legacy,ensure_ascii=False,indent=2)+'\n').encode(),root/'data/youtube-videos.json':(json.dumps(catalogue,ensure_ascii=False,indent=2)+'\n').encode()}
    previous={path:path.read_bytes() if path.is_file() else None for path in writes}
    try:
        for path,body in writes.items():
            if previous[path]==body:continue
            path.parent.mkdir(parents=True,exist_ok=True)
            with tempfile.NamedTemporaryFile(dir=path.parent,prefix='.youtube-',delete=False) as file:file.write(body);temp=Path(file.name)
            try:os.replace(temp,path)
            finally:temp.unlink(missing_ok=True)
    except Exception:
        for path,body in previous.items():
            if body is None:path.unlink(missing_ok=True)
            else:path.write_bytes(body)
        raise
    return catalogue

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
    try:
        data=snapshot(ROOT,check=args.check)
        print('Public YouTube catalogue verified: '+str(len(data['videos']))+' uploads; '+str(sum(row['kind']=='film' for row in data['videos']))+' films. '+('No files changed.' if args.check else 'Local public snapshot refreshed.'))
    except Exception as error:
        reason=('HTTP '+str(error.code)) if isinstance(error,urllib.error.HTTPError) else str(error) if isinstance(error,ValueError) else type(error).__name__
        stage=next((note for note in getattr(error,'__notes__',[]) if note in {'public feed','public films tab','public Shorts tab','public thumbnail','public video metadata'}),'public metadata')
        print('::warning::YouTube '+stage+': '+reason+'. The previous snapshot was preserved.')
        return 1
    return 0
if __name__=='__main__':sys.exit(main())
