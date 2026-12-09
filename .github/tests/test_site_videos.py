import hashlib
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace

spec=importlib.util.spec_from_file_location('site_videos',Path(__file__).parents[1]/'tools/site-videos.py')
videos=importlib.util.module_from_spec(spec);spec.loader.exec_module(videos)

class Response(io.BytesIO):
    status=200

class PublicVideoReuse(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name);(self.root/'assets').mkdir()
        self.data=b'isolated public video bytes';self.oid=hashlib.sha256(self.data).hexdigest();self.path='assets/fixture.mp4';self.target=self.root/self.path
        self.pointer=('version https://git-lfs.github.com/spec/v1\noid sha256:'+self.oid+'\nsize '+str(len(self.data))+'\n').encode();self.target.write_bytes(self.pointer)
        self.rows=[(self.path,self.oid,len(self.data))]

    def test_a_valid_cache_restores_without_any_network_or_lfs_download(self):
        cache=self.root/'.site-video-cache';cache.mkdir();(cache/(self.oid+'.mp4')).write_bytes(self.data)
        def forbidden(path):self.fail('A verified cache must not cause a network request')
        value=videos.restore(self.root,self.rows,forbidden)
        self.assertEqual(self.target.read_bytes(),self.data);self.assertEqual(value['fetchedPublished'],0)

    def test_a_missing_or_corrupt_cache_fetches_only_the_expected_public_path(self):
        cache=self.root/'.site-video-cache';cache.mkdir();(cache/(self.oid+'.mp4')).write_bytes(b'corrupt cache')
        called=[]
        def public(path):called.append(path);return Response(self.data)
        value=videos.restore(self.root,self.rows,public)
        self.assertEqual(called,[self.path]);self.assertEqual(value['fetchedPublished'],1);self.assertEqual(self.target.read_bytes(),self.data)

    def test_truncated_oversized_or_changed_public_bytes_never_replace_the_pointer(self):
        for content in [self.data[:-1],self.data+b'extra',b'x'*len(self.data)]:
            with self.assertRaises(videos.VideoError):videos.restore(self.root,self.rows,lambda path:Response(content))
            self.assertEqual(self.target.read_bytes(),self.pointer)
            self.assertEqual(list((self.root/'.site-video-cache').iterdir()),[])

    def test_network_failure_keeps_the_pointer_and_has_no_lfs_fallback(self):
        def unavailable(path):raise OSError('isolated connection failure')
        with self.assertRaisesRegex(videos.VideoError,'Git LFS was not downloaded'):videos.restore(self.root,self.rows,unavailable)
        self.assertEqual(self.target.read_bytes(),self.pointer)

    def test_unsafe_paths_sizes_and_cache_links_are_rejected_before_network(self):
        for change in [('assets/../private/fixture.mp4',self.oid,len(self.data)),(self.path,'../escape',len(self.data)),(self.path,self.oid,videos.MAX_FILE+1)]:
            with self.assertRaises(videos.VideoError):videos.restore(self.root,[change],lambda path:self.fail('unsafe network request'))
        outside=self.root/'outside';outside.mkdir()
        try:(self.root/'.site-video-cache').symlink_to(outside,target_is_directory=True)
        except OSError:return # Symlink privileges are unavailable on some Windows hosts.
        with self.assertRaises(videos.VideoError):videos.restore(self.root,self.rows,lambda path:self.fail('linked cache request'))

    def test_an_already_verified_working_file_is_preserved_without_download(self):
        self.target.write_bytes(self.data)
        value=videos.restore(self.root,self.rows,lambda path:self.fail('redundant download'))
        self.assertEqual(value['reused'],1);self.assertEqual(self.target.read_bytes(),self.data)

    def test_direct_git_mp4_uses_its_committed_bytes_as_the_reviewed_source(self):
        content=b'\x00\x00\x00\x18ftypisom'+b'\x00'*1200
        def git(args,**kwargs):
            command=args[3:]
            result=(self.path+'\0').encode() if command[0]=='ls-files' else str(len(content)).encode() if command[0]=='cat-file' and command[1]=='-s' else content
            return SimpleNamespace(stdout=result)
        with patch.object(videos.subprocess,'run',git):rows=videos.manifest(self.root)
        self.assertEqual(rows,[(self.path,hashlib.sha256(content).hexdigest(),len(content))])
        self.target.write_bytes(content)
        self.assertEqual(videos.restore(self.root,rows,lambda path:self.fail('A directly committed new film needs no existing public copy'))['reused'],1)

    def test_non_mp4_direct_git_content_is_rejected(self):
        content=b'not a video'+b'x'*1200
        def git(args,**kwargs):
            command=args[3:]
            return SimpleNamespace(stdout=(self.path+'\0').encode() if command[0]=='ls-files' else str(len(content)).encode() if command[1]=='-s' else content)
        with patch.object(videos.subprocess,'run',git),self.assertRaisesRegex(videos.VideoError,'Invalid direct MP4'):videos.manifest(self.root)

if __name__=='__main__':unittest.main()
