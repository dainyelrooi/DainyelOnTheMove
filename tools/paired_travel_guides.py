"""Release reviewed private guide copy with its exact published blog, never AI calls."""
from copy import deepcopy
from datetime import datetime, timezone
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit

from travel_guides import load, validate, guide_page, hub_page
from site_ads import consent_head
from site_urls import clean_html_urls

# Owner approved the tested companion-guide production release on14December2026.
ENABLED_SPACES = {'staging', 'production'}
REGISTRY = 'data/public-content/guide-releases.json'
CONTENT_KEYS = ['kind','title','excerpt','body','place','sources','videoUrl','photoIds',
                'photoPlacements','heroPhotoId','heroPosition','heroLayout','storyLabel','tripPeriod']
COUNTRY_CODES = {c['code'] for c in json.loads((Path(__file__).resolve().parents[1]/'data/countries.json').read_text(encoding='utf-8'))['countries']}


def content_hash(entry):
    data = dict(entry)
    photos = data.get('photoIds', [])
    for key, default in {'photoPlacements':[0]*len(photos),'heroPhotoId':next(iter(photos),''),
                         'heroPosition':'center','heroLayout':'split','storyLabel':'','tripPeriod':''}.items():
        if data.get(key) is None: data[key] = default
    raw = json.dumps([data.get(key, '') for key in CONTENT_KEYS], ensure_ascii=False, separators=(',',':'))
    return sha256(raw.encode()).hexdigest()


def select(root, cms, requests, pages):
    """Only a complete public CMS generation and rendered blog can open the gate."""
    base = load(root)
    guides = {g['slug']:{**g,'_reviewed':base['reviewed']} for g in base['guides']}
    result, counts = [], {'included':0,'waiting':0,'changed':0,'disabled':0,'invalid':0}
    entries = {e['id']:e for e in cms['entries']}
    chosen = {}
    def release_order(request):
        entry=entries.get(request.get('entryId'),{})
        try:return (datetime.fromisoformat(entry['publishedAt'].replace('Z','+00:00')),entry['id'])
        except (KeyError,ValueError,TypeError):return (datetime.min.replace(tzinfo=timezone.utc),'')
    # A later blog about an existing destination updates its one guide URL.
    # Firestore's random entry IDs must never decide which reviewed copy wins.
    for request in sorted(requests,key=release_order,reverse=True):
        try:
            if request.get('state') != 'prepared': counts['disabled'] += 1; continue
            identifier = request['entryId']
            if not re.fullmatch(r'entry-[a-f0-9]{32}',identifier): raise ValueError()
            entry = entries.get(identifier)
            if not entry or entry.get('kind') != 'blog' or identifier not in pages:
                counts['waiting'] += 1; continue
            published=datetime.fromisoformat(entry['publishedAt'].replace('Z','+00:00'))
            captured=datetime.fromisoformat(cms['generatedAt'].replace('Z','+00:00'))
            if published>captured or captured>datetime.now(timezone.utc):counts['waiting']+=1;continue
            if request['blogHash'] != content_hash(entry): counts['changed'] += 1; continue
            document = json.loads(request['guideJson'])
            if set(document) != {'guide','reviewed'} or len(request['guideJson'])>45000: raise ValueError()
            guide = deepcopy(document['guide'])
            # Atlas metadata has the same bounds as the private import. One
            # malformed guide must not make the entire public guide index unusable.
            if guide.get('country') not in COUNTRY_CODES:raise ValueError()
            if any(not isinstance(guide.get(k),str) or not guide[k].strip() or len(guide[k])>limit for k,limit in [('place',120),('title',200)]):raise ValueError()
            if guide['slug'] not in guides and not re.fullmatch(r'things-to-do-in-[a-z0-9][a-z0-9-]{1,62}',guide['slug']): raise ValueError()
            destination=root/(guide['slug']+'.html')
            if guide['slug'] not in guides and destination.is_file() and not destination.read_text(encoding='utf-8').startswith('<!-- dotm:paired-guide -->'):raise ValueError()
            for href,_ in guide['stories']:
                if href.startswith('/entry/') and href.split('/')[-1] not in entries:raise ValueError()
                if not href.startswith('/entry/') and urlsplit(href).path not in {'/thailand','/thailand-solo','/bali','/philippines'}:raise ValueError()
            if guide['photo'] == 'blog-cover':
                photos=entry.get('photos',[])
                cover=next((p for p in photos if p['id']==entry.get('heroPhotoId')),next(iter(photos),None))
                if not cover: raise ValueError()
                guide.update(photo=cover['src'],width=cover['width'],height=cover['height'])
            # The canonical blog is always present, even if an imported file omitted it.
            href='/entry/'+identifier
            guide['stories']=[[href,entry['title']]]+[s for s in guide['stories'] if s[0]!=href]
            validate(root, {'reviewed':document['reviewed'],'guides':[guide]})
            if datetime.fromisoformat(document['reviewed']).date()>datetime.now(timezone.utc).date(): raise ValueError()
            if guide['slug'] in guides and guides[guide['slug']]['country']!=guide['country']: raise ValueError()
            if any(g['country']==guide['country'] and g['place'].casefold()==guide['place'].casefold() and g['slug']!=guide['slug'] for g in guides.values()): raise ValueError()
            if guide['slug'] in chosen:
                winner=chosen[guide['slug']]
                if winner['guide']['country']!=guide['country'] or winner['guide']['place'].casefold()!=guide['place'].casefold():raise ValueError()
                # Keep older exact blog bindings and reciprocal links, while
                # serving only the newest published blog's reviewed guide copy.
                guide=winner['guide'];document['reviewed']=winner['reviewed']
                if not any(link[0]==href for link in guide['stories']):guide['stories'].append([href,entry['title']])
            else:
                guides[guide['slug']]={**guide,'_reviewed':document['reviewed']}
            row={'entryId':identifier,'blogHash':request['blogHash'],'guide':guide,'reviewed':document['reviewed']}
            chosen.setdefault(guide['slug'],row);result.append(row)
            counts['included'] += 1
        except (ValueError,TypeError,KeyError,IndexError): counts['invalid'] += 1
    return list(guides.values()), result, counts


