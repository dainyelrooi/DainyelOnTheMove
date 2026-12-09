"""Restore exact already-public videos without downloading from Git LFS."""
import argparse
import hashlib
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import urllib.request

MAX_FILE=256*1024*1024
MAX_TOTAL=512*1024*1024
VIDEO_PATH=re.compile(r'assets/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+[.]mp4')
POINTER=re.compile(rb'version https://git-lfs.github.com/spec/v1\noid sha256:([a-f0-9]{64})\nsize ([0-9]+)\n?')

class VideoError(RuntimeError):pass
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

def inside(root,path):
    if not path.resolve().is_relative_to(root.resolve()):raise VideoError('Video path escapes the checkout')
    relative=path.relative_to(root)
    for i in range(1,len(relative.parts)+1):
        part=root.joinpath(*relative.parts[:i])
        if part.is_symlink() or getattr(part,'is_junction',lambda:False)():raise VideoError('Video path is a filesystem link')
    return path

def sha(path):
    digest=hashlib.sha256()
    with path.open('rb') as source:
        for chunk in iter(lambda:source.read(1024*1024),b''):digest.update(chunk)
    return digest.hexdigest()

def matches(path,oid,size):
    return path.is_file() and not path.is_symlink() and path.stat().st_size==size and sha(path)==oid

def manifest(root):
    def git(*args):return subprocess.run(['git','-C',str(root),*args],check=True,capture_output=True).stdout
    paths=[part.decode('utf-8') for part in git('ls-files','-z','--','*.mp4').split(b'\0') if part]
    rows=[]
    for path in paths:
        if not VIDEO_PATH.fullmatch(path):raise VideoError('Unreviewed video path')
        ref='HEAD:'+path
        blob_size=int(git('cat-file','-s',ref))
        # Small new films can be committed directly. Their Git bytes are the
        # approved source; existing LFS films still reuse verified public bytes.
        if blob_size>1024:
            if blob_size>32*1024*1024:raise VideoError('Direct video size requires review')
            content=git('cat-file','blob',ref)
            if len(content)!=blob_size or content[4:8]!=b'ftyp':raise VideoError('Invalid direct MP4')
            rows.append((path,hashlib.sha256(content).hexdigest(),blob_size));continue
        pointer=POINTER.fullmatch(git('cat-file','blob',ref).replace(b'\r\n',b'\n'))
        if not pointer:raise VideoError('Invalid video pointer')
        oid=pointer[1].decode();size=int(pointer[2])
        if not 0<size<=MAX_FILE:raise VideoError('Video size requires review')
        rows.append((path,oid,size))
    if sum({oid:size for _,oid,size in rows}.values())>MAX_TOTAL:raise VideoError('Video cache capacity requires review')
    return sorted(rows)

def published(path):
    # Fixed canonical host, no credentials or redirect/LFS fallback.
    request=urllib.request.Request('https://dainyelonthemove.com/'+path,headers={'User-Agent':'DainyelOnTheMove-PublicVideoReuse/1.0','Accept':'video/mp4'})
    return urllib.request.build_opener(NoRedirect).open(request,timeout=30)

def restore(root,rows,open_public=published):
    if any(not VIDEO_PATH.fullmatch(path) or not re.fullmatch('[a-f0-9]{64}',oid) or type(size) is not int or not 0<size<=MAX_FILE for path,oid,size in rows) or sum({oid:size for _,oid,size in rows}.values())>MAX_TOTAL:raise VideoError('Unreviewed video manifest')
    root=Path(root).resolve();cache=inside(root,root/'.site-video-cache');cache.mkdir(exist_ok=True)
    reused=fetched=0
    for path,oid,size in rows:
        target=inside(root,root/path);saved=inside(root,cache/(oid+'.mp4'))
        if matches(target,oid,size):
            if not matches(saved,oid,size):shutil.copyfile(target,saved)
            reused+=1;continue
        if not matches(saved,oid,size):
            temporary=None
            try:
                with tempfile.NamedTemporaryFile(dir=cache,delete=False) as output:
                    temporary=Path(output.name);digest=hashlib.sha256();total=0
                    with open_public(path) as response:
                        if response.status!=200:raise VideoError('Published video unavailable')
                        while True:
                            chunk=response.read(min(1024*1024,size-total+1))
                            if not chunk:break
                            total+=len(chunk)
                            if total>size:raise VideoError('Published video exceeds approved size')
                            output.write(chunk);digest.update(chunk)
                    if total!=size or digest.hexdigest()!=oid:raise VideoError('Published video differs from approved bytes')
                os.replace(temporary,saved);temporary=None;fetched+=1
            except VideoError:raise
            except Exception:raise VideoError('Published video could not be verified; Git LFS was not downloaded') from None
            finally:
                if temporary and temporary.exists():temporary.unlink()
        else:reused+=1
        with tempfile.NamedTemporaryFile(dir=target.parent,delete=False) as output:temporary=Path(output.name)
        try:shutil.copyfile(saved,temporary);os.replace(temporary,target)
        finally:
            if temporary.exists():temporary.unlink()
        if not matches(target,oid,size):raise VideoError('Hydrated video verification failed')
    return {'verified':len(rows),'reused':reused,'fetchedPublished':fetched}

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--key',action='store_true');args=parser.parse_args()
    root=Path(__file__).resolve().parents[2];rows=manifest(root)
    if args.key:
        value='\n'.join('|'.join(map(str,row)) for row in rows)
        print('key='+hashlib.sha256(value.encode()).hexdigest());return
    result=restore(root,rows)
    print('Verified public videos: {verified}; reused: {reused}; retrieved from current website: {fetchedPublished}. No Git LFS download.'.format(**result))

if __name__=='__main__':
    try:main()
    except VideoError as error:raise SystemExit(str(error))
