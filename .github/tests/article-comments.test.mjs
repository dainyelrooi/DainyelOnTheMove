import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {renderEntries} from '../tools/render-public-entries.mjs';
const source=await readFile(new URL('../../assets/article-comments.js',import.meta.url),'utf8');
const run=source.replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');
const row={id:'cf-'+'a'.repeat(32),displayName:'A reader',message:'A thoughtful comment about the story.',answer:'Thank you for reading!',createdAt:new Date(Date.now()-60000).toISOString()};
class Node{
 constructor(tag){this.tag=tag;this.children=[];this.text='';this.className='';}
 set textContent(text){this.text=text;this.children=[];}
 set innerHTML(_){throw Error('Untrusted HTML must not be inserted');}
 append(...nodes){this.children.push(...nodes);}
}
function api(){
 const context={space:'unsupported',location:{search:'',pathname:'/thailand'},window:{},document:{createElement:tag=>new Node(tag)},Map,Set,Date,Intl,URLSearchParams};context.window.parent=context.window;
 vm.runInNewContext(run+'\nglobalThis.api={validCommentPage,commentCard};',context);return context.api;
}
test('visitor pages validate the exact article, bounded comments, dates and cursors',()=>{
 const f=api(),good={article:'thailand',items:[row],nextCursor:null};assert.equal(f.validCommentPage(good,'thailand'),true);
 for(const value of [{...good,article:'bali'},{...good,items:[{...row,id:'bad'}]},{...good,items:[{...row,message:'x'.repeat(1001)}]},{...good,items:[{...row,displayName:'x'}]},{...good,items:[{...row,answer:'x'.repeat(3001)}]},{...good,items:[{...row,createdAt:'invalid'}]},{...good,items:[{...row,createdAt:new Date(Date.now()+120000).toISOString()}]},{...good,items:Array(4).fill(row)},{...good,nextCursor:'https://evil.invalid'}])assert.equal(f.validCommentPage(value,'thailand'),false);
});
test('reader names, comments and owner answers are plain text, without executable markup',()=>{
 const card=api().commentCard({...row,displayName:'<img onerror=alert(1)>',message:'<script>alert(1)</script>',answer:'<a href="javascript:alert(1)">unsafe</a>'});
 assert.equal(card.children[0].text,'<img onerror=alert(1)>');assert.equal(card.children[2].text,'<script>alert(1)</script>');assert.equal(card.children[3].children[1].text,'<a href="javascript:alert(1)">unsafe</a>');
 assert.equal(api().commentCard({...row,answer:''}).children.length,3);
});
test('server rendering attaches only Stories and Field Notes, preserves identity, and puts comments before discovery links',()=>{
 const id='entry-'+'b'.repeat(32),stamp='2026-12-01T12:00:00Z',entry={id,version:1,kind:'blog',title:'An isolated story',excerpt:'A fixture only.',body:'Opening words.',place:'',sources:'',videoUrl:'',photoIds:[],photoPlacements:[],heroPhotoId:'',heroLayout:'split',heroPosition:'center',storyLabel:'',tripPeriod:'',publishedAt:stamp,updatedAt:stamp,photos:[]};
 for(const kind of ['blog','field-note','fact','tip']){
  const value={...entry,kind},original=JSON.stringify(value),html=renderEntries({space:'staging',generatedAt:stamp,entries:[value],summaries:[value]},'<html><head></head><body><main></main></body></html>').pages[id];
  if(['blog','field-note'].includes(kind)){assert.ok(html.includes('data-article-comments="'+id+'"'));assert.ok(html.indexOf('data-article-comments')<html.indexOf('class="journal-next"'));}else assert.doesNotMatch(html,/data-article-comments/);
  assert.equal(JSON.stringify(value),original);
 }
});
test('unsupported hosts and private previews do not initialise the comment feature',()=>{
 for(const [space,search,frame] of [['unsupported','',false],['staging','?website-preview=1',false],['production','?website-preview=1',false],['staging','?preview=1',false],['staging','',true],['production','',true]]){
  const window={},context={space,location:{search},window,Map};window.parent=frame?{}:window;
  vm.runInNewContext(run,context); // No DOM or service handle: accidental initialisation throws.
 }
});

test('the approved live release initialises comments on production and staging without enabling topic-preference rollout',async()=>{
 for(const space of ['production','staging']){
  const calls=[],window={},context={space,location:{search:''},window,Map,document:{querySelectorAll:()=>[]}};window.parent=window;window.addEventListener=name=>calls.push(name);vm.runInNewContext(run,context);assert.deepEqual(calls,['site:article-rendered']);
 }
 const environment=await readFile(new URL('../../assets/site-environment.js',import.meta.url),'utf8');assert.match(environment,/postcardTopicPreferencesEnabled = space === 'staging'/);
});
