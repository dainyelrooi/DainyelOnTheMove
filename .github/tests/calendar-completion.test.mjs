import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarCompletionCandidates,saveCalendarCompletion} from '../../assets/calendar-completion.js';

class Stamp{
  constructor(value){this.value=+new Date(value);}
  isEqual(other){return this.value===other?.value;}
  toDate(){return new Date(this.value);}
}
const now=new Date('2026-12-22T21:00:00Z'),path=['calendarSpaces','staging','posts'];
const item=(n,extra={})=>({id:'plan-'+n.toString(16).padStart(32,'0'),kind:n%2?'task':'social',version:1,timezone:'Europe/Amsterdam',title:'Disposable private checklist '+n,caption:'Keep this text',platforms:['pinterest'],photo:{dataUrl:'unchanged-fixture'},publishAt:new Stamp('2026-12-20T12:00Z'),updatedAt:new Stamp('2026-12-19T12:00Z'),createdAt:new Stamp('2026-12-18T12:00Z'),scheduled:false,published:false,remindersEnabled:true,...extra});
function fixture(items,storagePath=path){
  const rows=new Map(items.map(row=>[[...storagePath,row.id].join('/'),{...row}])),writes=[];let afterRead=()=>{},afterCommit=()=>{},time=0;
  const snapshot=target=>{const value=rows.get(target);return{exists:()=>!!value,data:()=>value};};
  const sdk={doc:(db,...p)=>p.join('/'),serverTimestamp:()=>new Stamp(Date.parse('2026-12-22T21:00:00Z')+(++time)),
    runTransaction:async(db,callback)=>{const pending=[];await callback({get:async target=>{assert.equal(pending.length,0,'Every read precedes every write');const saved=snapshot(target);afterRead(target);return saved;},update:(target,patch)=>pending.push({target,patch})});for(const {target,patch} of pending){rows.set(target,{...rows.get(target),...patch});writes.push({target,patch});}afterCommit();},
    getDoc:async target=>snapshot(target)};
  return{rows,writes,sdk,onRead(fn){afterRead=fn;},onCommit(fn){afterCommit=fn;}};
}

test('attention selection matches the manual checklist, covers all months and excludes linked, planned, done and future items',()=>{
  const overdue=item(1),tomorrow=item(2,{publishAt:new Stamp('2026-12-23T12:00Z')}),old=item(3,{publishAt:new Stamp('2026-10-01T12:00Z')});
  const excluded=[item(4,{scheduled:true}),item(5,{published:true}),item(6,{remindersEnabled:false}),item(7,{publishAt:new Stamp('2026-12-24T12:00Z')}),item(8,{source:'entry',scheduleStatus:'failed'}),item(9,{source:'mail',scheduleStatus:'review'}),item(10,{id:'entry-entry-'+'a'.repeat(32)}),item(11,{kind:'unknown'})];
  assert.deepEqual(calendarCompletionCandidates([overdue,...excluded,tomorrow,old],now),[overdue,tomorrow,old]);
});

test('one atomic 55-item completion and undo preserve dates, photos, text and scheduling flags',async()=>{
  const selected=Array.from({length:55},(_,i)=>item(i+1)),neighbour=item(99,{publishAt:new Stamp('2027-01-01T12:00Z')}),f=fixture([...selected,neighbour]);
  const receipt=await saveCalendarCompletion(f.sdk,{},path,selected,true,()=>true,now);
  assert.equal(receipt.length,55);assert.equal(f.writes.length,55);
  for(const {target,patch} of f.writes){assert.deepEqual(Object.keys(patch).sort(),['published','updatedAt']);assert.equal(patch.published,true);assert.match(target,/^calendarSpaces\/staging\/posts\/plan-/);}
  for(const original of [...selected,neighbour]){const saved=f.rows.get([...path,original.id].join('/'));for(const key of Object.keys(original).filter(k=>!['published','updatedAt'].includes(k)))assert.deepEqual(saved[key],original[key]);}
  assert.equal(f.rows.get([...path,neighbour.id].join('/')).published,false);
  await saveCalendarCompletion(f.sdk,{},path,receipt,false,()=>true,now);
  assert.equal(f.writes.length,110);assert.ok([...f.rows.values()].every(row=>row.published===false));
});

