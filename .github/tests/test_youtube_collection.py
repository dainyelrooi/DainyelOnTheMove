"""Public video snapshots and player bindings; no network, account or mail."""
import copy
from datetime import datetime, timezone
import importlib.util
import io
import json
import re
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
import youtube_collection as view
spec = importlib.util.spec_from_file_location('youtube_feed', ROOT / '.github/tools/latest-youtube.py')
feed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(feed)
FILM, SHORT = 'aaaaaaaaaaa', 'bbbbbbbbbbb'
JPEG = b'\xff\xd8\xffisolated-thumbnail'
NOW = datetime(2025, 1, 1, tzinfo=timezone.utc)


def xml():
    return ('<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">'
            '<yt:channelId>' + view.CHANNEL + '</yt:channelId>' + ''.join(
                '<entry><yt:videoId>' + identifier + '</yt:videoId><title>' + title + '</title><published>' + at + '</published></entry>'
                for identifier, title, at in [(SHORT, 'New short', '2024-12-22T12:00:00Z'),
                                               (FILM, 'A film called #Shorts', '2024-12-20T12:00:00Z'),
                                               ('ccccccccccc', 'Future premiere', '2030-01-01T12:00:00Z')]) + '</feed>').encode()


def tab(kind, identity=view.CHANNEL):
    item = ({'contentId': FILM, 'contentType': 'LOCKUP_CONTENT_TYPE_VIDEO', 'contentImage': {
        'thumbnailViewModel': {'overlays': [{'thumbnailBadgeViewModel': {'text': '33:07'}}]}}}
        if kind == 'film' else {'onTap': {'innertubeCommand': {'reelWatchEndpoint': {'videoId': SHORT}}}})
    return ('<script>var ytInitialData = ' + json.dumps({'metadata': {'channelMetadataRenderer': {'externalId': identity}},
           'contents': [{'lockupViewModel' if kind == 'film' else 'shortsLockupViewModel': item}]}) + ';</script>').encode()


def fetch(url, maximum):
    if '/feeds/' in url: return xml()
    if url.endswith('/videos'): return tab('film')
    if url.endswith('/shorts'): return tab('short')
    if url.startswith('https://i.ytimg.com/vi/'): return JPEG
    raise AssertionError('Unexpected fixture request')


