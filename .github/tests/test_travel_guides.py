import json
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from travel_guides import load, link_url


class Document(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.h1 = 0
        self.ids = []
        self.meta = {}
        self.canonicals = []
        self.links = []
        self.images = []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'h1': self.h1 += 1
        if 'id' in attrs: self.ids.append(attrs['id'])
        if tag == 'meta': self.meta[attrs.get('name', attrs.get('property'))] = attrs.get('content')
        if tag == 'link' and attrs.get('rel') == 'canonical': self.canonicals.append(attrs['href'])
        if tag == 'a' and attrs.get('href'): self.links.append(attrs['href'])
        if tag == 'img': self.images.append(attrs)


class TravelGuideTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = load(ROOT)
        cls.guides = cls.source['guides']
        cls.pages = {g['slug']: (ROOT / (g['slug'] + '.html')).read_text(encoding='utf-8') for g in cls.guides}

    def test_each_guide_is_an_independent_crawlable_page_with_consistent_identity(self):
        titles, descriptions = [], []
        for guide in self.guides:
            with self.subTest(guide=guide['slug']):
                text = self.pages[guide['slug']]
                page = Document(text)
                self.assertEqual(page.h1, 1)
                self.assertEqual(len(page.ids), len(set(page.ids)))
                canonical = 'https://dainyelonthemove.com/' + guide['slug']
                self.assertEqual(page.canonicals, [canonical])
                self.assertEqual(page.meta['og:url'], canonical)
                self.assertEqual(page.meta['description'], guide['description'])
                self.assertIn('index,follow', page.meta['robots'])
                self.assertIn(canonical, (ROOT / 'sitemap.xml').read_text(encoding='utf-8'))
                self.assertNotIn('{{include:', text)
                titles.append(re.search(r'<title>(.*?)</title>', text)[1])
                descriptions.append(page.meta['description'])
                for link in page.links:
                    parsed = urlsplit(link)
                    if not parsed.path and parsed.fragment:
                        self.assertIn(parsed.fragment, page.ids)
                    if not parsed.netloc and parsed.path.endswith(('.html', '.webp')):
                        self.assertTrue((ROOT / parsed.path.lstrip('/')).is_file())
        self.assertEqual(len(titles), len(set(titles)))
        self.assertEqual(len(descriptions), len(set(descriptions)))

    def test_visible_personal_evidence_photograph_and_schema_agree(self):
        for guide in self.guides:
            with self.subTest(guide=guide['slug']):
                text = self.pages[guide['slug']]
                page = Document(text)
                self.assertTrue(any(image.get('src') == guide['photo'] and image.get('alt') == guide['alt']
                                    and int(image['width']) == guide['width'] and int(image['height']) == guide['height']
                                    for image in page.images))
                graphs = [json.loads(s) for s in re.findall(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)]
                nodes = [node for graph in graphs for node in graph.get('@graph', [graph])]
                article = next(node for node in nodes if node.get('@type') == 'Article')
                self.assertEqual(article['headline'], guide['title'])
                self.assertEqual(article['author']['name'], 'Dainyel')
                self.assertEqual(article['author']['url'], 'https://dainyelonthemove.com/about')
                self.assertEqual(article['dateModified'], self.source['reviewed'])
                self.assertNotIn('datePublished', article)  # No invented historical publication date.
                self.assertFalse(any(node.get('@type') in ['Review', 'AggregateRating', 'FAQPage'] for node in nodes))
                for href, _ in guide['stories']:
                    expected = 'https://dainyelonthemove.com' + href if href.startswith('/entry/') else href
                    self.assertIn(expected, page.links)
                    if not href.startswith('/entry/'):
                        parsed = urlsplit(href)
                        file = ROOT / (parsed.path.strip('/') + '.html')
                        self.assertTrue(file.is_file())
                        if parsed.fragment: self.assertIn(parsed.fragment, Document(file.read_text(encoding='utf-8')).ids)

    def test_hub_is_complete_without_javascript_and_matches_the_index_and_search(self):
        text = (ROOT / 'travel-guides.html').read_text(encoding='utf-8')
        page = Document(text)
        self.assertEqual(page.h1, 1)
        self.assertEqual(text.count('class="guide-card"'), len(self.guides))
        self.assertNotIn('class="guide-card" hidden', text)
        search = json.loads((ROOT / 'data/site-search.json').read_text(encoding='utf-8'))
        routes = json.loads((ROOT / '.github/content-routes.json').read_text(encoding='utf-8'))
        for guide in self.guides:
            self.assertIn('/' + guide['slug'], page.links)
            self.assertIn(guide['slug'] + '.html', routes)
            row = next(row for row in search if row['url'] == '/' + guide['slug'])
            self.assertEqual(row['type'], 'Travel Guide')
            self.assertEqual(row['text'], guide['description'])

    def test_guide_links_are_public_and_never_create_an_unsafe_target(self):
        for invalid in ['javascript:alert(1)', '//example.org', 'https://user:pass@example.org', '/private/../secret', 'https://example.org/ bad']:
            with self.assertRaises(ValueError): link_url(invalid)
        for href in ['/travel-guides', '/philippines#el-nido', 'https://www.tourismthailand.org/Attraction/ancient-city']:
            self.assertEqual(link_url(href), href)


if __name__ == '__main__': unittest.main()
