import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {sharedPlacePoint, projectPlacePoint} from '../../assets/shared-place-point.js';
import {sharedPlaceLabel} from '../../assets/journey-core.js';
import {countryFor} from '../../assets/visited-model.js';

const root = new URL('../../', import.meta.url);
const countries = JSON.parse(await readFile(new URL('data/atlas-country-points.json', root), 'utf8'));
const cities = JSON.parse(await readFile(new URL('data/atlas-city-points.json', root), 'utf8'));
const lookup = async kind => kind === 'country' ? countries : cities;

test('the owner-confirmed Miraflores district has the same approximate anchor in both maps', async () => {
  const point = await sharedPlacePoint({country:'Peru', city:'Miraflores'}, lookup);
  assert.equal(point.precision, 'city');
  assert.deepEqual(point.anchor, [-77.0, -12.1]);
  const [x, y] = projectPlacePoint(point.anchor);
  assert.ok(x > 280 && x < 290 && y > 280 && y < 290);
});

test('country-only and unrecognised city labels get an explicitly broader country anchor', async () => {
  const kinds = [];
  const country = await sharedPlacePoint({country:'Peru'}, async kind => { kinds.push(kind); return countries; });
  assert.deepEqual(kinds, ['country']);
  assert.equal(country.precision, 'country');
  assert.deepEqual(country.anchor, countries.PE);
  const unknown = await sharedPlacePoint({country:'Peru', city:'An unmapped fixture'}, lookup);
  assert.equal(unknown.precision, 'country');
  assert.deepEqual(unknown.anchor, countries.PE);
});

test('withdrawn, invalid and unknown places cannot cause reference requests or invented markers', async () => {
  const never = () => { throw Error('Should not request a place'); };
  for (const input of [null, {}, {city:'Miraflores'}, {country:'Peru', city:12}, {country:'An unknown fixture'}]) {
    assert.equal(await sharedPlacePoint(input, never), null);
  }
  const unavailable = await sharedPlacePoint({country:'Peru', city:'Lima'}, async () => null);
  assert.equal(unavailable.anchor, null); assert.equal(unavailable.precision, null);
});

test('invalid city coordinates cannot displace the valid country reference', async () => {
  for (const invalid of [[181,0], [0,91], [NaN,0], ['-77',-12], [0], null]) {
    const point = await sharedPlacePoint({country:'Peru', city:'Lima'}, async kind => kind === 'city' ? {PE:{lima:invalid}} : countries);
    assert.equal(point.precision, 'country'); assert.deepEqual(point.anchor, countries.PE);
  }
});

const homeSource = await readFile(new URL('assets/home-checkin-map.js', root), 'utf8');
const atlasSource = await readFile(new URL('assets/atlas-checkin.js', root), 'utf8');
const settle=async()=>{for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve));};
class Node {
  constructor(){this.textContent='';this.attrs=new Map();this.classes=new Set();this.children=[];this.hidden=false;this.events=new Map();this.classList={add:key=>this.classes.add(key),remove:key=>this.classes.delete(key)};}
  setAttribute(key,value){this.attrs.set(key,value);}
  removeAttribute(key){this.attrs.delete(key);}
  addEventListener(type,callback){this.events.set(type,callback);}
  append(...children){this.children.push(...children);for(const child of children){child.parent=this;child.isConnected=true;}}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(child=>child!==this);this.isConnected=false;}
}
function environment(shared){
  const events=new Map(),window={siteSharedCheckin:shared};
  const document={readyState:'interactive',querySelector:()=>null,addEventListener:(type,callback)=>events.set(type,callback)};
  return{window,document,dispatch(value){window.siteSharedCheckin={known:true,value};events.get('site:check-in')({detail:value});},async history(){window.publicTripReady=Promise.resolve({currentLocation:{country:'Peru'}});events.get('DOMContentLoaded')?.();await settle();}};
}
function bootHome({shared,reference=lookup} = {}) {
  const pin=new Node(),name=new Node(),note=new Node(),map=new Node(),link={},env=environment(shared);
  const selectors={'[data-home-checkin-pin]':pin,'a':link,'[data-home-checkin-name]':name,'[data-home-checkin-note]':note,'svg':map};
  const container={dataset:{},querySelector:selector=>selectors[selector]};
  const code=homeSource.replace(/^import .*;\r?\n/gm,'').replace('export function','function').replace('new URL(import.meta.url).search',"''");
  const context={document:env.document,window:env.window,sharedPlaceLabel,pointLookup:()=>reference,sharedPlacePoint,projectPlacePoint,encodeURIComponent,URL};
  runInNewContext(code+'\nglobalThis.start=initHomeCheckinMap;',context);
  context.start(container);
  return{pin,name,note,map,link,...env};
}
function bootAtlas({shared,reference=lookup} = {}) {
  const env=environment(shared),card=new Node(),layer=new Node(),label=new Node(),note=new Node(),button=new Node(),map=new Node(),zooms=[];
  card.hidden=true;button.hidden=true;card.querySelector=selector=>({'[data-atlas-checkin-name]':label,'[data-atlas-checkin-note]':note,'button':button}[selector]);
  map.viewBox={baseVal:{x:0,y:0,width:1000,height:500}};map.clientWidth=1000;map.querySelectorAll=()=>[];map.focus=()=>{};
  env.document.querySelector=selector=>selector==='[data-atlas-checkin]'?card:null;env.document.getElementById=()=>layer;env.document.createElementNS=()=>new Node();
  const context={document:env.document,window:env.window,MutationObserver:class{observe(){}},sharedPlaceLabel,countryFor,pointLookup:()=>reference,sharedPlacePoint,projectPlacePoint};
  const code=atlasSource.replace(/^import .*;\r?\n/gm,'').replace('export function','function');
  runInNewContext(code+'\nglobalThis.start=initAtlasCheckin;',context);
  context.start(map,(...args)=>zooms.push(args),'');
  return{card,layer,label,note,button,zooms,...env};
}

