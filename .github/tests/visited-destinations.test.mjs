import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {countries,countryFor,validVisits,publicVisits,mergeDestinations,nextSharedLocation,nextSharedVisit} from '../../assets/visited-model.js';
const base=JSON.parse(await readFile(new URL('../../data/journey.json',import.meta.url),'utf8')).destinations;
test('the shared country catalogue and database allowlist stay aligned',async()=>{
  const rules=await readFile(new URL('../../firestore.rules',import.meta.url),'utf8');
  const codes=rules.match(/code[.]matches\('\^\(([^)]+)\)\$'\)/)[1].split('|');
  assert.deepEqual(codes,countries.map(country=>country.code));
});
test('English, Dutch, accents and codes identify the same country',()=>{
  for(const name of ['Peru','PE','perú'])assert.equal(countryFor(name)?.code,'PE');
  assert.equal(countryFor('Duitsland')?.code,'DE');assert.equal(countryFor('Curacao')?.code,'CW');
  assert.equal(countryFor('not a real country'),null);
});
test('a newly shared country joins every destination model once, while authored memories survive',()=>{
  const prior=base.filter(place=>place.id!=='peru');
  const saved=nextSharedLocation(null,{country:'Peru',city:''},'server',2026);
  const added=mergeDestinations(prior,saved.visits);assert.equal(added.length,prior.length+1);
  assert.equal(added.find(place=>place.name==='Peru').mapName,'Peru');
  const repeated=nextSharedLocation(saved,{country:'PE',city:'Shared city'},'server',2026);
  assert.equal(mergeDestinations(prior,repeated.visits).length,added.length);
  assert.deepEqual(saved.visits,{PE:[2026]});assert.deepEqual(repeated.visits,saved.visits);
  const existing=mergeDestinations(base,{PE:[2026],ID:[2026],GB:[2026],CW:[2026]});
  assert.equal(existing.length,base.length,'Bali and Scotland keep their existing country grouping.');
  assert.equal(existing.find(place=>place.id==='peru').memory,base.find(place=>place.id==='peru').memory);
  assert.equal(existing.find(place=>place.id==='curacao').photo.src,base.find(place=>place.id==='curacao').photo.src);
});
test('revisits keep years, edits are immutable, and hiding a location preserves the archive',()=>{
  const first=nextSharedLocation(null,{country:'Peru'},'server',2026);
  const next=nextSharedLocation(first,{country:'Peru'},'server',2027);
  assert.deepEqual(next.visits.PE,[2026,2027]);assert.deepEqual(first.visits.PE,[2026]);
  const hidden=nextSharedLocation(next,null,'server',2027);
  assert.equal(hidden.country,'');assert.equal(hidden.revision,3);assert.deepEqual(hidden.visits,next.visits);
  assert.deepEqual(publicVisits(hidden),{version:1,revision:3,visits:{PE:[2026,2027]}});
  assert.equal('city' in publicVisits(next),false);
});
test('malformed archives and unsupported future formats do not replace good data',()=>{
  for(const value of [null,[],{XX:[2026]},{PE:['2026']},{PE:[2026,2026]},{PE:[]},{PE:[1899]},{PE:[10000]}])assert.throws(()=>validVisits(value));
  assert.throws(()=>nextSharedLocation({version:3},null,'server'));
  assert.throws(()=>nextSharedLocation(null,{country:'Made up'},'server'));
});
test('clearing can be used again after success, and an unsuccessful clear preserves history and releases the button',async()=>{
  const source=await readFile(new URL('../../js/admin-live.js',import.meta.url),'utf8');
  const handler=source.split("locationClearButton.addEventListener('click', async () => {")[1].split('\n});')[0];
  for(const fail of [false,true]){
    const messages=[],button={disabled:false};let stored=nextSharedLocation(null,{country:'Peru'},'server',2026);
    const context={locationClearButton:button,locationStatus:{},locationDocument:{},db:{},window:{confirm:()=>true},confirmOwnerAction:async()=>true,serverTimestamp:()=>'server',nextSharedLocation,setStatus:(_,text)=>messages.push(text),runTransaction:async(_,action)=>{assert.equal(button.disabled,true);if(fail)throw Error('Unavailable');await action({get:async()=>({exists:()=>true,data:()=>stored}),set:(_,value)=>{stored=value;}});}};
    vm.createContext(context);await vm.runInContext('(async()=>{'+handler+'})()',context);
    assert.equal(button.disabled,false);assert.deepEqual(stored.visits,{PE:[2026]});assert.equal(stored.country,fail?'Peru':'');assert.equal(messages.length,1);
  }
});


