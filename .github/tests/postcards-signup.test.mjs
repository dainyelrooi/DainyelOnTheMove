import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {invitationEligible,invitationDismissal,FOLLOW_ALREADY_MS} from '../../assets/home-follow-popup-model.js';

const source=await readFile(new URL('../../assets/postcards-thanks.js',import.meta.url),'utf8');
const frameSource=await readFile(new URL('../../assets/postcards-frame.js',import.meta.url),'utf8');
const at=Date.parse('2026-11-28T12:00:00Z');
function signup({active=false,visible=true,errorActive=false,seen=false,record=null,sessionSeen=false,storageBlocked=false,preview=false}={}){
  const local=new Map(),session=new Map(),messages=[],listeners={};let mutation,observing=false;
  if(seen)local.set('dotm-postcards-thanks-v1',JSON.stringify({version:1,shownAt:at-1}));
  if(record)local.set('dotm-home-invitation-v1',JSON.stringify(record));
  if(sessionSeen)session.set('dotm-home-invitation-session-v1','shown');
  const success={active,visible,classList:{contains:()=>success.active},getClientRects:()=>success.visible?[{}]:[]};
  const error={classList:{contains:()=>errorActive}};
  const action=name=>({addEventListener:(type,fn)=>listeners[name+':'+type]=fn});
  const panel={hidden:true,querySelector:selector=>action(selector)};
  const storage=map=>({getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)});
  const context={invitationEligible:options=>invitationEligible({now:at,...options}),invitationDismissal,Date:class extends Date{static now(){return at;}},URLSearchParams,
    document:{getElementById:id=>id==='success-message'?success:error,querySelector:()=>panel},
    getComputedStyle:()=>({display:visible?'block':'none'}),location:{search:preview?'?website-preview=1':'',origin:'https://fixture.invalid'},
    parent:{postMessage:(value,origin)=>messages.push({value,origin})},window:{},MutationObserver:class{constructor(fn){mutation=fn;}observe(){observing=true;}disconnect(){observing=false;}}};
  for(const [key,map] of [['localStorage',local],['sessionStorage',session]])Object.defineProperty(context,key,{get(){if(storageBlocked)throw Error('Storage denied');return storage(map);}});
  vm.createContext(context);vm.runInContext(source.replace(/^import[^\n]*\n/,''),context);
  return{success,panel,local,session,messages,listeners,get observing(){return observing;},update(){mutation?.();}};
}

test('ordinary signup text and validation/submission activity cannot create a success invitation',()=>{
  const f=signup();f.update();f.update();assert.equal(f.panel.hidden,true);assert.equal(f.messages.length,0);assert.equal(f.local.size,0);
  const hidden=signup({active:true,visible:false});assert.equal(hidden.panel.hidden,true);assert.equal(hidden.messages.length,0);
  const failed=signup({active:true,errorActive:true});assert.equal(failed.panel.hidden,true);assert.equal(failed.messages.length,0);
});
test('only provider success shows one inline invitation and posts a fixed message without contact data',()=>{
  const f=signup();f.success.active=true;f.update();assert.equal(f.panel.hidden,false);assert.equal(f.observing,false);
  assert.equal(JSON.stringify(f.messages),JSON.stringify([{value:{type:'postcards-subscribed',version:1},origin:'https://fixture.invalid'}]));
  const quiet=JSON.parse(f.local.get('dotm-home-invitation-v1'));assert.equal(quiet.dismissedUntil-at,FOLLOW_ALREADY_MS);
  assert.equal(f.session.get('dotm-home-invitation-session-v1'),'shown');f.update();assert.equal(f.messages.length,1);
});
test('previous coffee invitations and an earlier signup suppress a second ask while keeping signup confirmation',()=>{
  for(const options of [{seen:true},{record:invitationDismissal(at)},{sessionSeen:true}]){
    const f=signup({...options,active:true});assert.equal(f.panel.hidden,true);assert.equal(f.messages.length,1);
  }
});
test('dismissal and coffee navigation close the inline invitation without removing the confirmation',()=>{
  for(const selector of ['[data-signup-thanks-dismiss]','[data-signup-coffee]']){
    const f=signup({active:true});f.listeners[selector+':click']();assert.equal(f.panel.hidden,true);assert.equal(f.success.active,true);f.update();assert.equal(f.panel.hidden,true);
  }
});
test('storage getters can be denied without breaking success or reopening the invitation in this view',()=>{
  const f=signup({active:true,storageBlocked:true});assert.equal(f.panel.hidden,false);assert.equal(f.messages.length,1);
  f.listeners['[data-signup-thanks-dismiss]:click']();f.update();assert.equal(f.panel.hidden,true);assert.equal(f.messages.length,1);
});
test('owner copy previews cannot fabricate subscription success or invitation storage',()=>{
  const f=signup({active:true,preview:true});assert.equal(f.panel.hidden,true);assert.equal(f.messages.length,0);assert.equal(f.local.size,0);assert.equal(f.observing,false);
});
test('the parent accepts signup state only from its own same-origin form and only once',()=>{
  const listeners={},dispatched=[],root={dataset:{}},frame={contentWindow:{},dataset:{postcardsSrc:'/postcards-form'},height:'780',closest:()=>({open:false,addEventListener(){}}),hasAttribute:()=>false};
  const context={document:{documentElement:root,querySelector:()=>frame,dispatchEvent:value=>dispatched.push(value)},window:{addEventListener:(name,fn)=>listeners[name]=fn},location:{origin:'https://fixture.invalid'},CustomEvent:class{constructor(type){this.type=type;}}};
  vm.createContext(context);vm.runInContext(frameSource,context);
  const message={origin:context.location.origin,source:frame.contentWindow,data:{type:'postcards-subscribed',version:1}};
  for(const change of [{origin:'https://elsewhere.invalid'},{source:{}},{data:{type:'postcards-subscribed',version:2}},{data:{type:'postcards-size',height:NaN}}])listeners.message({...message,...change});
  assert.equal(dispatched.length,0);assert.equal(root.dataset.postcardsSubscribed,undefined);
  listeners.message(message);listeners.message(message);assert.equal(dispatched.length,1);assert.equal(dispatched[0].type,'site:postcards-subscribed');assert.equal(root.dataset.postcardsSubscribed,'true');
  listeners.message({...message,data:{type:'postcards-size',height:99999}});assert.equal(frame.height,'2500');
});