test('a slow check-in leaves the home map neutral until the confirmed city arrives, never showing historical Peru',async()=>{
  const f=bootHome();await f.history();assert.equal(f.name.textContent,'Explore the shared journey');assert.equal(f.pin.attrs.has('hidden'),true);assert.equal(f.link.href,'/atlas#map');assert.doesNotMatch(f.note.textContent,/No current/);
  f.dispatch({city:'Cartagena',country:'Colombia'});await settle();assert.equal(f.name.textContent,'Cartagena, Colombia');assert.equal(f.pin.attrs.has('hidden'),false);assert.equal(f.note.textContent,'Approximate city area');assert.match(f.link.href,/country-co/);
  await f.history();assert.equal(f.name.textContent,'Cartagena, Colombia');
});

test('the home map consumes an already-confirmed check-in and respects a later withdrawal',async()=>{
  const f=bootHome({shared:{known:true,value:{country:'Colombia'}}});await settle();assert.equal(f.name.textContent,'Colombia');assert.equal(f.note.textContent,'Country overview');assert.equal(f.pin.attrs.has('hidden'),false);
  f.dispatch(null);await f.history();assert.equal(f.pin.attrs.has('hidden'),true);assert.equal(f.name.textContent,'Explore the shared journey');assert.match(f.note.textContent,/No current check-in/);
  const empty=bootHome({shared:{known:true,value:null}});await empty.history();assert.equal(empty.pin.attrs.has('hidden'),true);assert.match(empty.note.textContent,/No current check-in/);
});

test('a delayed home coordinate lookup cannot restore a withdrawn pin',async()=>{
  let release;const pending=new Promise(resolve=>{release=resolve;});const f=bootHome({reference:async kind=>{await pending;return lookup(kind);}});
  f.dispatch({city:'Miraflores',country:'Peru'});f.dispatch(null);release();await settle();assert.equal(f.pin.attrs.has('hidden'),true);assert.equal(f.name.textContent,'Explore the shared journey');assert.equal(f.link.href,'/atlas#map');
});

test('the Atlas waits for the same confirmed feed, then retains city zoom and removes withdrawn pins',async()=>{
  const f=bootAtlas();await f.history();assert.equal(f.card.hidden,true);assert.equal(f.layer.children.length,0);
  f.dispatch({city:'Cartagena',country:'Colombia'});await settle();assert.equal(f.card.hidden,false);assert.equal(f.label.textContent,'Cartagena, Colombia');assert.equal(f.layer.children.length,1);assert.equal(f.button.hidden,false);
  f.button.events.get('click')();assert.deepEqual(f.zooms[0],[projectPlacePoint(cities.CO.cartagena),18]);
  f.dispatch(null);await f.history();assert.equal(f.card.hidden,true);assert.equal(f.layer.children.length,0);assert.equal(f.button.hidden,true);
});

test('the Atlas uses an already-confirmed country but cannot revive it after a withdrawal during lookup',async()=>{
  const known=bootAtlas({shared:{known:true,value:{country:'Colombia'}}});await settle();assert.equal(known.label.textContent,'Colombia');assert.equal(known.layer.children.length,1);assert.match(known.note.textContent,/country/);
  let release;const pending=new Promise(resolve=>{release=resolve;});const f=bootAtlas({reference:async kind=>{await pending;return lookup(kind);}});
  f.dispatch({city:'Miraflores',country:'Peru'});f.dispatch(null);release();await settle();assert.equal(f.card.hidden,true);assert.equal(f.layer.children.length,0);assert.equal(f.button.hidden,true);
});
