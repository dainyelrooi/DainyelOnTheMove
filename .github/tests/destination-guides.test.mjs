import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {countries} from '../../assets/countries.js';
import {guidesForCountry,renderCountryGuides} from '../../assets/destination-guides.js';
import {guides} from '../../assets/destination-guide-index.js';

test('Atlas suggestions use explicit countries and stable guide routes, without mistaking substrings for visits',()=>{
  assert.equal(guidesForCountry({name:'Peru'}).length,5);
  assert.equal(guidesForCountry({name:'Thailand'}).length,4);
  assert.deepEqual(guidesForCountry({name:'Colombia'}).map(g=>g.slug),['things-to-do-in-cartagena']);
  assert.equal(guidesForCountry({id:'bali',name:'Bali'}).length,1);
  assert.equal(guidesForCountry({name:'Indonesia'}).length,1);
  for(const place of [null,{}, {name:'Scotland'},{name:'A place in a future plan'}])assert.deepEqual(guidesForCountry(place),[]);
  assert.equal(new Set(guides.map(g=>g.slug)).size,guides.length);
});

test('guide return links select an existing Atlas destination, including the Bali archive name',async()=>{
  const data=await readFile(new URL('../../assets/travel-data.js',import.meta.url),'utf8');
  const visits=JSON.parse(data.slice(data.indexOf('=')+1).trim().replace(/;$/,'')).visitedDestinations;
  for(const guide of guides){
    const page=await readFile(new URL('../../'+guide.slug+'.html',import.meta.url),'utf8');
    const target=page.match(/href="\/atlas\?place=([a-z-]+)#map"/)[1];
    const country=countries.find(c=>c.code===guide.country);
    const place=visits.find(p=>p.id===target);
    if(place)assert.ok(guidesForCountry(place).some(g=>g.slug===guide.slug));
    else assert.equal(target,'country-'+country.code.toLowerCase());
  }
});

test('selecting another Atlas country replaces links and an uncovered destination hides the empty guide section',()=>{
  class Node{constructor(){this.children=[];this.hidden=false;}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}}
  globalThis.document={createElement:()=>new Node()};
  try{
    const node=new Node();renderCountryGuides(node,{name:'Peru'});
    assert.equal(node.hidden,false);assert.equal(node.children[1].children.length,5);
    assert.ok(node.children[1].children.every(item=>item.children[0].href.startsWith('/')));
    renderCountryGuides(node,{name:'Colombia'});assert.equal(node.children[1].children.length,1);
    assert.equal(node.children[1].children[0].children[0].href,'/things-to-do-in-cartagena');
    renderCountryGuides(node,{name:'Scotland'});assert.equal(node.hidden,true);assert.equal(node.children.length,0);
  }finally{delete globalThis.document;}
});
