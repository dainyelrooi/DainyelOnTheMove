import copy
from datetime import datetime, timezone, timedelta
import json
from pathlib import Path
import sys
import tempfile
import subprocess
import unittest

SOURCE=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(SOURCE/'tools'))
import paired_travel_guides as paired

ID='entry-'+'a'*32
PHOTO='photo-'+'b'*32
NOW=datetime.now(timezone.utc)-timedelta(seconds=5)
STAMP=NOW.isoformat()

def guide(slug='isolated-guide',place='Synthetic destination'):
    return dict(slug=slug,place=place,country='PE',countryName='Peru',title='Isolated guide fixture',seoTitle='Isolated guide fixture',description='A synthetic guide used only in a disposable test.',photo='/assets/fixture.webp',width=1,height=1,alt='Synthetic fixture',caption='Synthetic fixture',intro='Private prepared fixture prose.',quick='Synthetic fixture.',planning='Synthetic fixture.',activities=[['First fixture','Synthetic copy.'],['Second fixture','Synthetic copy.'],['Third fixture','Synthetic copy.']],questions=[['Fixture question?','Fixture answer.']],stories=[['/entry/'+ID,'Original fixture']],sources=[['https://example.org/','Synthetic reference']])

def entry():
    return dict(id=ID,version=1,kind='blog',title='Isolated blog fixture',excerpt='Synthetic public copy.',body='Synthetic blog body.',place='Synthetic destination',sources='',videoUrl='',photoIds=[PHOTO],photoPlacements=[0],heroPhotoId=PHOTO,heroPosition='center',heroLayout='split',storyLabel='',tripPeriod='',publishedAt=STAMP,updatedAt=STAMP,photos=[dict(id=PHOTO,src='/assets/fixture.webp',width=1,height=1,alt='Fixture')])

def request():
    prepared=guide('things-to-do-in-isolated','Another synthetic destination');prepared['photo']='blog-cover'
    return dict(version=1,entryId=ID,blogHash=paired.content_hash(entry()),guideJson=json.dumps(dict(guide=prepared,reviewed='2026-01-01')),state='prepared',revision=1,draftRevision=1,updatedAt=STAMP)

class PairedGuideTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup);self.root=Path(self.temp.name)
        for folder in ['.github/content','.github/server','assets','data/public-content']:(self.root/folder).mkdir(parents=True)
        (self.root/'.github/content/travel-guides.json').write_text(json.dumps(dict(reviewed='2026-01-01',guides=[guide()])),encoding='utf-8')
        (self.root/'.github/server/public-shell.json').write_text(json.dumps(dict(header='<header>Fixture</header>',footer='<footer>Fixture</footer>')),encoding='utf-8')
        for name in ['fixture.webp','design-system.css','public-pages.css','travel-guides.css','site-ui.js','privacy-choices.css','privacy-consent.js','travel-tools.css','travel-guides.js']:(self.root/'assets'/name).write_bytes(b'fixture')
        (self.root/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://dainyelonthemove.com/existing</loc></url></urlset>',encoding='utf-8')
        self.cms=dict(version=1,complete=True,space='staging',generation='fixture-generation',generatedAt=STAMP,entries=[])
        self.pages={}
    def run_release(self,entries,requests):
        self.cms['entries']=entries;self.pages={e['id']:'<main><article data-server-entry>Fixture blog</article></main>' for e in entries}
        paired.publish(self.root,self.cms,self.pages,requests)
    def public_text(self):
        return ''.join(p.read_text(encoding='utf-8') for p in self.root.rglob('*') if p.is_file() and p.suffix in {'.json','.html','.xml'} and '.github' not in p.parts)
    def test_pending_or_changed_blog_never_exposes_private_guide_anywhere(self):
        self.run_release([],[request()]);self.assertNotIn('Another synthetic destination',self.public_text())
        changed=entry();changed['body']='A later unapproved revision.'
        self.run_release([changed],[request()]);self.assertFalse((self.root/'things-to-do-in-isolated.html').exists())
        self.assertNotIn('Another synthetic destination',self.public_text())
    def test_exact_blog_releases_photo_card_search_sitemap_and_reciprocal_link(self):
        self.run_release([entry()],[request()])
        html=(self.root/'things-to-do-in-isolated.html').read_text(encoding='utf-8')
        self.assertIn('/assets/fixture.webp',html);self.assertIn('/entry/'+ID,html)
        self.assertIn('/things-to-do-in-isolated',self.pages[ID]);self.assertIn('things-to-do-in-isolated',(self.root/'sitemap.xml').read_text())
        self.assertIn('Another synthetic destination',(self.root/'travel-guides.html').read_text())
        self.assertTrue(any(r['url']=='/things-to-do-in-isolated' for r in json.loads((self.root/'data/site-search.json').read_text())))
    def test_retry_and_retention_are_idempotent_without_a_private_read(self):
        self.run_release([entry()],[request()]);before=self.public_text()
        self.run_release([entry()],[request()]);self.assertEqual(before,self.public_text())
        self.run_release([entry()],None);self.assertEqual(before,self.public_text())
    def test_withdrawal_removes_only_owned_ephemeral_page_and_restores_base(self):
        self.run_release([entry()],[request()]);self.cms['generation']='later-generation'
        self.run_release([],[request()]);self.assertFalse((self.root/'things-to-do-in-isolated.html').exists())
        self.assertTrue((self.root/'isolated-guide.html').exists());self.assertNotIn('Another synthetic destination',self.public_text())
        self.assertIn('/existing',(self.root/'sitemap.xml').read_text())
    def test_disabled_invalid_wrong_kind_future_and_missing_photo_stay_private(self):
        for change in ['disabled','invalid','wrong-kind','future','photo']:
            with self.subTest(change=change):
                value=request();blog=entry()
                if change=='disabled':value['state']='disabled'
                if change=='invalid':value['guideJson']='invalid json'
                if change=='wrong-kind':blog['kind']='field-note';value['blogHash']=paired.content_hash(blog)
                if change=='future':blog['publishedAt']=(NOW+timedelta(days=1)).isoformat()
                if change=='photo':blog['photos']=[]
                self.run_release([blog],[value]);self.assertFalse((self.root/'things-to-do-in-isolated.html').exists())
    def test_updated_existing_guide_keeps_url_and_withdrawal_restores_original(self):
        value=request();payload=json.loads(value['guideJson']);payload['guide']['slug']='isolated-guide';payload['guide']['place']='Synthetic destination';payload['guide']['title']='Reviewed updated guide';value['guideJson']=json.dumps(payload)
        self.run_release([entry()],[value]);self.assertIn('Reviewed updated guide',(self.root/'isolated-guide.html').read_text())
        self.run_release([],[]);html=(self.root/'isolated-guide.html').read_text();self.assertIn('Isolated guide fixture',html);self.assertNotIn('Reviewed updated guide',html)
    def test_approved_production_releases_but_rejects_a_staging_registry(self):
        self.cms['space']='production';self.run_release([entry()],[request()]);self.assertTrue((self.root/'things-to-do-in-isolated.html').exists())
        registry=self.root/paired.REGISTRY;data=json.loads(registry.read_text());data['space']='staging';registry.write_text(json.dumps(data))
        self.assertEqual(paired.retained_requests(self.root,self.cms),[])
    def test_unknown_space_does_not_publish_guides(self):
        self.cms['space']='unknown';self.run_release([entry()],[request()]);self.assertFalse((self.root/'things-to-do-in-isolated.html').exists())
    def test_multiple_prepared_revisions_keep_the_current_public_guide_until_replacement(self):
        original=request();later=entry();later['body']='Reviewed future blog text.'
        next_request=request();next_request['blogHash']=paired.content_hash(later)
        payload=json.loads(next_request['guideJson']);payload['guide']['intro']='Reviewed later guide text.';next_request['guideJson']=json.dumps(payload)
        self.run_release([entry()],[original,next_request]);self.assertNotIn('Reviewed later guide text.',(self.root/'things-to-do-in-isolated.html').read_text())
        self.run_release([later],[original,next_request]);self.assertIn('Reviewed later guide text.',(self.root/'things-to-do-in-isolated.html').read_text())
    def test_browser_and_server_match_the_same_unicode_content_without_publication_timestamps(self):
        value=entry();value['body']='A café, a quote: "hello", and a walk ☕.'
        script='import {blogGuideHash} from '+json.dumps((SOURCE/'assets/prepared-guide-model.js').as_uri())+';import{readFileSync}from "node:fs";console.log(await blogGuideHash(JSON.parse(readFileSync(0,"utf8"))));'
        result=subprocess.run(['node','--input-type=module','-e',script],input=json.dumps(value),capture_output=True,text=True,encoding='utf-8',check=True)
        self.assertEqual(result.stdout.strip(),paired.content_hash(value))
    def test_guide_cannot_overwrite_an_unrelated_public_route(self):
        value=request();payload=json.loads(value['guideJson']);payload['guide']['slug']='stories';value['guideJson']=json.dumps(payload)
        (self.root/'stories.html').write_text('Original story listing',encoding='utf-8')
        self.run_release([entry()],[value]);self.assertEqual((self.root/'stories.html').read_text(),'Original story listing')
    def test_invalid_atlas_metadata_holds_only_its_guide(self):
        for key,data in [('country','QQ'),('place','x'*121),('title','x'*201)]:
            with self.subTest(key=key):
                value=request();payload=json.loads(value['guideJson']);payload['guide'][key]=data;value['guideJson']=json.dumps(payload)
                self.run_release([entry()],[value])
                self.assertFalse((self.root/'things-to-do-in-isolated.html').exists())
                metadata=json.loads((self.root/'data/destination-guides.json').read_text())
                self.assertEqual(len(metadata['guides']),1)
    def test_later_blog_updates_one_destination_guide_and_preserves_older_blog_links(self):
        older=entry();newer=entry();newer['id']='entry-'+'1'*32
        newer['publishedAt']=(NOW+timedelta(seconds=1)).isoformat()
        self.cms['generatedAt']=(NOW+timedelta(seconds=2)).isoformat()
        first=request();latest=request();latest['entryId']=newer['id'];latest['blogHash']=paired.content_hash(newer)
        payload=json.loads(latest['guideJson']);payload['guide']['intro']='Newest reviewed destination guide.';payload['guide']['stories']=[];latest['guideJson']=json.dumps(payload)
        for order in [[first,latest],[latest,first]]:
            self.run_release([older,newer],order)
            html=(self.root/'things-to-do-in-isolated.html').read_text()
            self.assertIn('Newest reviewed destination guide.',html)
            self.assertIn('/entry/'+older['id'],html);self.assertIn('/entry/'+newer['id'],html)
            for blog in [older,newer]:self.assertIn('/things-to-do-in-isolated',self.pages[blog['id']])
            metadata=json.loads((self.root/'data/destination-guides.json').read_text())
            self.assertEqual(sum(g['slug']=='things-to-do-in-isolated' for g in metadata['guides']),1)
        before=self.public_text();self.run_release([older,newer],None);self.assertEqual(self.public_text(),before)
        # Withdrawing the newer source restores the earlier reviewed copy.
        self.run_release([older],[first,latest])
        self.assertNotIn('Newest reviewed destination guide.',(self.root/'things-to-do-in-isolated.html').read_text())

if __name__=='__main__':unittest.main()
