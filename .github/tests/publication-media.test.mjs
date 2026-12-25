import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateEntry,chaptersFrom,readingMinutes,MAX_PHOTOS,articleBlocks,storyMedia} from '../../assets/publishing-model.js';
import {renderEntries} from '../tools/render-public-entries.mjs';
import {initPublishingMedia} from '../../assets/publishing-reader.js';

const base='https://dainyelonthemove.com/assets/cartagena/';
const photo={src:base+'real-owner-photo.webp',alt:'An owner photograph <script>alert(1)</script>',width:1600,height:900};
const film={src:base+'real-owner-film.mp4',poster:base+'film-poster.webp',alt:'A real travel film',width:1080,height:1920};
const directive=(type,value)=>':::'+type+'\n'+JSON.stringify(value)+'\n:::';
const stamp='2026-12-09T10:00:00Z',id='entry-'+'a'.repeat(32);
const entry={id,version:1,kind:'blog',title:'Owner travel story',excerpt:'An introduction to the actual journey.',body:'Opening words from the owner.',place:'Cartagena, Colombia',sources:'',videoUrl:'',photoIds:[],photoPlacements:[],heroPhotoId:'',heroLayout:'wide',heroPosition:'center',storyLabel:'',tripPeriod:'',publishedAt:stamp,updatedAt:stamp,photos:[]};
const render=value=>renderEntries({space:'staging',generatedAt:stamp,entries:[value],summaries:[value]},'<html><head></head><body><main></main></body></html>').pages[id];

test('bounded body directives support all owner media without changing the photo/schema contract',()=>{
  assert.equal(MAX_PHOTOS,12);
  const body=directive('hero-film',film)+'\n\nOpening prose.\n\n## One chapter\n\n'+directive('gallery',Array.from({length:29},()=>photo))+'\n\n'+directive('film',film);
  assert.doesNotThrow(()=>validateEntry({...entry,body}));
  assert.deepEqual(chaptersFrom(body).map(c=>c.title),['Opening','One chapter']);
  assert.equal(articleBlocks(body).filter(b=>b.type==='gallery').length,1);
  assert.equal(readingMinutes({...entry,body}),readingMinutes({...entry,body:'Opening prose.\n\n## One chapter'}));
  assert.throws(()=>validateEntry({...entry,body:directive('gallery',Array.from({length:100},()=>photo))+'\n'+directive('film',film)}),/one hundred/);
  assert.throws(()=>validateEntry({...entry,body:directive('hero-film',film)+'\n'+directive('hero-film',film)}),/one moving header/);
  assert.throws(()=>validateEntry({...entry,photoIds:Array.from({length:13},(_,i)=>'photo-'+i.toString(16).padStart(32,'0')),photoPlacements:Array(13).fill(0)}),/twelve/);
  const rules=readFileSync(new URL('../../firestore.rules',import.meta.url),'utf8');
  assert.ok(rules.includes('60000'),'The existing body length contract remains available.');assert.ok(/ids\.size\(\) <= 12/.test(rules),'The existing twelve-photo contract remains available.');
});

test('a large supplied travel set keeps its images and films within the unchanged body and one-header bounds',()=>{
  const body=directive('hero-film',film)+'\n\nOpening words.\n\n'+directive('gallery',Array.from({length:77},()=>photo))+'\n'+Array.from({length:6},()=>directive('film',film)).join('\n');
  assert.doesNotThrow(()=>validateEntry({...entry,body}));
  const html=render({...entry,body});
  assert.equal((html.match(/<video\b/g)||[]).length,7);
  assert.equal((html.match(/class="story-gallery cms-gallery"/g)||[]).length,1);
  assert.equal((html.match(/loading="lazy"/g)||[]).length,77);
  assert.throws(()=>validateEntry({...entry,body:body+'\n'+directive('hero-film',film)}),/one moving header/);
  assert.throws(()=>validateEntry({...entry,body:directive('gallery',Array.from({length:101},()=>photo))}),/one hundred/);
});

test('media blocks reject malformed JSON, untrusted URLs, unexpected keys and invalid dimensions',()=>{
  for(const src of ['https://evil.example/assets/a.webp','http://dainyelonthemove.com/assets/a.webp','https://dainyelonthemove.com.evil.example/assets/a.webp','https://dainyelonthemove.com/assets/../a.webp','https://dainyelonthemove.com/assets/a.webp?x=1','https://dainyelonthemove.com/assets/a.webp#x','https://dainyelonthemove.com/assets/a.svg','https://user@dainyelonthemove.com/assets/a.webp','https://dainyelonthemove.com:443/assets/a.webp','https://dainyelonthemove.com/assets/a%2Ewebp','/assets/a.webp'])assert.throws(()=>validateEntry({...entry,body:directive('gallery',[{...photo,src}])}),undefined,src);
  for(const edit of [{alt:''},{alt:'a'.repeat(401)},{width:0},{height:1.5},{width:20001},{onerror:'alert(1)'},{width:'1600'}])assert.throws(()=>validateEntry({...entry,body:directive('gallery',[{...photo,...edit}])}));
  for(const body of [':::gallery\n[\n:::',':::gallery\n'+JSON.stringify([photo]),':::gallery unexpected\n'+JSON.stringify([photo])+'\n:::',directive('gallery',[]),directive('film',{...film,poster:'https://evil.example/a.webp'})])assert.throws(()=>validateEntry({...entry,body}));
  assert.throws(()=>validateEntry({...entry,body:directive('gallery',[{...photo,src:'https://evil.example/a.webp'}])},{complete:false}));
  assert.equal(storyMedia(articleBlocks(directive('hero-film',{...film,staticPoster:base+'still.jpg'}))[0]).staticPoster,base+'still.jpg');
});

