import test from 'node:test';
import assert from 'node:assert/strict';
import {renderEntries} from '../tools/render-public-entries.mjs';
const stamp='2026-12-01T10:00:00Z',id='entry-'+'a'.repeat(32);
const entry={id,version:1,kind:'blog',title:'A real story',excerpt:'An introduction to the journey.',body:'Opening words.',place:'',sources:'',videoUrl:'',photoIds:[],photoPlacements:[],heroPhotoId:'',heroLayout:'wide',heroPosition:'center',storyLabel:'',tripPeriod:'',publishedAt:stamp,updatedAt:stamp,photos:[]};
const render=body=>renderEntries({space:'staging',generatedAt:stamp,entries:[{...entry,body}],summaries:[]},'<html><head></head><body><main></main></body></html>').pages[id];
test('inline explanations remain text and link each native trigger to its own dismissible note',()=>{
 const html=render('Before [[first term|A short meaning.]] and [[second term|Another meaning.]] after.');
 const targets=[...html.matchAll(/popovertarget="(term-[a-f0-9]{32})"/g)].map(m=>m[1]);
 assert.equal(targets.length,4);assert.equal(new Set(targets).size,2);
 for(const target of new Set(targets)){assert.match(html,new RegExp('id="'+target+'"'));assert.match(html,new RegExp('aria-details="'+target+'"'));}
 assert.equal((html.match(/popover="auto"/g)||[]).length,2);assert.match(html,/popovertargetaction="hide"/);assert.match(html,/Before /);assert.match(html,/ after\./);
});
test('definitions escape markup, keep links inert and leave malformed/oversized syntax as text',()=>{
 const html=render('[[word|<img src=x onerror=alert(1)> https://example.com/]] **bold** [safe link](https://example.com/)');
 assert.doesNotMatch(html,/<img src=x|onerror="|href="https:\/\/example.com\/"[^>]*>https:/);assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);assert.match(html,/<strong>bold<\/strong>/);assert.match(html,/>safe link<\/a>/);
 assert.doesNotMatch(render('[[no separator]] '+ '[['+'x'.repeat(81)+'|meaning]]'),/cms-term-trigger/);
});
