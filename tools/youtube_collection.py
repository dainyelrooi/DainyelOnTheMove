"""Public, bounded YouTube cards. No player connection until the visitor chooses it."""
from datetime import datetime, timezone
from html import escape
import json
import re

CHANNEL='UC107rsLuNIUqOtjkHG8tm8Q'
VIDEO=re.compile(r'[A-Za-z0-9_-]{11}\Z')

def validate(value):
    if not isinstance(value,dict) or value.get('schemaVersion')!=1 or value.get('channelId')!=CHANNEL:raise ValueError('Invalid YouTube catalogue')
    rows=value.get('videos')
    if not isinstance(rows,list) or not 1<=len(rows)<=30:raise ValueError('Invalid YouTube collection size')
    seen=set()
    for row in rows:
        if not isinstance(row,dict):raise ValueError('Invalid public video row')
        identifier=row.get('videoId','')
        if not isinstance(identifier,str) or not VIDEO.fullmatch(identifier) or identifier in seen:raise ValueError('Invalid public video identity')
        seen.add(identifier)
        if row.get('kind') not in {'film','short'} or not isinstance(row.get('title'),str) or not 1<=len(row['title'])<=240:raise ValueError('Invalid video copy')
        at=datetime.fromisoformat(row['publishedAt'].replace('Z','+00:00'))
        if at.tzinfo is None or at>datetime.now(timezone.utc):raise ValueError('Unpublished video')
        if row.get('poster')!='/assets/optimized/youtube/'+identifier+'.jpg':raise ValueError('Invalid local thumbnail')
        if row.get('durationSeconds') is not None and (type(row['durationSeconds']) is not int or not 0<row['durationSeconds']<=86400):raise ValueError('Invalid duration')
    if value.get('latestFilmId') not in {row['videoId'] for row in rows if row['kind']=='film'}:raise ValueError('Missing latest film')
    return value

def load(root):
    path=root/'data/youtube-videos.json'
    return validate(json.loads(path.read_text(encoding='utf-8'))) if path.is_file() else None

def duration(seconds):
    if not seconds:return ''
    return (str(seconds//3600)+':'+str(seconds//60%60).zfill(2) if seconds>=3600 else str(seconds//60))+':'+str(seconds%60).zfill(2)

def card(row):
    identifier=row['videoId'];title=escape(row['title']);kind=row['kind'];label='YouTube film' if kind=='film' else 'YouTube Short'
    date=datetime.fromisoformat(row['publishedAt'].replace('Z','+00:00')).strftime('%d %b %Y')
    time=duration(row.get('durationSeconds'))
    return f'<a class="film-card youtube-video-card" data-editor-static data-youtube-kind="{kind}" data-video-category="{"films" if kind=="film" else "shorts"}" href="#youtube-{identifier}"><span class="youtube-video-image"><img src="{row["poster"]}" alt="{title}" width="640" height="{360 if kind=="film" else 1138}" loading="lazy" decoding="async"/><span class="film-play" aria-hidden="true">▶</span></span><span class="film-card-copy"><small>{label}{(" · "+time) if time else ""}</small><h3>{title}</h3><span class="youtube-video-date">{date}</span></span></a>'

def panel(row):
    identifier=row['videoId'];title=escape(row['title']);label='YouTube film' if row['kind']=='film' else 'YouTube Short'
    return f'<section class="site-panel youtube-video-panel" id="youtube-{identifier}" data-editor-static data-return="films" aria-labelledby="youtube-{identifier}-title"><div class="panel-card"><div class="panel-top"><h2 id="youtube-{identifier}-title" tabindex="-1">{title}</h2><a class="panel-close" data-close-panel href="#film-library" aria-label="Close YouTube video">×</a></div><div class="panel-content"><div class="panel-body"><div class="embed-consent"><span class="eyebrow">{label}</span><p>Load this video to connect to YouTube. YouTube may process your IP address and use cookies. This choice applies only to this player; closing it stops the connection.</p><button class="button" type="button" data-load-embed="youtube" data-embed-url="https://www.youtube-nocookie.com/embed/{identifier}?playsinline=1&amp;rel=0">Load this YouTube video ▶</button></div><div class="embed-slot" data-embed-slot></div><div class="film-context"><a href="https://www.youtube.com/watch?v={identifier}" target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a><a href="/cookies">About video cookies</a></div></div></div></div></section>'

def home(row):
    identifier=row['videoId'];title=escape(row['title']);date=datetime.fromisoformat(row['publishedAt'].replace('Z','+00:00')).strftime('%d %B %Y')
    return f'<a class="youtube-short-feature" id="youtube-diary" data-youtube-kind="film" href="#youtube-{identifier}"><span class="youtube-short-cover"><img alt="{title}" src="{row["poster"]}" width="640" height="360" loading="lazy" decoding="async"/><span class="youtube-short-play" aria-hidden="true">▶</span></span><span class="youtube-short-copy"><small>Latest YouTube film · {duration(row.get("durationSeconds"))}</small><strong>{title}</strong><span class="youtube-short-description">Published {date}. A longer look at the journey, in my own words and frames.</span><span class="youtube-short-cta">Watch the film <span aria-hidden="true">→</span></span></span><span class="youtube-short-arrow" aria-hidden="true">↗</span></a>'

def render(text,catalogue):
    if not catalogue or not any(marker in text for marker in ('<!-- youtube-home:start -->','<!-- youtube-cards:start -->','<!-- youtube-featured:start -->')):return text
    rows=catalogue['videos'];featured=next(row for row in rows if row['videoId']==catalogue['latestFilmId'])
    cards=''.join(card(row) for row in rows)
    if 'data-public-page="videos"' in text:
        cards=cards.replace('loading="lazy"','loading="eager" fetchpriority="high"',1)
    text=re.sub(r'<!-- youtube-cards:start -->.*?<!-- youtube-cards:end -->',lambda m:'<!-- youtube-cards:start -->'+cards+'<!-- youtube-cards:end -->',text,flags=re.S)
    recent=sorted((row for row in rows if row['kind']=='film'),key=lambda row:(-datetime.fromisoformat(row['publishedAt'].replace('Z','+00:00')).timestamp(),row['videoId']))[:3]
    featured_cards=''.join(card(row).replace('data-editor-static','data-editor-static data-home-latest-film="'+row['videoId']+'"',1) for row in recent)
    text=re.sub(r'<!-- youtube-featured:start -->.*?<!-- youtube-featured:end -->',lambda m:'<!-- youtube-featured:start -->'+featured_cards+'<!-- youtube-featured:end -->',text,flags=re.S)
    text=re.sub(r'<!-- youtube-home:start -->.*?<!-- youtube-home:end -->',lambda m:'<!-- youtube-home:start -->'+home(featured)+'<!-- youtube-home:end -->',text,flags=re.S)
    # Preserve the old editing identities and deep link as a catalogue fallback.
    text=text.replace('data-youtube-fallback','data-youtube-fallback hidden aria-hidden="true"')
    if 'id="youtube-player"' in text:
        position=text.rfind('<section',0,text.index('id="youtube-player"'))
        panels=''.join(panel(row) for row in rows)
        if 'data-public-page="videos"' in text:panels=panels.replace('data-return="films"','data-return="film-library"')
        text=text[:position]+panels+text[position:]
    return text