test('shared static/live renderer preserves facts and prose around native galleries and films',()=>{
  const body=directive('hero-film',{...film,staticPoster:base+'center.webp'})+'\n\nOpening words.\n\n## The real chapter\n\nBefore photographs.\n\n'+directive('gallery',[photo,photo])+'\n\nAfter photographs.\n\n:::fact A verified detail\nA fact keeps its own text.\n\n## This stays inside the fact\nSource: https://example.com/fact\n:::\n\n'+directive('film',film)+'\n\n'+directive('gallery',[photo])+'\n\nThe ending.';
  const html=render({...entry,body});
  assert.equal((html.match(/cms-gallery/g)||[]).length,2);
  assert.match(html,/entry-[a-f0-9]+-gallery-1-inline-1/);assert.match(html,/entry-[a-f0-9]+-gallery-1-inline-2/);
  assert.match(html,/Before photographs/);assert.match(html,/After photographs/);assert.match(html,/The ending/);assert.match(html,/island-fact/);
  assert.equal(chaptersFrom(body).length,2);
  assert.doesNotMatch(html,/:::hero-film|:::gallery|&quot;poster&quot;|<script>alert/);
  assert.match(html,/An owner photograph &lt;script&gt;/);
  const videos=html.match(/<video\b[^>]*>/g);assert.equal(videos.length,2);
  assert.ok(videos.every(v=>v.includes('preload="none"')&&v.includes('playsinline=""')&&!/\ssrc=|\sautoplay=/.test(v)));
  assert.match(videos[0],/data-cms-media="hero"/);assert.match(videos[0],/muted=""/);assert.match(videos[0],/loop=""/);assert.doesNotMatch(videos[0],/controls=/);
  assert.match(videos[1],/data-cms-media="film"/);assert.match(videos[1],/controls=""/);assert.doesNotMatch(videos[1],/muted=|loop=/);
  assert.match(videos[1],/data-src="\/assets\/cartagena\/real-owner-film.mp4"/);
  assert.match(html,/src="\/assets\/cartagena\/center.webp"/);assert.match(html,/Play film/);assert.match(html,/Open the film/);
  assert.doesNotMatch(render({...entry,body:directive('gallery',[{...photo,src:'https://evil.example/a.webp'}])}),/evil.example/);
});

test('scoped playback defers header downloads, honours visibility/reduced motion and requires a film gesture',()=>{
  const saved={document:globalThis.document,window:globalThis.window,matchMedia:globalThis.matchMedia,IntersectionObserver:globalThis.IntersectionObserver,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
  class Target extends EventTarget{constructor(){super();this.hidden=false;this.textContent='';}}
  class Video extends Target{
    constructor(hero){super();this.dataset={cmsMedia:hero?'hero':'film',src:'/assets/cartagena/real-owner-film.mp4'};this.src='';this.loads=0;this.plays=0;this.pauses=0;this.paused=true;const names=new Set();this.classList={add:n=>names.add(n),remove:n=>names.delete(n),contains:n=>names.has(n)};this.button=hero?null:new Target();this.parentElement={querySelector:s=>s==='img'?{complete:true}:this.button};}
    load(){this.loads++;}play(){this.plays++;this.paused=false;this.dispatchEvent(new Event('playing'));return Promise.resolve();}pause(){this.pauses++;this.paused=true;this.dispatchEvent(new Event('pause'));}removeAttribute(key){if(key==='src')this.src='';}
  }
  const doc=new Target(),reduce=new Target();reduce.matches=true;let observer;const frames=new Map();let nextFrame=0;
  try{
    globalThis.document=doc;globalThis.window={IntersectionObserver:true};globalThis.matchMedia=()=>reduce;
    globalThis.IntersectionObserver=class{constructor(callback){this.callback=callback;this.disconnected=false;observer=this;}observe(){}disconnect(){this.disconnected=true;}};
    globalThis.requestAnimationFrame=fn=>{frames.set(++nextFrame,fn);return nextFrame;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
    const flush=()=>{for(const [id,fn] of frames){frames.delete(id);fn();}},hero=new Video(true),filmVideo=new Video(false),root={querySelectorAll:()=>[hero,filmVideo]},stop=initPublishingMedia(root);
    const view=(video,inView)=>observer.callback([{target:video,isIntersecting:inView,intersectionRatio:inView?1:0}]);
    view(hero,true);flush();assert.equal(hero.src,'');assert.equal(hero.plays,0);
    reduce.matches=false;reduce.dispatchEvent(new Event('change'));flush();assert.equal(hero.src,'/assets/cartagena/real-owner-film.mp4');assert.equal(hero.plays,1);assert.equal(hero.muted,true);assert.equal(hero.loop,true);
    view(filmVideo,true);flush();assert.equal(filmVideo.src,'');assert.equal(filmVideo.plays,0);
    filmVideo.button.dispatchEvent(new Event('click'));assert.equal(filmVideo.plays,1);assert.equal(filmVideo.controls,true);assert.equal(filmVideo.button.hidden,true);assert.notEqual(filmVideo.muted,true);
    view(hero,false);assert.equal(hero.paused,true);assert.equal(hero.classList.contains('is-playing'),false);
    view(hero,true);flush();reduce.matches=true;reduce.dispatchEvent(new Event('change'));assert.equal(hero.paused,true);
    doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(filmVideo.paused,true);
    const before=filmVideo.plays;doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));flush();assert.equal(filmVideo.plays,before);
    stop();assert.equal(observer.disconnected,true);assert.equal(hero.src,'');assert.equal(hero.paused,true);assert.equal(filmVideo.paused,true);
    filmVideo.button.dispatchEvent(new Event('click'));assert.equal(filmVideo.plays,before);
  }finally{Object.assign(globalThis,saved);}
});
