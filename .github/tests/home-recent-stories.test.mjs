import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {recentHomeStories} from '../../assets/home-recent-stories.js';
import {catalogFresh} from '../../assets/published-catalog.js';
import {renderEntries} from '../tools/render-public-entries.mjs';

const now=Date.parse('2026-12-24T12:00:00Z'),stamp=new Date(now-60000).toISOString();
const blog=(letter,age=0,extra={})=>({id:'entry-'+letter.repeat(32),kind:'blog',title:'Story '+letter,excerpt:'A published journey.',place:'Colombia',publishedAt:new Date(now-60000-age).toISOString(),...extra});
const a=blog('a'),b=blog('b',1000),c=blog('c',2000),d=blog('d',3000);
const catalog=entries=>({generatedAt:stamp,entries});

test('exactly three distinct newest published blogs exclude notes, facts, tips, future and invalid records',()=>{
  const rows=[d,c,b,a,a,blog('e',-120000),blog('f',-30000,{kind:'fact'}),blog('1',-30000,{kind:'field-note'}),blog('2',-30000,{kind:'tip'}),{...a,id:'private-draft'}];
  assert.deepEqual(recentHomeStories(rows,now).map(e=>e.id),[a.id,b.id,c.id]);
  assert.deepEqual(recentHomeStories([{...a,kind:'fact'}],now),[]);
  assert.deepEqual(recentHomeStories([c,a],now).map(e=>e.id),[a.id,c.id]);
  assert.deepEqual(recentHomeStories([b,{...a,publishedAt:b.publishedAt}],now).map(e=>e.id),[a.id,b.id]);
});

