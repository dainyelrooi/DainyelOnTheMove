"""Compose reviewed destination guides into ordinary static page sources."""
from datetime import date
from html import escape
import json
import re
from urllib.parse import urlsplit
from pathlib import Path
from inca_planning import planning_note

BASE = 'https://dainyelonthemove.com'
BRAND = 'Dainyel on the Move'
ATLAS_IDS = {'PE': 'peru', 'CW': 'curacao', 'TH': 'thailand', 'ID': 'bali', 'PH': 'philippines', 'TN': 'tunisia'}


def link_url(value):
    if not isinstance(value, str) or re.search(r'[\s<>\\]', value):
        raise ValueError('Invalid guide link')
    if value.startswith('/') and not value.startswith('//') and '..' not in value:
        return value
    url = urlsplit(value)
    if url.scheme != 'https' or not url.netloc or url.username or url.password:
        raise ValueError('Guide links must use public HTTPS')
    return value


def load(root):
    document = json.loads((root / '.github/content/travel-guides.json').read_text(encoding='utf-8'))
    return validate(root, document)


def validate(root, document, *, prepared=False):
    date.fromisoformat(document['reviewed'])
    guides = document['guides']
    if not 1 <= len(guides) <= 40:
        raise ValueError('Review a bounded guide collection')
    slugs = set()
    for guide in guides:
        slug = guide['slug']
        if not re.fullmatch(r'[a-z][a-z0-9-]{5,79}', slug) or slug in slugs:
            raise ValueError('Guide routes must be unique')
        slugs.add(slug)
        if not re.fullmatch(r'[A-Z]{2}', guide['country']):
            raise ValueError('Guide needs an explicit country code')
        if not (prepared and guide['photo'] == 'blog-cover') and (not guide['photo'].startswith('/assets/') or '..' in guide['photo'] or not (root / guide['photo'].lstrip('/')).is_file()):
            raise ValueError('Guide photograph is unavailable: ' + slug)
        if not all(type(guide[k]) is int and guide[k] > 0 for k in ['width', 'height']):
            raise ValueError('Guide photograph needs measured dimensions')
        for key in ['title', 'seoTitle', 'description', 'intro', 'quick', 'planning', 'alt', 'caption']:
            if not isinstance(guide[key], str) or not guide[key].strip():
                raise ValueError('Missing guide copy: ' + key)
        if not 3 <= len(guide['activities']) <= 10 or not guide['stories'] or not guide['sources']:
            raise ValueError('A guide needs reviewed activities, personal evidence and planning sources')
        for group in ['activities', 'questions', 'stories', 'sources']:
            for row in guide[group]:
                if len(row) != 2 or not all(isinstance(s, str) and s.strip() for s in row):
                    raise ValueError('Invalid guide section')
                if group in ['stories', 'sources']:
                    link_url(row[0])
    return document


def schema(value):
    return '<script type="application/ld+json">' + json.dumps(value, ensure_ascii=False).replace('<', '\\u003c') + '</script>'


def head(title, description, path, photo, graph):
    url = BASE + path
    return ('<!doctype html>\n<html lang="en-GB"><head><meta charset="utf-8"/>'
            '<meta name="viewport" content="width=device-width,initial-scale=1"/>'
            '<meta name="theme-color" content="#0c1b25"/><title>' + escape(title) + ' | ' + BRAND + '</title>'
            '<meta name="description" content="' + escape(description, quote=True) + '"/>'
            '<meta name="robots" content="index,follow,max-image-preview:large"/>'
            '<link rel="canonical" href="' + url + '"/>'
            '<meta property="og:type" content="' + ('website' if path == '/travel-guides' else 'article') + '"/>'
            '<meta property="og:site_name" content="' + BRAND + '"/>'
            '<meta property="og:title" content="' + escape(title, quote=True) + ' | ' + BRAND + '"/>'
            '<meta property="og:description" content="' + escape(description, quote=True) + '"/>'
            '<meta property="og:url" content="' + url + '"/><meta property="og:image" content="' + BASE + photo + '"/>'
            '<meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content="' + escape(title, quote=True) + '"/>'
            '<meta name="twitter:description" content="' + escape(description, quote=True) + '"/>'
            '<meta name="twitter:image" content="' + BASE + photo + '"/>'
            '<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"/>'
            '<link rel="stylesheet" href="/assets/design-system.css"/><link rel="stylesheet" href="/assets/public-pages.css"/>'
            '<link rel="stylesheet" href="/assets/travel-guides.css"/><script defer src="/assets/site-ui.js"></script>'
            + schema({'@context': 'https://schema.org', '@graph': graph}) + '</head>')


def picture(guide, lazy=False):
    return ('<img src="' + guide['photo'] + '" alt="' + escape(guide['alt'], quote=True)
            + '" width="' + str(guide['width']) + '" height="' + str(guide['height'])
            + '" decoding="async" ' + ('loading="lazy"' if lazy else 'fetchpriority="high"') + '/>')