class YouTubeTests(unittest.TestCase):
    def test_home_film_collection_starts_with_three_newest_films_and_excludes_shorts(self):
        rows=[]
        for n in range(5):
            rows.append({'videoId':chr(97+n)*11,'kind':'film','title':'Film '+str(n),'publishedAt':'2024-12-'+str(20+n)+'T12:00:00Z','durationSeconds':600,'poster':'/assets/optimized/youtube/'+chr(97+n)*11+'.jpg'})
        rows.append({**rows[0],'videoId':'sssssssssss','kind':'short','publishedAt':'2024-12-29T12:00:00Z','poster':'/assets/optimized/youtube/sssssssssss.jpg'})
        data=view.validate({'schemaVersion':1,'channelId':view.CHANNEL,'latestFilmId':'eeeeeeeeeee','videos':rows})
        text=view.render('<!-- youtube-featured:start --><!-- youtube-featured:end --><a href="#film-road">Original film</a>',data)
        self.assertEqual(re.findall(r'data-home-latest-film="([^"]+)"',text),['eeeeeeeeeee','ddddddddddd','ccccccccccc'])
        self.assertNotIn('sssssssssss',text)
        self.assertIn('Original film',text)

    def test_feed_outage_can_use_verified_public_video_metadata(self):
        def public_fallback(url,maximum):
            if '/feeds/' in url:raise feed.urllib.error.HTTPError(url,503,'Unavailable',{},None)
            if '/watch?' in url:
                identifier=url.split('v=')[1]
                return ('<script>var ytInitialPlayerResponse = '+json.dumps({'playabilityStatus':{'status':'OK'},
                    'videoDetails':{'videoId':identifier,'channelId':view.CHANNEL,'isPrivate':False,'title':'Public video'},
                    'microformat':{'playerMicroformatRenderer':{'publishDate':'2024-12-20T12:00:00+00:00'}}})+';</script>').encode()
            return fetch(url,maximum)
        with tempfile.TemporaryDirectory() as directory:
            data=feed.snapshot(Path(directory),public_fallback,NOW,check=True)
            self.assertEqual({row['videoId'] for row in data['videos']},{FILM,SHORT})
            self.assertEqual(data['latestFilmId'],FILM)

    def test_watch_fallback_rejects_wrong_owner_or_inexact_time(self):
        data={'playabilityStatus':{'status':'OK'},'videoDetails':{'videoId':FILM,'channelId':view.CHANNEL,'isPrivate':False,'title':'Public'},'microformat':{'playerMicroformatRenderer':{'publishDate':'2024-12-20'}}}
        def raw():return ('var ytInitialPlayerResponse = '+json.dumps(data)+';').encode()
        with self.assertRaises(ValueError):feed.public_watch(raw(),FILM,NOW)
        data['videoDetails']['channelId']='another-channel'
        with self.assertRaises(ValueError):feed.public_watch(raw(),FILM,NOW)

    def test_temporary_provider_failure_retries_with_a_bound(self):
        error=feed.urllib.error.HTTPError('https://www.youtube.com/',503,'Unavailable',{},None)
        with patch.object(feed.urllib.request,'urlopen',side_effect=[error,error,io.BytesIO(b'public')]) as read,patch.object(feed.time,'sleep') as wait:
            self.assertEqual(feed.download('https://www.youtube.com/',100),b'public')
            self.assertEqual(read.call_count,3)
            self.assertEqual([c.args[0] for c in wait.call_args_list],[5,15])

    def test_denied_access_or_long_cooldown_is_not_retried(self):
        for code,headers in [(403,{}),(429,{'Retry-After':'3600'})]:
            error=feed.urllib.error.HTTPError('https://www.youtube.com/',code,'Unavailable',headers,None)
            with patch.object(feed.urllib.request,'urlopen',side_effect=error) as read,patch.object(feed.time,'sleep') as wait:
                with self.assertRaises(feed.urllib.error.HTTPError):feed.download('https://www.youtube.com/',100)
                self.assertEqual(read.call_count,1);wait.assert_not_called()

    def test_snapshot_uses_actual_format_not_hashtags_and_home_chooses_latest_film(self):
        with tempfile.TemporaryDirectory() as directory:
            data = feed.snapshot(Path(directory), fetch, NOW)
            self.assertEqual([r['kind'] for r in data['videos']], ['short', 'film'])
            self.assertEqual(data['latestFilmId'], FILM)
            self.assertEqual(data['videos'][1]['durationSeconds'], 1987)
            self.assertEqual((Path(directory) / 'assets/optimized/youtube-latest.jpg').read_bytes(), JPEG)

    def test_check_does_not_write_or_fetch_images(self):
        with tempfile.TemporaryDirectory() as directory:
            def metadata_only(url, maximum):
                self.assertNotIn('ytimg.com', url)
                return fetch(url, maximum)
            feed.snapshot(Path(directory), metadata_only, NOW, check=True)
            self.assertEqual(list(Path(directory).iterdir()), [])

    def test_failure_preserves_previous_snapshot_and_posters(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            feed.snapshot(root, fetch, NOW)
            before = {p.relative_to(root): p.read_bytes() for p in root.rglob('*') if p.is_file()}
            def broken(url, maximum):
                if url.endswith('/shorts'): raise TimeoutError('isolated failure')
                return fetch(url, maximum)
            with self.assertRaises(TimeoutError): feed.snapshot(root, broken, NOW)
            self.assertEqual(before, {p.relative_to(root): p.read_bytes() for p in root.rglob('*') if p.is_file()})

    def test_invalid_thumbnail_leaves_no_partial_snapshot(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with self.assertRaises(ValueError):
                feed.snapshot(root, lambda url, size: b'<html>' if 'ytimg.com' in url else fetch(url, size), NOW)
            self.assertEqual(list(root.iterdir()), [])

    def test_identical_sync_is_a_noop(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); feed.snapshot(root, fetch, NOW)
            before = {p: p.stat().st_mtime_ns for p in root.rglob('*') if p.is_file()}
            feed.snapshot(root, fetch, NOW)
            self.assertEqual(before, {p: p.stat().st_mtime_ns for p in root.rglob('*') if p.is_file()})

    def test_wrong_channel_missing_tab_and_duplicate_feed_fail_closed(self):
        for raw in [b'<script>var ytInitialData = {};</script>', tab('film', 'another-channel')]:
            with self.assertRaises(ValueError): feed.public_tab(raw, 'film')
        with self.assertRaises(ValueError): feed.public_feed(xml().replace(SHORT.encode(), FILM.encode()), NOW)
        with self.assertRaises(ValueError): feed.public_feed(xml().replace(view.CHANNEL.encode(), b'other'), NOW)

    def test_upcoming_or_live_cards_are_not_published_films(self):
        for badge in [b'LIVE', b'UPCOMING', b'99:99']:
            with self.assertRaises(ValueError): feed.public_tab(tab('film').replace(b'33:07', badge), 'film')

    def test_render_escapes_copy_keeps_video_identity_and_no_preconsent_connection(self):
        data = feed.snapshot(ROOT, fetch, NOW, check=True)
        data['videos'][1]['title'] = '<script>unsafe</script> & title'
        markup = view.render('<!-- youtube-home:start --><!-- youtube-home:end --><!-- youtube-cards:start --><!-- youtube-cards:end --><section id="youtube-player"></section>', data)
        self.assertNotIn('<iframe', markup)
        self.assertNotIn('<script>', markup)
        self.assertIn('&lt;script&gt;', markup)
        self.assertIn('id="youtube-diary" data-youtube-kind="film" href="#youtube-' + FILM, markup)
        self.assertIn('data-embed-url="https://www.youtube-nocookie.com/embed/' + FILM, markup)
        self.assertEqual(markup.count('id="youtube-' + FILM + '"'), 1)
        self.assertNotIn('i.ytimg.com', markup)

    def test_invalid_identity_future_or_external_poster_rejected(self):
        original = feed.snapshot(ROOT, fetch, NOW, check=True)
        for key, value in [('videoId', '../private'), ('poster', 'https://external.invalid/pic.jpg'),
                           ('publishedAt', '2099-01-01T00:00:00Z'), ('durationSeconds', -1)]:
            data = copy.deepcopy(original); data['videos'][0][key] = value
            with self.assertRaises(ValueError): view.validate(data)

    def test_workflow_reuses_clock_and_checks_out_again_after_archive_even_on_failure(self):
        workflow = (ROOT / '.github/workflows/postcard-archive.yml').read_text()
        youtube = workflow.split('\n  youtube:\n', 1)[1]
        self.assertIn('needs: archive', youtube)
        self.assertIn('!cancelled()', youtube)
        self.assertIn('uses: actions/checkout@v5', youtube)
        self.assertNotIn('BREVO_API_KEY', youtube)
        self.assertEqual(workflow.count('cron:'), 1)


if __name__ == '__main__': unittest.main()