def stamp_assets(root,text):
    def stamp(match):
        path=urlsplit(match[2]).path
        if not path.startswith(('/assets/','/js/')) or not path.endswith(('.js','.css')):return match[0]
        file=root/path.lstrip('/')
        if not file.is_file():raise ValueError('Guide asset unavailable')
        return match[1]+path+'?v='+sha256(file.read_bytes().replace(b'\r\n',b'\n')).hexdigest()[:12]+match[3]
    return re.sub(r'((?:src|href)=")([^"]+)(")',stamp,text)


def retained_requests(root,cms):
    file=root/REGISTRY
    if not file.is_file():return []
    data=json.loads(file.read_text(encoding='utf-8'))
    if data.get('version')!=1 or data.get('space')!=cms['space'] or data.get('generation')!=cms['generation']:return []
    rows=data.get('releases',[])
    if not isinstance(rows,list) or len(rows)>100:raise ValueError('Guide registry bound')
    return [{'state':'prepared','entryId':r['entryId'],'blogHash':r['blogHash'],
             'guideJson':json.dumps({'guide':r['guide'],'reviewed':r['reviewed']},ensure_ascii=False)} for r in rows]


def publish(root,cms,pages,requests=None):
    root=Path(root)
    if cms['space'] not in ENABLED_SPACES or not (root/'.github/content/travel-guides.json').is_file():return
    if not cms.get('complete') or cms.get('version')!=1:raise ValueError('Unverified guide source')
    requests=retained_requests(root,cms) if requests is None else requests
    if len(requests)>100:raise ValueError('Prepared guide bound')
    guides,released,counts=select(root,cms,requests,pages)
    old_file=root/REGISTRY
    old_data=json.loads(old_file.read_text(encoding='utf-8')) if old_file.is_file() else {}
    old_rows=old_data.get('releases',[]) if old_data.get('space')==cms['space'] else []
    if not isinstance(old_rows,list) or len(old_rows)>100:raise ValueError('Old guide registry bound')
    old_slugs={row.get('guide',{}).get('slug','') for row in old_rows}
    current_slugs={g['slug'] for g in guides}
    # Remove only our own ephemeral pages. Existing authored guides are retained.
    for slug in old_slugs:
        if re.fullmatch(r'[a-z][a-z0-9-]{5,79}',slug) and slug not in current_slugs:
            file=root/(slug+'.html')
            if file.is_file() and file.read_text(encoding='utf-8').startswith('<!-- dotm:paired-guide -->'):file.unlink()
    shell=json.loads((root/'.github/server/public-shell.json').read_text(encoding='utf-8'))
    def compose(text,name):
        text=text.replace('{{include:header.html}}',shell['header']).replace('{{include:footer.html}}',shell['footer'])
        text=text.replace('</head>','<link rel="stylesheet" href="/assets/travel-tools.css"/><link rel="manifest" href="/travel.webmanifest"/></head>',1)
        return '<!-- dotm:paired-guide -->\n'+stamp_assets(root,clean_html_urls(consent_head(text,name)))
    for guide in guides:
        (root/(guide['slug']+'.html')).write_text(compose(guide_page(guide,guide['_reviewed'],guides,{r['entryId'] for r in released}),guide['slug']+'.html'),encoding='utf-8')
    (root/'travel-guides.html').write_text(compose(hub_page(guides),'travel-guides.html'),encoding='utf-8')
    metadata=[{key:g[key] for key in ['slug','place','country','countryName','title']} for g in guides]
    (root/'data/destination-guides.json').write_text(json.dumps({'version':1,'guides':metadata},ensure_ascii=False),encoding='utf-8')
    (root/REGISTRY).write_text(json.dumps({'version':1,'space':cms['space'],'generation':cms['generation'],'releases':released},ensure_ascii=False),encoding='utf-8')
    for release in released:
        href='/'+release['guide']['slug'];identifier=release['entryId']
        link='<aside data-companion-guide class="wrap"><p><a class="text-link" href="'+href+'">Plan your visit: '+escape(release['guide']['place'])+' travel guide →</a></p></aside>'
        pages[identifier]=pages[identifier].replace('</main>',link+'</main>',1)
    sitemap=root/'sitemap.xml';ns='http://www.sitemaps.org/schemas/sitemap/0.9';ET.register_namespace('',ns)
    tree=ET.parse(sitemap);document=tree.getroot()
    for node in list(document):
        url=node.findtext('{'+ns+'}loc','')
        if url.removeprefix('https://dainyelonthemove.com/') in old_slugs-current_slugs:document.remove(node)
    existing={n.text for n in document.findall('{'+ns+'}url/{'+ns+'}loc')}
    for slug in sorted(current_slugs):
        url='https://dainyelonthemove.com/'+slug
        if url not in existing:ET.SubElement(ET.SubElement(document,'{'+ns+'}url'),'{'+ns+'}loc').text=url
    tree.write(sitemap,encoding='utf-8',xml_declaration=True)
    from search_index import build
    build(root)
    print('Prepared guide release check: '+json.dumps(counts,sort_keys=True)+'. Inclusion is not deployment proof.')