test('changed or deleted item aborts the whole selection and never partially checks its neighbours',async()=>{
  for(const mode of ['changed','deleted','planned','no-reminder']){
    const selected=[item(1),item(2)],f=fixture(selected),target=[...path,selected[1].id].join('/');
    if(mode==='deleted')f.rows.delete(target);
    else f.rows.set(target,{...selected[1],...(mode==='changed'?{updatedAt:new Stamp('2026-12-21T12:00Z')}:mode==='planned'?{scheduled:true}:{remindersEnabled:false})});
    await assert.rejects(saveCalendarCompletion(f.sdk,{},path,selected,true,()=>true,now),/calendar-conflict/);assert.equal(f.writes.length,0,mode);
  }
});

test('production completion uses only the original private contentCalendar path and leaves staging and provider records untouched',async()=>{
  const selected=[item(1),item(2)],production=['contentCalendar'],f=fixture(selected,production),untouched=item(99);
  f.rows.set([...path,untouched.id].join('/'),untouched);
  const providerPath='cmsSpaces/production/mailJobs/mail-'+'a'.repeat(32),provider={status:'scheduled',campaignId:23};f.rows.set(providerPath,provider);
  const receipt=await saveCalendarCompletion(f.sdk,{},production,selected,true,()=>true,now);
  assert.equal(receipt.length,2);assert.ok(f.writes.every(write=>write.target.startsWith('contentCalendar/')));
  assert.equal(f.rows.get([...path,untouched.id].join('/')),untouched);assert.equal(f.rows.get(providerPath),provider);
  await saveCalendarCompletion(f.sdk,{},production,receipt,false,()=>true,now);
  assert.ok(f.writes.every(write=>write.target.startsWith('contentCalendar/')));
});

test('selection and undo reject other namespaces, duplicate IDs, linked events and stale receipts',async()=>{
  const selected=[item(1)],f=fixture(selected);
  for(const [p,rows] of [[['cmsSpaces','production','mailJobs'],selected],[['calendarSpaces','production','posts'],selected],[path,[...selected,...selected]],[path,[item(2,{source:'mail'})]],[path,[]]])await assert.rejects(saveCalendarCompletion(f.sdk,{},p,rows,true,()=>true,now),/invalid/);
  assert.equal(f.writes.length,0);
  const receipt=await saveCalendarCompletion(f.sdk,{},path,selected,true,()=>true,now),target=[...path,selected[0].id].join('/');
  f.rows.set(target,{...f.rows.get(target),title:'Later owner edit',updatedAt:new Stamp('2026-12-23T12:00Z')});
  await assert.rejects(saveCalendarCompletion(f.sdk,{},path,receipt,false,()=>true,now),/calendar-conflict/);assert.equal(f.writes.length,1);assert.equal(f.rows.get(target).published,true);
});

test('sign-out prevents writes, and a lost or changed post-commit readback never reports success or retries automatically',async()=>{
  const selected=[item(1),item(2)],f=fixture(selected);
  await assert.rejects(saveCalendarCompletion(f.sdk,{},path,selected,true,()=>false,now),/calendar-conflict/);
  let current=true;f.onRead(()=>{current=false;});
  await assert.rejects(saveCalendarCompletion(f.sdk,{},path,selected,true,()=>current,now),/calendar-conflict/);assert.equal(f.writes.length,0);
  const lost=fixture(selected);lost.sdk.getDoc=async()=>{throw Error('connection lost');};
  await assert.rejects(saveCalendarCompletion(lost.sdk,{},path,selected,true,()=>true,now),/connection lost/);assert.equal(lost.writes.length,2);
  const changed=fixture(selected);changed.onCommit(()=>{const key=[...path,selected[0].id].join('/');changed.rows.set(key,{...changed.rows.get(key),title:'New edit before receipt'});});
  await assert.rejects(saveCalendarCompletion(changed.sdk,{},path,selected,true,()=>true,now),/unconfirmed/);assert.equal(changed.writes.length,2);
});