test('an automatic GPS visit adds Colombia to the atlas without sharing a current location',()=>{
  const visit=nextSharedVisit(null,'co','server',2026);
  assert.equal(visit.city,'');assert.equal(visit.country,'');assert.equal(visit.countryCode,'');
  assert.deepEqual(publicVisits(visit).visits,{CO:[2026]});
  assert.equal(mergeDestinations([],visit.visits)[0].name,'Colombia');
  assert.equal(nextSharedVisit(visit,'CO','another stamp',2026),null);
  assert.throws(()=>nextSharedVisit(null,'XX','server',2026));
});

test('recording a country preserves the separately shared place, timestamp and trip stops',()=>{
  const previous={...nextSharedLocation(null,{country:'Peru',city:'Broad city'},'original',2026),
    stops:{'PE-20261028':{countryCode:'PE',date:'2026-10-28'}},lastStopId:'PE-20261028'};
  const visit=nextSharedVisit(previous,'co','unused',2026);
  assert.deepEqual(visit,{...previous,revision:2,lastVisitCode:'CO',visits:{PE:[2026],CO:[2026]}});
  assert.deepEqual(nextSharedVisit(visit,'CO','unused',2027).visits.CO,[2026,2027]);
  assert.equal(nextSharedVisit({city:'Broad city',country:'Peru',updatedAt:'original'},'CO','unused',2026).countryCode,'PE');
});

test('automatic device check-in matches an ISO country without a city and shares only the atlas visit',async()=>{
  const source=await readFile(new URL('../../js/admin-live.js',import.meta.url),'utf8');
  const handler=source.slice(source.indexOf('function getDeviceCoordinates()'),source.indexOf("locationDeviceButton.addEventListener('click'"));
  let stored=nextSharedLocation(null,{country:'Peru',city:'Previously shared city'},'prior',2026);
  const locationCity={value:'',maxLength:60},locationCountry={value:''},locationDeviceButton={disabled:false};
  const messages=[]; let writes=0, denied=false;
  const ctx={space:'staging',reviewSession:1,locationCity,locationCountry,locationDeviceButton,locationStatus:{},
    URL,URLSearchParams,countries,countryFor,nextSharedVisit,locationDocument:{},db:{},serverTimestamp:()=>'now',
    navigator:{geolocation:{getCurrentPosition(success,failure){if(denied)failure({code:1});else success({coords:{latitude:2.12345,longitude:-70.54321}});}}},
    fetch:async url=>{assert.equal(url.searchParams.get('lat'),'2.12');return {ok:true,json:async()=>({address:{country_code:'co'}})};},
    runTransaction:async(_,fn)=>fn({get:async()=>({exists:()=>true,data:()=>stored}),set:(_,next)=>{writes++;stored=next;}}),
    setStatus:(_,message)=>messages.push(message)
  };
  vm.createContext(ctx);
  await vm.runInContext(handler+'checkInFromDevice({automatic:true})',ctx);
  assert.equal(locationCountry.value,'Colombia');assert.equal(writes,1);assert.equal(stored.country,'Peru');
  assert.equal(stored.city,'Previously shared city');assert.equal(stored.updatedAt,'prior');
  assert.equal('latitude' in stored,false);assert.equal(locationDeviceButton.disabled,false);
  await vm.runInContext('checkInFromDevice({automatic:true})',ctx);assert.equal(writes,1);
  denied=true;await vm.runInContext('checkInFromDevice({automatic:true})',ctx);
  assert.equal(writes,1);assert.match(messages.at(-1),/permission was not granted/);
});