test('initial HTML uses the same current cards, safe photographs and escaped text, with no future pre-release',()=>{
  const coverPhoto={src:'/assets/public-content/'+'a'.repeat(64)+'.webp',alt:'Own photo <script>'};
  const safe={...a,title:'Story <script>not executable</script>',coverPhoto};
  const result=renderEntries({space:'production',generatedAt:stamp,entries:[],summaries:[d,c,b,safe,blog('e',-120000)]},'<html><head></head><body><main></main></body></html>');
  assert.deepEqual([...result.homeStories.matchAll(/data-home-story-id="([^"]+)"/g)].map(m=>m[1]),[a.id,b.id,c.id]);
  assert.match(result.homeStories,/Story &lt;script&gt;/);assert.doesNotMatch(result.homeStories,/<script>/);
  assert.ok(result.homeStories.includes(coverPhoto.src));assert.match(result.homeStories,/loading="lazy"/);
  assert.doesNotMatch(result.homeStories,new RegExp(d.id+'|'+blog('e').id));
  const empty=renderEntries({space:'production',generatedAt:stamp,entries:[],summaries:[]},'<main></main>');
  assert.match(empty.homeStories,/story archive/);assert.doesNotMatch(empty.homeStories,/data-home-story-id/);
});

const source=await readFile(new URL('../../assets/home-recent-stories.js',import.meta.url),'utf8');
const flush=async()=>{for(let n=0;n<8;n++)await Promise.resolve();await new Promise(done=>setImmediate(done));};
const deferred=()=>{let resolve;const promise=new Promise(done=>resolve=done);return{promise,resolve};};
async function home({copy=catalog([a,b,c]),serverAt=stamp,hidden=false}={}){
  let clock=now,serial=0,reads=0;const events={},windowEvents={},timers=new Map();
  const node=tag=>({tag,dataset:{},attrs:{},children:[],textContent:'',setAttribute(k,v){this.attrs[k]=v;},append(...n){this.children.push(...n);},replaceChildren(...n){this.children=n;}});
  const root=node('div');if(serverAt)root.dataset.recentGeneratedAt=serverAt;root.children=[{server:true}];
  const doc={hidden,querySelector:()=>root,createElement:node,addEventListener:(name,fn)=>events[name]=fn};
  class ClockDate extends Date{static now(){return clock;}}
  const context={document:doc,window:{addEventListener:(name,fn)=>windowEvents[name]=fn},Date:ClockDate,Set,
    catalogFresh:value=>catalogFresh(value,clock),catalogEntry:value=>value&&/^entry-[a-f0-9]{32}$/.test(value.id)?value:null,
    readPublishedCatalog:options=>{assert.equal(options.refresh,true);reads++;return typeof copy==='function'?copy():copy;},
    setTimeout:(fn,ms)=>{timers.set(++serial,{fn,ms});return serial;},clearTimeout:id=>timers.delete(id)};
  vm.createContext(context);vm.runInContext(source.replace(/^import .*;\r?\n/gm,'').replace(/export /g,''),context);await flush();
  return{root,doc,events,windowEvents,timers,reads:()=>reads,advance:ms=>clock+=ms,ids:()=>root.children.map(n=>n.attrs?.['data-home-story-id']).filter(Boolean)};
}

test('browser renders the three cards from the public catalogue without the protected SDK',async()=>{
  const f=await home();assert.deepEqual(f.ids(),[a.id,b.id,c.id]);assert.equal(f.reads(),1);
  f.events.visibilitychange();await flush();assert.deepEqual(f.ids(),[a.id,b.id,c.id]);assert.equal(f.reads(),2);
});

test('fresh initial cards survive an outage and older catalogue, but clear at expiry or a current withdrawal',async()=>{
  const offline=await home({copy:Promise.reject(Error('offline'))});assert.equal(offline.root.children[0].server,true);
  offline.advance(86400000);offline.doc.hidden=true;offline.events.visibilitychange();assert.equal(offline.root.children[0].attrs.role,'status');
  const older=await home({copy:{generatedAt:new Date(now-120000).toISOString(),entries:[d]}});assert.equal(older.root.children[0].server,true);
  const withdrawn=await home({copy:catalog([])});assert.deepEqual(withdrawn.ids(),[]);assert.match(withdrawn.root.children[0].textContent,/story archive/);
});

test('late results cannot overwrite a newer refresh or return after pagehide; browser back requests current cards',async()=>{
  const first=deferred(),second=deferred();let calls=0;
  const f=await home({copy:()=>++calls===1?first.promise:second.promise});f.events.visibilitychange();
  second.resolve(catalog([b,c,d]));await flush();first.resolve(catalog([a,b,c]));await flush();assert.deepEqual(f.ids(),[b.id,c.id,d.id]);
  const waiting=deferred();let round=0;const away=await home({copy:()=>++round===1?waiting.promise:catalog([b,c,d])});
  away.windowEvents.pagehide();waiting.resolve(catalog([a,b,c]));await flush();assert.equal(away.root.children[0].server,true);
  away.windowEvents.pageshow({persisted:true});await flush();assert.deepEqual(away.ids(),[b.id,c.id,d.id]);
});

test('a requested refresh bypasses the in-memory catalogue while concurrent public reads still share one request',async()=>{
  const reader=await readFile(new URL('../../assets/published-catalog.js',import.meta.url),'utf8');
  let requests=0,reply=catalog([a,b,c]);
  const context={Date:class extends Date{static now(){return now;}},AbortController,TextEncoder,JSON,Number,Set,setTimeout,clearTimeout,
    fetch:async()=>{requests++;const value=await reply;return{ok:true,headers:{get:()=>null},text:async()=>JSON.stringify({version:1,space:'production',...value})};}};
  vm.createContext(context);vm.runInContext(reader.replace(/^import .*;\r?\n/gm,"const space='production';\n").replace(/export /g,''),context);
  await context.readPublishedCatalog();await context.readPublishedCatalog();assert.equal(requests,1);
  const pending=deferred();reply=pending.promise;
  const first=context.readPublishedCatalog({refresh:true}),second=context.readPublishedCatalog({refresh:true});
  assert.equal(requests,2);pending.resolve(catalog([b,c,d]));
  for(const value of await Promise.all([first,second]))assert.deepEqual(Array.from(value.entries,e=>e.id),[b.id,c.id,d.id]);
  assert.equal(requests,2);
});
