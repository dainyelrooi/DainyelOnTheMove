import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {preparedGuide} from '../../assets/prepared-guide-model.js';

const collection=JSON.parse(await readFile(new URL('../content/travel-guides.json',import.meta.url),'utf8'));
const fixture=()=>({reviewed:'2026-01-01',guide:{...structuredClone(collection.guides[0]),photo:'blog-cover',stories:[]}});
test('a complete reviewed guide can use its linked blog cover and automatic story link',()=>{
 const value=fixture();assert.deepEqual(JSON.parse(preparedGuide(value)),value);
});
test('private import rejects country or text metadata that would break Atlas loading',()=>{
 for(const [key,value] of [['country','QQ'],['place','x'.repeat(121)],['title','x'.repeat(201)],['slug','-invalid-route']]){
  const input=fixture();input.guide[key]=value;assert.throws(()=>preparedGuide(input));
 }
});
test('unreviewed future copy and unsafe source links cannot be prepared',()=>{
 const future=fixture();future.reviewed='2099-01-01';assert.throws(()=>preparedGuide(future));
 for(const href of ['javascript:alert(1)','https://user:secret@example.org/','//example.org/']){
  const input=fixture();input.guide.sources=[[href,'Synthetic test source']];assert.throws(()=>preparedGuide(input));
 }
});