def breadcrumbs(name, path):
    trail = [('Home', '/'), ('Travel guides', '/travel-guides')]
    if path != '/travel-guides':
        trail.append((name, path))
    node = {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': label, 'item': BASE + href}
        for i, (label, href) in enumerate(trail)]}
    html = '<nav class="breadcrumbs wrap" aria-label="Breadcrumb"><ol>' + ''.join(
        '<li>' + ('<span aria-current="page">' + escape(label) + '</span>' if i == len(trail) - 1
                  else '<a href="' + href + '">' + escape(label) + '</a>') + '</li>'
        for i, (label, href) in enumerate(trail)) + '</ol></nav>'
    return node, html


def guide_page(guide, reviewed, all_guides, local_entry_ids=()):
    slug, place = guide['slug'], guide['place']
    path = '/' + slug
    crumb, trail = breadcrumbs(place, path)
    article = {'@type': 'Article', '@id': BASE + path + '#guide', 'headline': guide['title'],
               'description': guide['description'], 'mainEntityOfPage': BASE + path,
               'inLanguage': 'en-GB', 'dateModified': reviewed,
               'author': {'@type': 'Person', '@id': BASE + '/#dainyel', 'name': 'Dainyel', 'url': BASE + '/about'},
               'publisher': {'@type': 'Person', '@id': BASE + '/#dainyel', 'name': 'Dainyel'},
               'image': {'@type': 'ImageObject', 'url': BASE + guide['photo'], 'width': guide['width'],
                         'height': guide['height'], 'caption': guide['caption'], 'creditText': 'Dainyel'},
               'about': {'@type': 'Place', 'name': place},
               'isPartOf': {'@id': BASE + '/#website'}}
    text = head(guide['seoTitle'], guide['description'], path, guide['photo'], [article, crumb])
    if slug == 'things-to-do-in-cusco':
        text = text.replace('</head>', '<link rel="stylesheet" href="/assets/inca-planning-note.css"/></head>')
    text += '<body class="public-page guide-page" data-public-page="travel-guide">{{include:header.html}}<main id="main-content">' + trail
    text += ('<header class="guide-hero wrap"><div><span class="eyebrow">Travel guide · ' + escape(guide['countryName'])
             + '</span><h1>' + escape(guide['title']) + '</h1><p class="guide-intro">' + escape(guide['intro'])
             + '</p><p class="guide-byline">By <a href="/about">Dainyel</a> · Own journeys &amp; photographs<br/>'
             'Guide reviewed <time datetime="' + reviewed + '">' + date.fromisoformat(reviewed).strftime('%d %B %Y')
             + '</time></p></div><figure>' + picture(guide) + '<figcaption>' + escape(guide['caption']) + '</figcaption></figure></header>')
    text += '<div class="guide-layout wrap"><nav class="guide-toc" aria-label="In this guide"><span class="eyebrow">In this guide</span>'
    text += ''.join('<a href="#activity-' + str(i) + '">' + escape(title) + '</a>' for i, (title, _) in enumerate(guide['activities'], 1))
    text += '<a href="#plan">Plan your visit</a><a href="#questions">Useful questions</a></nav><article class="guide-article">'
    text += '<aside class="guide-start" aria-labelledby="start-title"><h2 id="start-title">Where I would start.</h2><p>' + escape(guide['quick']) + '</p></aside>'
    for i, (title, body) in enumerate(guide['activities'], 1):
        text += '<section class="guide-activity" id="activity-' + str(i) + '"><span class="guide-number" aria-hidden="true">' + str(i).zfill(2) + '</span><h2>' + escape(title) + '</h2><p>' + escape(body) + '</p></section>'
    text += '<section id="plan"><h2>Plan your visit.</h2><p>' + escape(guide['planning']) + '</p></section>'
    if slug == 'things-to-do-in-cusco':
        text += planning_note(Path(__file__).resolve().parents[1])
    text += '<section class="guide-questions" id="questions"><h2>Useful questions.</h2>' + ''.join('<details><summary>' + escape(q) + '</summary><p>' + escape(a) + '</p></details>' for q, a in guide['questions']) + '</section>'
    text += '<section class="guide-evidence" id="stories-behind"><span class="eyebrow">The journey behind the guide</span><h2>Read what it was really like.</h2><ul>'
    for href, label in guide['stories']:
        # These are already-public original accounts. They remain accessible on
        # the isolated review site without copying production CMS data there.
        href = BASE + href if href.startswith('/entry/') and href.split('/')[-1] not in local_entry_ids else href
        text += '<li><a href="' + escape(href, quote=True) + '">' + escape(label) + ' →</a></li>'
    text += '</ul><p><a class="text-link" href="/qa">Have a question about my trip? Ask me →</a></p></section>'
    text += '<section class="guide-sources"><h2>Sources &amp; current planning information.</h2><p>The personal accounts above explain what I did. Check current access, prices, transport and conditions with the relevant official source before booking.</p><ul>'
    text += ''.join('<li><a href="' + escape(href, quote=True) + '" rel="noopener">' + escape(label) + '</a></li>' for href, label in guide['sources'])
    text += '</ul></section></article></div>'
    related = [g for g in all_guides if g['country'] == guide['country'] and g['slug'] != slug][:4]
    text += '<section class="guide-next wrap"><h2>Keep exploring.</h2><ul>'
    text += ''.join('<li><a href="/' + g['slug'] + '">' + escape(g['place']) + ' travel guide →</a></li>' for g in related)
    atlas_id = ATLAS_IDS.get(guide['country'], 'country-' + guide['country'].lower())
    text += '<li><a href="/atlas?place=' + atlas_id + '#map">Explore ' + escape(guide['countryName']) + ' in the Atlas →</a></li><li><a href="/travel-guides">All travel guides →</a></li></ul></section>'
    return text + '</main>{{include:footer.html}}</body></html>\n'


