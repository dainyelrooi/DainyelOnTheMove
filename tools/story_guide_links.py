"""Reciprocal links from original stories to their reviewed public guides."""
from html import escape
import re
from urllib.parse import urlsplit

BASE = 'https://dainyelonthemove.com'


def story_path(value):
    url = urlsplit(value)
    if url.netloc and (url.scheme != 'https' or url.netloc != 'dainyelonthemove.com'):
        return None
    path = '/' + url.path.lstrip('/')
    return path.removesuffix('.html')


def add_guide_links(text, path, guides):
    """Call only with the public authored/eligible guide collection, never requests."""
    path = story_path(path)
    links = {}
    for guide in guides:
        if any(story_path(href) == path for href, _ in guide['stories']):
            links.setdefault(guide['slug'], guide['place'])
    # Only replace this projection; leave the saved article and metadata untouched.
    text = re.sub(r'<aside\b[^>]*\bdata-companion-guide(?:\s|=|>)[\s\S]*?</aside>', '', text)
    if not links:
        return text
    block = '<aside class="wrap" data-companion-guide data-editor-static>' + ''.join(
        '<p><a class="text-link" href="/' + escape(slug, quote=True) + '">Plan your visit: '
        + escape(place) + ' travel guide →</a></p>' for slug, place in links.items()) + '</aside>'
    return text.replace('</main>', block + '</main>', 1)
