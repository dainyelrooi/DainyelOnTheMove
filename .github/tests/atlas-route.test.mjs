import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {routeStops,routeGeometry,routeInView,routeOverview} from '../../assets/atlas-route-model.js';
const data=JSON.parse(await readFile(new URL('../../data/atlas-route.json',import.meta.url),'utf8'));
test('the owner-confirmed route preserves chronological return visits and only the two shared countries',()=>{
 const stops=routeStops(data);
 assert.deepEqual(stops.map(s=>s.label),['Lima','Cusco','Machu Picchu','Cusco','Arequipa','Colca Canyon','Arequipa','Lima','Huacachina','Paracas','Lima','Iquitos','Santa Rosa','Leticia','Cartagena']);
 assert.deepEqual([...new Set(stops.map(s=>s.country))],['PE','CO']);
 assert.equal(stops.filter(s=>s.label==='Lima').length,3);
 assert.equal(stops.filter(s=>s.label==='Cusco').length,2);
 assert.ok(stops.slice(0,-1).every(s=>s.story.startsWith('/entry/entry-')));assert.equal(stops.at(-1).story,'');
});
test('return journeys remain separate curved legs; nearby coarse stops share a marker without invented detours',()=>{
 const stops=routeStops(data),model=routeGeometry(stops);
 assert.equal(model.legs.length,13);assert.equal(model.clusters.length,10);
 const lima=model.clusters.find(c=>c.stops[0].label==='Lima');assert.deepEqual(lima.visits,[1,8,11]);
 const crossing=model.clusters.find(c=>c.stops.some(s=>s.label==='Leticia'));assert.deepEqual(crossing.stops.map(s=>s.label),['Santa Rosa','Leticia']);assert.deepEqual(crossing.visits,[13,14]);
 const outbound=model.legs.find(l=>l.from==='stop-cusco-first'),inbound=model.legs.find(l=>l.from==='stop-machu-picchu');assert.ok(outbound&&inbound);assert.notEqual(outbound.d,inbound.d);
 assert.equal(new Set(model.legs.map(l=>l.from+'>'+l.to)).size,model.legs.length);
});
test('route appears at regional zoom, hides after reset or panning away, and overview covers every stop',()=>{
 const {bounds}=routeGeometry(routeStops(data)),view=routeOverview(bounds);
 assert.equal(routeInView({x:0,y:0,width:1000,height:500},bounds),false);
 const box={x:view.centre[0]-500/view.zoom,y:view.centre[1]-250/view.zoom,width:1000/view.zoom,height:500/view.zoom};
 assert.equal(routeInView(box,bounds),true);assert.equal(routeInView({x:600,y:0,width:100,height:50},bounds),false);
 for(const s of routeStops(data)){assert.ok(s.position[0]>=box.x&&s.position[0]<=box.x+box.width);assert.ok(s.position[1]>=box.y&&s.position[1]<=box.y+box.height);}
});
test('precise locations, external/private links, duplicate visit IDs and invalid data fail closed',()=>{
 for(const patch of [{point:[-77.12345,-12.1]},{point:[Infinity,-12]},{point:[120,-12]},{story:'https://example.invalid'},{story:'/private/photo'},{country:'NL'},{label:'\u0000bad'}]){
  const value=structuredClone(data);Object.assign(value.stops[0],patch);assert.throws(()=>routeStops(value));
 }
 const repeated=structuredClone(data);repeated.stops[1].id=repeated.stops[0].id;assert.throws(()=>routeStops(repeated));
 for(const value of [null,{}, {...data,version:2},{...data,stops:[]}])assert.throws(()=>routeStops(value));
});
test('route rendering has no visitor location, remote geocoder, database, timer or animation dependency',async()=>{
 const code=await readFile(new URL('../../assets/atlas-route.js',import.meta.url),'utf8'),css=await readFile(new URL('../../assets/atlas-checkin.css',import.meta.url),'utf8');
 assert.doesNotMatch(code,/navigator\.geolocation|firebase|nominatim|localStorage|setInterval|setTimeout/);
 assert.match(code,/\.\.\/data\/atlas-route\.json/);assert.match(code,/credentials:'omit'/);assert.match(code,/pagehide/);assert.match(code,/pageshow/);
 assert.match(css,/\.atlas-route-line\{[^}]*stroke-width:2\.5/);assert.doesNotMatch(css,/\.atlas-route-line\{[^}]*animation/);
});
