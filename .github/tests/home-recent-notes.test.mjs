import test from 'node:test';
import assert from 'node:assert/strict';
import {recentHomeNotes} from '../../assets/home-recent-notes.js';
import {renderEntries} from '../tools/render-public-entries.mjs';

const now=Date.parse('2026-12-24T12:00:00Z');
const note=(letter,age=0,extra={})=>({id:'entry-'+letter.repeat(32),kind:'field-note',title:'Note '+letter,excerpt:'A public moment from the road.',place:'Peru',publishedAt:new Date(now-1000-age).toISOString(),...extra});
const a=note('a'),b=note('b',1000),c=note('c',2000),d=note('d',3000);
const render=entries=>renderEntries({space:'production',generatedAt:new Date(now).toISOString(),entries:[],summaries:entries},'<html><head></head><body><main></main></body></html>');

test('home selects only the three newest distinct published Field Notes',()=>{
  const values=[d,b,c,a,a,note('e',-60000),note('f',-100,{kind:'blog'}),note('1',-100,{kind:'fact'}),note('2',-100,{kind:'tip'}),{...a,id:'draft-private'}];
  assert.deepEqual(recentHomeNotes(values,now).map(row=>row.id),[a.id,b.id,c.id]);
  assert.deepEqual(recentHomeNotes([b,{...a,publishedAt:b.publishedAt}],now).map(row=>row.id),[a.id,b.id]);
});

test('initial public HTML matches the selection, escapes copy and retains its photograph',()=>{
  const coverPhoto={src:'/assets/public-content/'+'a'.repeat(64)+'.webp',alt:'Own photograph <script>'};
  const result=render([d,b,c,{...a,title:'A note <script>not executable</script>',coverPhoto},note('e',-60000)]);
  assert.deepEqual([...result.homeNotes.matchAll(/data-home-note-id="([^"]+)"/g)].map(m=>m[1]),[a.id,b.id,c.id]);
  assert.match(result.homeNotes,/&lt;script&gt;/);assert.doesNotMatch(result.homeNotes,/<script>/);
  assert.ok(result.homeNotes.includes(coverPhoto.src));assert.match(result.homeNotes,/<time\b[^>]*\bdatetime=/);
  assert.doesNotMatch(result.homeNotes,new RegExp(d.id+'|'+note('e').id));
});

test('a later public export adds a new note once; withdrawal removes it without restoring the old fixed cards',()=>{
  const newer=note('e',-500);
  const before=render([d,c,b,a]),after=render([newer,newer,d,c,b,a]);
  assert.ok(!before.homeNotes.includes(newer.id));assert.equal(after.homeNotes.split('data-home-note-id="'+newer.id+'"').length-1,1);
  assert.deepEqual([...after.homeNotes.matchAll(/data-home-note-id="([^"]+)"/g)].map(m=>m[1]),[newer.id,a.id,b.id]);
  const empty=render([note('f',0,{kind:'fact'})]);assert.doesNotMatch(empty.homeNotes,/data-home-note-id/);assert.match(empty.homeNotes,/latest Field Notes/);
});