def hub_page(guides):
    path = '/travel-guides'
    crumb, trail = breadcrumbs('Travel guides', path)
    description = 'Things to do, places I visited and practical lessons from my journeys through Peru, Colombia, Curaçao, Thailand, Bali, the Philippines and Tunisia.'
    collection = {'@type': 'CollectionPage', '@id': BASE + path, 'name': 'Travel guides by Dainyel',
                  'url': BASE + path, 'description': description, 'inLanguage': 'en-GB',
                  'mainEntity': {'@type': 'ItemList', 'itemListElement': [
                      {'@type': 'ListItem', 'position': i, 'url': BASE + '/' + g['slug'], 'name': g['title']}
                      for i, g in enumerate(guides, 1)]}}
    text = head('Travel Guides: Things to Do by Destination', description, path, guides[0]['photo'], [collection, crumb])
    text += '<script type="module" src="/assets/travel-guides.js"></script><body class="public-page guides-hub" data-public-page="travel-guides">{{include:header.html}}<main id="main-content">' + trail
    text += '<header class="overview-hero"><div class="wrap"><span class="eyebrow">From my travels to yours</span><h1>Travel guides.<br/>For your next detour.</h1><p>Looking for things to do? Start with the places I have explored, the activities I actually tried and the lessons I brought home.</p><p>Pick a guide for practical ideas, then open the full story for the people, photographs and detours behind it.</p></div></header>'
    countries = dict((g['country'], g['countryName']) for g in guides)
    text += '<section class="section guide-directory" aria-labelledby="guides-title"><div class="wrap"><div class="guide-directory-top"><h2 id="guides-title">Choose a place.</h2><label data-guide-filter-control hidden>Explore a country<select data-guide-filter aria-controls="guide-list"><option value="">All places</option>'
    text += ''.join('<option value="' + code + '">' + escape(label) + '</option>' for code, label in countries.items())
    text += '</select></label></div><p class="guide-status" data-guide-status role="status">' + str(len(guides)) + ' guides from my published journeys.</p><div class="guide-grid" id="guide-list">'
    for guide in guides:
        text += '<article class="guide-card" data-guide-country="' + guide['country'] + '"><a href="/' + guide['slug'] + '">' + picture(guide, lazy=True) + '<div><span class="eyebrow">' + escape(guide['countryName']) + '</span><h3>' + escape(guide['place']) + '</h3><p>' + escape(guide['description']) + '</p><span class="guide-read">Read the guide →</span></div></a></article>'
    text += '</div><aside class="guide-approach"><h2>My journeys, your starting point.</h2><p>These guides come from experiences I have already shared. Each one links to the original account and useful planning sources. More places can join as their stories grow.</p><p><a class="text-link" href="/atlas">Explore every visited destination in the Atlas →</a></p></aside></div></section></main>{{include:footer.html}}</body></html>\n'
    return text


def prepare(root):
    if not (root / '.github/content/travel-guides.json').is_file():
        return []
    document = load(root)
    guides = document['guides']
    templates = root / '.github/templates/pages'
    for guide in guides:
        (templates / (guide['slug'] + '.html')).write_text(guide_page(guide, document['reviewed'], guides), encoding='utf-8')
    (templates / 'travel-guides.html').write_text(hub_page(guides), encoding='utf-8')
    public = [{key: g[key] for key in ['slug', 'place', 'country', 'countryName', 'title']} for g in guides]
    (root / 'assets/destination-guide-index.js').write_text('// Reviewed public guide routes. Generated by tools/travel_guides.py.\nexport const guides = Object.freeze(' + json.dumps(public, ensure_ascii=False) + ');\n', encoding='utf-8')
    (root / 'data/destination-guides.json').write_text(json.dumps({'version':1,'guides':public},ensure_ascii=False)+'\n',encoding='utf-8')
    return [g['slug'] + '.html' for g in guides] + ['travel-guides.html']
