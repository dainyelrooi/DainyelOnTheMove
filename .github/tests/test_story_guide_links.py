import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools'))
from story_guide_links import add_guide_links
from journey_content import page


class StoryGuideLinks(unittest.TestCase):
    def test_exact_original_story_and_single_projection(self):
        guide = {'slug': 'things-to-do-in-example', 'place': 'Example & surroundings',
                 'stories': [['https://dainyelonthemove.com/example.html#chapter', 'Original account']]}
        original = '<head><title>Original</title></head><main><article data-server-content-hash="unchanged">Saved words.</article></main>'
        result = add_guide_links(original, '/example', [guide])
        self.assertIn('href="/things-to-do-in-example"', result)
        self.assertIn('Example &amp; surroundings', result)
        self.assertIn('<article data-server-content-hash="unchanged">Saved words.</article>', result)
        self.assertEqual(add_guide_links(result, '/example', [guide]), result)
        self.assertEqual(add_guide_links(result, '/example', []), original)
        self.assertEqual(add_guide_links(original, '/example-other', [guide]), original)

    def test_external_story_does_not_match_local_path(self):
        guide = {'slug': 'things-to-do-in-example', 'place': 'Example',
                 'stories': [['https://example.org/example', 'Outside source']]}
        original = '<main>Original.</main>'
        self.assertEqual(add_guide_links(original, '/example', [guide]), original)

    def test_postcard_metadata_keeps_visible_letter_and_original_url(self):
        result = page('postcard-example.html', 'An original heading', 'Original introduction.',
                      '<article>Original letter.</article>', 'Postcards from Dainyel',
                      seo_title='Postcard: An original heading',
                      seo_description='Postcard sent 16 December 2026: Original introduction.')
        self.assertIn('<title>Postcard: An original heading | Dainyel on the Move</title>', result)
        self.assertIn('<h1>An original heading</h1>', result)
        self.assertIn('<article>Original letter.</article>', result)
        self.assertIn('https://dainyelonthemove.com/postcard-example', result)
        for name in ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']:
            self.assertIn('name="' + name + '"', result)


if __name__ == '__main__':
    unittest.main()
