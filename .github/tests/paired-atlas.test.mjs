import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {atlasCountryAt, verifiedAtlasSession, lookupAtlasCountry} from '../../assets/paired-atlas-host.js';
import {countryFor} from '../../assets/visited-model.js';

const dir = new URL('../../',import.meta.url);
const source=await readFile(new URL('assets/world-country-paths.js',dir),'utf8');
const world = vm.runInNewContext(source+'\nwindow.worldCountryPaths',{window:{}});
const here = (latitude,longitude,accuracy=15)=>({latitude,longitude,accuracy});

test('device-only world map resolves countries, skips uncertainty and never invents a country at sea',()=>{
  assert.equal(atlasCountryAt(here(4.711,-74.072),world,countryFor),'CO');
  assert.equal(atlasCountryAt(here(52.09,5.12),world,countryFor),'NL');
  assert.equal(atlasCountryAt(here(-12.046,-77.043),world,countryFor),'PE');
  assert.equal(atlasCountryAt(here(0,-140),world,countryFor),null);
  assert.equal(atlasCountryAt(here(4.711,-74.072,5000),world,countryFor),null);
  const border=[{name:'Colombia',path:'M490 240 L500 240 L500 260 L490 260 Z'},
    {name:'Peru',path:'M500 240 L520 240 L520 260 L500 260 Z'}];
  assert.equal(atlasCountryAt(here(0,0.002),border,countryFor),null);
});

test('only the paired, verified owner with signed MFA proof can reach GPS',async()=>{
  const user={uid:'owner-id',email:'dainyelr@gmail.com',emailVerified:true};
  const opts={user,uid:'owner-id',active:()=>true,getToken:async()=>({claims:{firebase:{sign_in_second_factor:'totp'}}})};
  assert.equal(await verifiedAtlasSession(opts),true);
  assert.equal(await verifiedAtlasSession({...opts,uid:'another-device-profile'}),false);
  assert.equal(await verifiedAtlasSession({...opts,user:{...user,email:'visitor@example.test'}}),false);
  assert.equal(await verifiedAtlasSession({...opts,user:{...user,emailVerified:false}}),false);
  assert.equal(await verifiedAtlasSession({...opts,getToken:async()=>({claims:{}})}),false);
  assert.equal(await verifiedAtlasSession({...opts,active:()=>false}),false);
});

test('hidden, revoked, denied or rate-limited browsers cannot continue the homepage lookup',async()=>{
  let gps=0,active=true;
  const opts={active:()=>active,permissions:{query:async()=>({state:'granted'})},
    geolocation:{getCurrentPosition(success){gps++;success({coords:here(4.711,-74.072)});}},
    resolveCountry:c=>atlasCountryAt(c,world,countryFor),throttle:()=>true};
  assert.equal(await lookupAtlasCountry({...opts,active:()=>false}),null);
  assert.equal(await lookupAtlasCountry({...opts,permissions:{query:async()=>({state:'denied'})}}),null);
  assert.equal(await lookupAtlasCountry({...opts,throttle:()=>false}),null);
  assert.equal(gps,0);
  assert.equal(await lookupAtlasCountry(opts),'CO');
  assert.equal(await lookupAtlasCountry({...opts,resolveCountry:()=>{active=false;return 'CO';}}),null);
  assert.equal(gps,2);
});

test('ordinary home opens and hidden tabs do not load GPS or owner Auth capabilities',async()=>{
  const code=(await readFile(new URL('assets/paired-atlas-home.js',dir),'utf8'))
    .replace(/^import .+;/gm,'').replace("import('./paired-atlas-checkin.js')",'load()');
  for (const config of [{uid:'',visible:true,supported:true},{uid:'paired',visible:false,supported:true},
    {uid:'paired',visible:true,supported:false},{uid:'paired',visible:true,supported:true}]){
    let loads=0;const listeners={};
    const document={visibilityState:config.visible?'visible':'hidden',
      addEventListener:(k,v)=>{listeners[k]=v;},removeEventListener:k=>{delete listeners[k];}};
    const frame={};frame.top=frame.self=frame;
    vm.runInNewContext(code,{pairedOwner:()=>config.uid,unpairOwner:()=>true,document,window:frame,
      space:config.supported?'production':'unsupported',load:()=>{loads++;return Promise.resolve({startHomeCheckin:()=>{}});}});
    assert.equal(loads,Number(!!config.uid&&config.visible&&config.supported));
    if (listeners.visibilitychange) {document.visibilityState='visible';listeners.visibilitychange();assert.equal(loads,1);}
  }
});
