import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {factPhotograph,requireFactPhotograph} from '../../assets/fact-photographs.js';
import {renderEntries} from '../tools/render-public-entries.mjs';
import {validateEntry} from '../../assets/publishing-model.js';
const ids=['entry-21bcd9f653a64eea93f9b570e4f537fa','entry-6ff46ae7443254ad95ded530fcb9dd61','entry-4bfbf654c95a48d9875e69e0aca6c3fc'];
const stamp=new Date(Date.now()-60000).toISOString();
const fact=id=>({id,version:1,kind:'fact',title:'A sourced discovery',excerpt:'A complete introduction to this travel fact.',body:'A factual discovery with a source.',place:'Iquitos, Peru',sources:'https://example.com/source',videoUrl:'',photoIds:[],photoPlacements:[],heroPhotoId:'',heroPosition:'center',heroLayout:'split',storyLabel:'',tripPeriod:'',photos:[],publishedAt:stamp,updatedAt:stamp});
test('all three legacy facts get a local owner photo on card, full page and social preview without changing content',async()=>{
 for(const id of ids){
  const row=fact(id),before=JSON.stringify(row),photo=factPhotograph(row);
  assert.match(photo.src,/^\/assets\/fact-photos\/[a-z-]+\.webp$/);
  const bytes=await readFile(new URL('../..'+photo.src,import.meta.url));assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.ok(photo.alt.length>10);assert.ok(photo.width>0&&photo.height>0);
  const result=renderEntries({space:'staging',generatedAt:stamp,entries:[row],summaries:[row]},'<html><head></head><body><main></main></body></html>');
  assert.ok(result.facts.includes(photo.src));assert.ok(result.pages[id].includes('class="masthead-photo"'));
  assert.ok(result.pages[id].includes('https://dainyelonthemove.com'+photo.src));assert.ok(result.pages[id].includes('/entry/'+id));
  assert.equal(result.cards,'');assert.equal(JSON.stringify(row),before);
 }
});
test('an uploaded fact photo takes priority; unknown facts and other content never get arbitrary pictures',()=>{
 const row=fact(ids[0]);
 assert.equal(factPhotograph({...row,photoIds:['photo-'+'a'.repeat(32)]}),null);
 assert.equal(factPhotograph({...row,coverPhoto:{src:'/chosen.webp',alt:'Chosen image'}}),null);
 assert.equal(factPhotograph({...row,kind:'blog'}),null);
 assert.equal(factPhotograph(fact('entry-'+'b'.repeat(32))),null);
});
test('new facts need a photo for publication, while draft validation and other kinds retain their existing behavior',()=>{
 const row=fact('entry-'+'b'.repeat(32));
 assert.doesNotThrow(()=>validateEntry(row,{complete:false}));
 assert.throws(()=>requireFactPhotograph(row),/Add a photograph/);
 assert.doesNotThrow(()=>requireFactPhotograph({...row,photoIds:['photo-'+'a'.repeat(32)]}));
 assert.doesNotThrow(()=>requireFactPhotograph(fact(ids[0])));
 for(const kind of ['blog','field-note','tip'])assert.doesNotThrow(()=>requireFactPhotograph({...row,kind}));
});
test('a fact uses its first uploaded image even if no separate banner is selected',()=>{
 const row=fact('entry-'+'b'.repeat(32)),photo={id:'photo-'+'c'.repeat(32),src:'/assets/public-content/'+'d'.repeat(64)+'.webp',alt:'The chosen scene',width:640,height:420};
 row.photoIds=[photo.id];row.photoPlacements=[-1];row.photos=[photo];
 const result=renderEntries({space:'staging',generatedAt:stamp,entries:[row],summaries:[row]},'<html><head></head><body><main></main></body></html>');
 assert.match(result.pages[row.id],/class="masthead-photo"/);assert.ok(result.pages[row.id].includes(photo.src));
});
