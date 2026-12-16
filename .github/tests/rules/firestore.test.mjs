import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

// No fallback to a cloud project: every write in this suite is a disposable fixture.
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8091');
const require = createRequire(process.env.RULES_TEST_PACKAGE || import.meta.url);
const {initializeTestEnvironment, assertSucceeds, assertFails} = require('@firebase/rules-unit-testing');
const {doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch,
  query, where, orderBy, limit, startAfter, runTransaction, serverTimestamp, Timestamp} = require('firebase/firestore');
const rules = await readFile(process.env.RULES_TEST_SOURCE || new URL('../../../firestore.rules', import.meta.url), 'utf8');
// Read the owner selector from the source under test; never duplicate its address.
const ownerEmail = rules.match(/request\.auth\.token\.email == '([^']+)'/)[1];
let env, owner, visitor;
before(async () => {
  env = await initializeTestEnvironment({projectId:'demo-dotm-launch-audit', firestore:{host:'127.0.0.1',port:8091,rules}});
  owner = env.authenticatedContext('fixture-owner', {email:ownerEmail,email_verified:true,
    firebase:{sign_in_provider:'google.com',sign_in_second_factor:'totp'}}).firestore();
  visitor = env.unauthenticatedContext().firestore();
});
beforeEach(async () => env.clearFirestore());
after(async () => env?.cleanup());
const question = () => ({topic:'philippines',question:'Which island did you visit?',publicationConsent:true,status:'pending',createdAt:serverTimestamp()});

test('calendar visibility is private owner/TOTP display state and cannot rewrite delivery or publication',async()=>{
 const path='calendarSpaces/staging/preferences/visibility',id='mail-mail-'+'a'.repeat(32);
 const data=()=>({version:1,hiddenIds:[id],updatedAt:serverTimestamp()});
 await assertSucceeds(setDoc(doc(owner,path),data()));
 await assertFails(getDoc(doc(visitor,path)));await assertFails(setDoc(doc(visitor,path),data()));
 const noMfa=env.authenticatedContext('no-mfa',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
 await assertFails(getDoc(doc(noMfa,path)));await assertFails(setDoc(doc(noMfa,path),data()));
 for(const change of [{version:2},{hiddenIds:'invalid'},{hiddenIds:[id,id]},{hiddenIds:Array.from({length:501},(_,i)=>String(i))},{provider:{state:'sent'}},{updatedAt:Timestamp.fromMillis(0)}])await assertFails(setDoc(doc(owner,path),{...data(),...change}));
 await assertFails(setDoc(doc(owner,path),{version:1,updatedAt:serverTimestamp()}));
 await assertFails(setDoc(doc(owner,'calendarSpaces/unsupported/preferences/visibility'),data()));
 await assertFails(setDoc(doc(owner,'calendarSpaces/staging/preferences/other'),data()));
 await assertFails(getDocs(collection(owner,'calendarSpaces/staging/preferences')));
 await assertSucceeds(setDoc(doc(owner,path),{...data(),hiddenIds:[]}));
 assert.deepEqual((await assertSucceeds(getDoc(doc(owner,path)))).data().hiddenIds,[]);
 await assertFails(deleteDoc(doc(owner,path)));
 await assertSucceeds(setDoc(doc(owner,'calendarSpaces/production/preferences/visibility'),data()));
});
const entryId = 'entry-'+'a'.repeat(32), photoId = 'photo-'+'b'.repeat(32);
const draft = () => ({version:1,kind:'blog',title:'Isolated fixture',excerpt:'A disposable test introduction.',body:'## A chapter\nA disposable test story.',
  place:'Philippines',sources:'',videoUrl:'',photoIds:[photoId],revision:1,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
async function seed(path, data) { await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(),path),data)); }
test('private contact replies require owner TOTP, bind recipients and freeze send requests',async()=>{
 const id='a'.repeat(32),replyId='b'.repeat(32),root='contactSpaces/staging',path=root+'/replies/'+replyId;
 await seed(root+'/messages/'+id,{consent:true,email:'reader@example.invalid'});
 const data=()=>({schemaVersion:1,messageId:id,recipient:'reader@example.invalid',subject:'A private answer',body:'Owner-written answer.',status:'queued',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
 await assertFails(setDoc(doc(visitor,path),data()));await assertFails(getDoc(doc(visitor,path)));
 const noMfa=env.authenticatedContext('reply-no-mfa',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
 await assertFails(setDoc(doc(noMfa,path),data()));await assertFails(getDoc(doc(noMfa,path)));
 for(const change of [{recipient:'other@example.invalid'},{status:'accepted'},{messageId:'c'.repeat(32)},{subject:'x'.repeat(161)},{body:'x'.repeat(5001)},{extra:true},{createdAt:Timestamp.fromMillis(0)}])await assertFails(setDoc(doc(owner,path),{...data(),...change}));
 await assertSucceeds(setDoc(doc(owner,path),data()));await assertSucceeds(getDoc(doc(owner,path)));
 await assertSucceeds(getDocs(query(collection(owner,root+'/replies'),where('messageId','==',id),limit(20))));
 await assertFails(getDocs(query(collection(visitor,root+'/replies'),limit(20))));await assertFails(getDocs(query(collection(owner,root+'/replies'),limit(21))));
 await assertFails(updateDoc(doc(owner,path),{body:'changed',updatedAt:serverTimestamp()}));await assertFails(deleteDoc(doc(owner,path)));
 await assertFails(setDoc(doc(owner,'contactSpaces/production/replies/'+replyId),data()));
 await seed(path,{...data(),status:'accepted',createdAt:Timestamp.now(),updatedAt:Timestamp.now()});
 await assertFails(deleteDoc(doc(owner,path)));
 const batch=writeBatch(owner),marker=doc(owner,root+'/removedReplies/'+replyId);batch.set(marker,{removedAt:serverTimestamp()});batch.delete(doc(owner,path));await assertSucceeds(batch.commit());
 await assertFails(getDoc(doc(visitor,marker.path)));await assertFails(setDoc(doc(owner,path),data()));
});
async function saveDraft(data = draft()) {
  const b = writeBatch(owner), path = 'cmsSpaces/staging/drafts/'+entryId;
  b.set(doc(owner,path),data); b.set(doc(owner,path+'/history/r1'),{version:1,content:data,savedAt:serverTimestamp()});
  await assertSucceeds(b.commit());
}

test('prepared guides keep staging copy private and bound to an exact saved blog',async()=>{
 await saveDraft();const hash='c'.repeat(64),id=entryId+'-'+hash.slice(0,32),path='cmsSpaces/staging/guideReleases/'+id;
 const data=()=>({version:1,entryId,blogHash:hash,guideJson:'x'.repeat(150),state:'prepared',revision:1,draftRevision:1,updatedAt:serverTimestamp()});
 await assertSucceeds(setDoc(doc(owner,path),data()));await assertSucceeds(getDoc(doc(owner,path)));
 await assertFails(getDoc(doc(visitor,path)));await assertFails(setDoc(doc(visitor,path),data()));
 const noMfa=env.authenticatedContext('guide-no-mfa',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
 await assertFails(getDoc(doc(noMfa,path)));await assertFails(setDoc(doc(noMfa,path),data()));
 await assertFails(getDocs(query(collection(owner,'cmsSpaces/staging/guideReleases'),limit(20))));
 await assertFails(deleteDoc(doc(owner,path)));
 await assertSucceeds(updateDoc(doc(owner,path),{state:'disabled',revision:2,updatedAt:serverTimestamp()}));
 await assertFails(setDoc(doc(owner,'cmsSpaces/production/guideReleases/'+id),data())); // A staging draft cannot authorise a production write.
 await assertFails(getDoc(doc(visitor,'cmsSpaces/production/guideReleases/'+id)));
 for(const change of [{revision:4},{draftRevision:2},{guideJson:'x'.repeat(45001)},{provider:{state:'sent'}},{state:'published'},{updatedAt:Timestamp.fromMillis(0)},{blogHash:'f'.repeat(64)}])await assertFails(setDoc(doc(owner,path),{...data(),revision:3,...change}));
 await assertFails(setDoc(doc(owner,'cmsSpaces/staging/guideReleases/'+entryId+'-'+'d'.repeat(32)),data()));
 const nextHash='d'.repeat(64),nextPath='cmsSpaces/staging/guideReleases/'+entryId+'-'+nextHash.slice(0,32);
 await assertSucceeds(setDoc(doc(owner,nextPath),{...data(),blogHash:nextHash}));
 await assertSucceeds(getDoc(doc(owner,path))); // Preparing a revision does not overwrite its predecessor.
 await seed('cmsSpaces/staging/drafts/'+entryId,{...draft(),kind:'field-note'});
 await assertFails(setDoc(doc(owner,nextPath),{...data(),blogHash:nextHash,revision:2}));
});

test('production companion guides require the same private owner/TOTP boundary and their own saved blog',async()=>{
 await saveDraft();const hash='c'.repeat(64),id=entryId+'-'+hash.slice(0,32),productionPath='cmsSpaces/production/guideReleases/'+id;
 const data=()=>({version:1,entryId,blogHash:hash,guideJson:'x'.repeat(150),state:'prepared',revision:1,draftRevision:1,updatedAt:serverTimestamp()});
 const noMfa=env.authenticatedContext('production-guide-no-mfa',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
 await assertFails(setDoc(doc(owner,productionPath),data())); // A staging draft cannot satisfy this production binding.
 await seed('cmsSpaces/production/drafts/'+entryId,draft());
 await assertSucceeds(setDoc(doc(owner,productionPath),data()));await assertSucceeds(getDoc(doc(owner,productionPath)));
 await assertFails(getDoc(doc(visitor,productionPath)));await assertFails(getDoc(doc(noMfa,productionPath)));
 await assertFails(setDoc(doc(visitor,productionPath),data()));await assertFails(setDoc(doc(noMfa,productionPath),data()));
 await assertFails(getDocs(query(collection(owner,'cmsSpaces/production/guideReleases'),limit(20))));
 await assertFails(deleteDoc(doc(owner,productionPath)));
 await assertSucceeds(updateDoc(doc(owner,productionPath),{state:'disabled',revision:2,updatedAt:serverTimestamp()}));
 for(const change of [{revision:4},{draftRevision:2},{guideJson:'x'.repeat(45001)},{provider:{state:'sent'}},{state:'published'},{updatedAt:Timestamp.fromMillis(0)},{blogHash:'f'.repeat(64)}])await assertFails(setDoc(doc(owner,productionPath),{...data(),revision:3,...change}));
 await assertFails(setDoc(doc(owner,'cmsSpaces/production/guideReleases/'+entryId+'-'+'d'.repeat(32)),data()));
 await assertFails(setDoc(doc(owner,'cmsSpaces/unknown/guideReleases/'+id),data()));
 await seed('cmsSpaces/production/drafts/'+entryId,{...draft(),kind:'field-note'});
 await assertFails(setDoc(doc(owner,productionPath),{...data(),revision:3}));
});

test('Travel tips retain exact owner/TOTP draft, schedule and publication boundaries',async()=>{
 const data={...draft(),kind:'tip',photoIds:[],photoPlacements:[],heroPhotoId:'',heroLayout:'split',heroPosition:'center',storyLabel:'',tripPeriod:''};await saveDraft(data);
 const path='cmsSpaces/staging',saved=(await getDoc(doc(owner,path+'/drafts/'+entryId))).data();
 await assertFails(getDoc(doc(visitor,path+'/drafts/'+entryId)));
 await assertFails(setDoc(doc(visitor,path+'/drafts/'+entryId),data));
 await assertFails(updateDoc(doc(owner,path+'/drafts/'+entryId),{kind:'unsupported',updatedAt:serverTimestamp()}));
 const noMfa=env.authenticatedContext('tip-no-mfa',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
 await assertFails(getDoc(doc(noMfa,path+'/drafts/'+entryId)));
 const plan={version:1,entryId,draftRevision:1,payload:schedulePayload(saved),scheduledAt:Timestamp.fromMillis(Date.now()+3600000),status:'queued',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
 await assertSucceeds(setDoc(doc(owner,path+'/entrySchedules/'+entryId),plan));
 await assertFails(getDoc(doc(visitor,path+'/entrySchedules/'+entryId)));
 const {revision,createdAt,...content}=saved;
 const batch=writeBatch(owner);batch.set(doc(owner,path+'/published/'+entryId),{...content,publishedAt:serverTimestamp(),updatedAt:serverTimestamp()});
 batch.set(doc(owner,path+'/summaries/'+entryId),{version:1,kind:'tip',title:saved.title,excerpt:saved.excerpt,place:saved.place,coverPhotoId:'',publishedAt:serverTimestamp(),updatedAt:serverTimestamp()});
 await assertSucceeds(batch.commit());await assertSucceeds(getDoc(doc(visitor,path+'/published/'+entryId)));
 await assertFails(setDoc(doc(visitor,path+'/published/'+entryId),{...content,publishedAt:serverTimestamp(),updatedAt:serverTimestamp()}));
});

test('public Q&A allows consented pending submissions and rejects forged publication, extra fields and oversized input', async () => {
  await assertSucceeds(setDoc(doc(visitor,'questions/fixture-good'),question()));
  for (const [id, extra] of Object.entries({published:{status:'published'},answer:{answer:'forged'},consent:{publicationConsent:false},oversized:{question:'x'.repeat(1001)}})) {
    await assertFails(setDoc(doc(visitor,'questions/fixture-'+id),{...question(),...extra}));
  }
  await assertFails(updateDoc(doc(visitor,'questions/fixture-good'),{status:'rejected',updatedAt:serverTimestamp()}));
  await assertFails(deleteDoc(doc(visitor,'questions/fixture-good')));
});

test('pending questions require verified owner AND signed second-factor claims; public queries need a publication filter', async () => {
  await seed('questions/private', {...question(),createdAt:Timestamp.now()});
  await seed('questions/public', {...question(),status:'published',answer:'Fixture answer',answeredAt:Timestamp.now(),createdAt:Timestamp.now()});
  await assertFails(getDoc(doc(visitor,'questions/private')));
  await assertSucceeds(getDoc(doc(visitor,'questions/public')));
  await assertFails(getDocs(query(collection(visitor,'questions'),limit(50))));
  assert.equal((await assertSucceeds(getDocs(query(collection(visitor,'questions'),where('status','==','published'),limit(50))))).size,1);
  for (const claims of [
    {email:'fixture@example.invalid',email_verified:true,firebase:{sign_in_second_factor:'totp'}},
    {email:ownerEmail,email_verified:false,firebase:{sign_in_second_factor:'totp'}},
    {email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}]) {
    await assertFails(getDoc(doc(env.authenticatedContext('fixture-other',claims).firestore(),'questions/private')));
  }
  await assertSucceeds(getDoc(doc(owner,'questions/private')));
});

test('owner moderation paging reaches 123 fixture records with at most 50 documents per query', async () => {
  await env.withSecurityRulesDisabled(async c => {
    const db=c.firestore(), b=writeBatch(db);
    for(let i=0;i<123;i++) b.set(doc(db,'questions/fixture-'+String(i).padStart(3,'0')),{...question(),createdAt:Timestamp.fromMillis(1700000000000+i)});
    await b.commit();
  });
  const base=query(collection(owner,'questions'),where('status','==','pending'),orderBy('createdAt','asc'));
  let cursor, seen=new Set(), sizes=[];
  do {
    const page=await assertSucceeds(getDocs(query(base,...(cursor?[startAfter(cursor)]:[]),limit(50))));
    sizes.push(page.size);page.docs.forEach(d=>seen.add(d.id));cursor=page.size===50?page.docs.at(-1):undefined;
  } while(cursor);
  assert.deepEqual(sizes,[50,50,23]);assert.equal(seen.size,123);
});

test('private CMS saves require immutable matching history and bounded reads', async () => {
  await assertFails(setDoc(doc(owner,'cmsSpaces/staging/drafts/'+entryId),draft()));
  await saveDraft();
  await assertFails(getDoc(doc(visitor,'cmsSpaces/staging/drafts/'+entryId)));
  await assertFails(getDocs(collection(owner,'cmsSpaces/staging/drafts')));
  await assertSucceeds(getDocs(query(collection(owner,'cmsSpaces/staging/drafts'),limit(100))));
  await assertFails(updateDoc(doc(owner,'cmsSpaces/staging/drafts/'+entryId+'/history/r1'),{version:2}));
  await assertSucceeds(deleteDoc(doc(owner,'cmsSpaces/staging/drafts/'+entryId)));
  await assertFails(setDoc(doc(owner,'cmsSpaces/unsupported/drafts/'+entryId),draft()));
});

test('CMS publication matches its draft, summary matches publication, private media is withdrawn with its parent', async () => {
  await saveDraft();
  await assertSucceeds(setDoc(doc(owner,'cmsSpaces/staging/media/'+photoId),{version:1,entryId,dataUrl:'data:image/webp;base64,AAAA',alt:'Fixture coast',width:10,height:10,createdAt:serverTimestamp()}));
  await assertFails(getDoc(doc(visitor,'cmsSpaces/staging/media/'+photoId)));
  const saved=(await getDoc(doc(owner,'cmsSpaces/staging/drafts/'+entryId))).data();
  const {revision,createdAt,...content}=saved;
  const post={...content,publishedAt:serverTimestamp(),updatedAt:serverTimestamp()};
  await assertFails(setDoc(doc(owner,'cmsSpaces/staging/published/'+entryId),{...post,title:'Unreviewed different content'}));
  const b=writeBatch(owner);
  b.set(doc(owner,'cmsSpaces/staging/published/'+entryId),post);
  b.set(doc(owner,'cmsSpaces/staging/summaries/'+entryId),{version:1,kind:saved.kind,title:saved.title,excerpt:saved.excerpt,place:saved.place,coverPhotoId:photoId,publishedAt:serverTimestamp(),updatedAt:serverTimestamp()});
  await assertSucceeds(b.commit());
  await assertSucceeds(getDoc(doc(visitor,'cmsSpaces/staging/media/'+photoId)));
  await assertFails(deleteDoc(doc(owner,'cmsSpaces/staging/summaries/'+entryId)));
  const withdrawal=writeBatch(owner);withdrawal.delete(doc(owner,'cmsSpaces/staging/published/'+entryId));withdrawal.delete(doc(owner,'cmsSpaces/staging/summaries/'+entryId));
  await assertSucceeds(withdrawal.commit());
  await assertFails(getDoc(doc(visitor,'cmsSpaces/staging/media/'+photoId)));
  await assertSucceeds(getDoc(doc(owner,'cmsSpaces/staging/media/'+photoId)));
});

test('the advertised twelve-photo limit with chapter positions and a separate banner can be saved and published', async () => {
  const data={...draft(),photoIds:Array.from({length:12},(_,i)=>'photo-'+i.toString(16).padStart(32,'0')),
    photoPlacements:Array.from({length:12},(_,i)=>i%3),heroPhotoId:'photo-'+(11).toString(16).padStart(32,'0'),heroLayout:'wide',heroPosition:'bottom',storyLabel:'Fixture journal',tripPeriod:'August 2025'};
  await saveDraft(data);
  const {revision,createdAt,...content}=(await getDoc(doc(owner,'cmsSpaces/staging/drafts/'+entryId))).data();
  await assertSucceeds(setDoc(doc(owner,'cmsSpaces/staging/published/'+entryId),{...content,publishedAt:serverTimestamp(),updatedAt:serverTimestamp()}));
  const plan={version:1,entryId,draftRevision:1,payload:schedulePayload({...content,revision:1}),scheduledAt:Timestamp.fromMillis(Date.now()+3600000),status:'queued',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
  await assertSucceeds(setDoc(doc(owner,'cmsSpaces/staging/entrySchedules/'+entryId),plan));
});

test('contact requires an atomic gate, blocks immediate repetition and keeps personal fields private', async () => {
  const id='c'.repeat(32), path='contactSpaces/staging/messages/'+id;
  const message={schemaVersion:1,name:'STAGING FIXTURE',email:'fixture@example.invalid',topic:'website-feedback',brand:'',timing:'',budget:'',message:'Disposable isolated contact test.',consent:true,status:'queued',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
  await assertFails(setDoc(doc(visitor,path),message));
  const b=writeBatch(visitor);
  b.set(doc(visitor,path),message);
  b.set(doc(visitor,'contactSpaces/staging/limits/submission'),{count:1,windowStart:serverTimestamp(),updatedAt:serverTimestamp(),lastRequest:id});
  await assertSucceeds(b.commit());
  await assertFails(getDoc(doc(visitor,path)));
  await assertSucceeds(getDoc(doc(owner,path)));
  const again=writeBatch(visitor), next='d'.repeat(32);
  again.set(doc(visitor,'contactSpaces/staging/messages/'+next),message);
  again.update(doc(visitor,'contactSpaces/staging/limits/submission'),{count:2,updatedAt:serverTimestamp(),lastRequest:next});
  await assertFails(again.commit());
  await assertSucceeds(updateDoc(doc(owner,path),{status:'closed',updatedAt:serverTimestamp()}));
});

test('staging cannot queue email, browser cannot enable delivery or read worker outboxes', async () => {
  await seed('cmsSpaces/staging/mailSettings/delivery',{enabled:true});
  await assertFails(setDoc(doc(owner,'cmsSpaces/staging/mailJobs/mail-'+'e'.repeat(32)),{status:'queued'}));
  await assertFails(updateDoc(doc(owner,'cmsSpaces/staging/mailSettings/delivery'),{enabled:false}));
  await assertFails(getDoc(doc(visitor,'cmsSpaces/staging/mailSettings/delivery')));
  await assertFails(getDoc(doc(owner,'notificationOutbox/fixture')));
});

test('calendar accepts private social posts, tasks and appointments only for the signed MFA owner',async()=>{
  const {createCalendarPost}=await import('../../../assets/content-calendar-create.js');
  const sdk={doc,runTransaction,Timestamp,serverTimestamp},path=['calendarSpaces','staging','posts'];
  for(const [index,kind] of ['social','task','appointment'].entries()){
    const id='plan-'+String(index).repeat(32),plan={kind,title:'DISPOSABLE CALENDAR FIXTURE',caption:kind==='social'?'Isolated test caption':'',publishLocal:'2026-10-28T12:00',platforms:['instagram','youtube']};
    const target=await assertSucceeds(createCalendarPost(sdk,owner,path,id,plan,false));
    const saved=(await getDoc(target)).data();assert.equal(saved.scheduled,false);assert.equal(saved.published,false);assert.equal(saved.remindersEnabled,false);
    assert.deepEqual(saved.platforms,kind==='social'?['instagram','youtube']:[]);
    await assertSucceeds(updateDoc(target,{published:true,updatedAt:serverTimestamp()}));
    await assertFails(getDoc(doc(visitor,...path,id)));
    await assertFails(setDoc(doc(visitor,...path,'plan-'+'f'.repeat(32)),saved));
    await assertFails(updateDoc(target,{kind:'unknown',updatedAt:serverTimestamp()}));
    await assertFails(updateDoc(target,{privateExtra:'unrecognised',updatedAt:serverTimestamp()}));
    if(kind!=='social')await assertFails(updateDoc(target,{platforms:['instagram'],updatedAt:serverTimestamp()}));
    await assertSucceeds(deleteDoc(target));
  }
  const noMfa=env.authenticatedContext('fixture-without-mfa',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
  await assertFails(getDoc(doc(noMfa,...path,'plan-'+'0'.repeat(32))));
});

test('calendar photo create/replace/remove/delete works in both spaces and remains owner-private and bounded',async()=>{
  const {createCalendarPost}=await import('../../../assets/content-calendar-create.js');
  const photo={dataUrl:'data:image/webp;base64,AAAA',alt:'Isolated photo',width:20,height:10};
  for(const path of [['calendarSpaces','staging','posts'],['contentCalendar']]){
    const id='plan-'+'c'.repeat(32),target=await createCalendarPost({doc,runTransaction,Timestamp,serverTimestamp},owner,path,id,{title:'Disposable photo fixture',caption:'Private caption',publishLocal:'2026-11-05T12:00',platforms:['instagram'],photo},false);
    await assertFails(getDoc(doc(visitor,...path,id)));
    await assertFails(updateDoc(target,{photo:{...photo,privateExtra:'not allowed'},updatedAt:serverTimestamp()}));
    await assertFails(updateDoc(target,{photo:{...photo,dataUrl:'x'.repeat(192001)},updatedAt:serverTimestamp()}));
    await assertFails(updateDoc(target,{photo:{...photo,width:1601},updatedAt:serverTimestamp()}));
    await assertSucceeds(updateDoc(target,{photo:{...photo,alt:'Replaced photo'},updatedAt:serverTimestamp()}));
    await assertSucceeds(updateDoc(target,{photo:null,updatedAt:serverTimestamp()}));
    await assertFails(deleteDoc(doc(visitor,...path,id)));await assertSucceeds(deleteDoc(target));
  }
});

function schedulePayload(data){const {revision,createdAt,updatedAt,...payload}=data;return {...payload,heroPhotoId:payload.heroPhotoId||'',heroLayout:payload.heroLayout||'split',heroPosition:payload.heroPosition||'center',storyLabel:payload.storyLabel||'',tripPeriod:payload.tripPeriod||'',photoPlacements:payload.photoPlacements||payload.photoIds.map(()=>0)};}
async function seedSchedule(space='staging'){
  const data={...draft(),photoPlacements:[0],heroPhotoId:photoId,heroLayout:'wide',heroPosition:'center',storyLabel:'',tripPeriod:''};
  const b=writeBatch(owner),parent=doc(owner,'cmsSpaces',space,'drafts',entryId);
  b.set(parent,data);b.set(doc(parent,'history/r1'),{version:1,content:data,savedAt:serverTimestamp()});await assertSucceeds(b.commit());
  return {version:1,entryId,draftRevision:1,payload:schedulePayload((await getDoc(parent)).data()),scheduledAt:Timestamp.fromMillis(Date.now()+3600000),status:'queued',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
}
test('publication schedules are exact private reviewed snapshots with safe owner cancellation, rescheduling and deletion',async()=>{
  const value=await seedSchedule(),target=doc(owner,'cmsSpaces/staging/entrySchedules/'+entryId);
  await assertSucceeds(setDoc(target,value));
  await assertFails(getDoc(doc(visitor,'cmsSpaces/staging/entrySchedules/'+entryId)));
  await assertFails(getDocs(query(collection(visitor,'cmsSpaces/staging/entrySchedules'),limit(100))));
  const withoutMfa=env.authenticatedContext('fixture-schedule-no-mfa',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
  await assertFails(getDoc(doc(withoutMfa,'cmsSpaces/staging/entrySchedules/'+entryId)));
  await assertFails(updateDoc(target,{status:'published',updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(target,{payload:{...value.payload,title:'Unreviewed'},updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(target,{scheduledAt:Timestamp.now(),updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(target,{privateExtra:'never',updatedAt:serverTimestamp()}));
  await assertFails(deleteDoc(doc(owner,'cmsSpaces/staging/drafts/'+entryId)));
  await assertSucceeds(updateDoc(target,{status:'cancelled',updatedAt:serverTimestamp()}));
  await assertSucceeds(updateDoc(target,{status:'queued',scheduledAt:Timestamp.fromMillis(Date.now()+7200000),updatedAt:serverTimestamp()}));
  const {deleteEntry}=await import('../../../assets/publication-schedule.js');await assertSucceeds(deleteEntry({doc,runTransaction},owner,'staging',entryId,1));
  assert.equal((await getDoc(target)).exists(),false);
  await assertSucceeds(getDoc(doc(owner,'cmsSpaces/staging/drafts/'+entryId+'/history/r1')));
});
test('linked Postcard must match the reviewed mail and same future story/revision, and can be cancelled/deleted without sending',async()=>{
  const plan=await seedSchedule('production'),planRef=doc(owner,'cmsSpaces/production/entrySchedules/'+entryId);await assertSucceeds(setDoc(planRef,plan));
  const id='mail-'+'d'.repeat(32),data={version:1,entryId,subject:'Disposable email',previewText:'',headline:'Fixture',body:'Isolated email test words.',ctaText:'Read story',ctaUrl:'https://dainyelonthemove.com/entry/'+entryId,imageUrl:'',revision:1,createdAt:serverTimestamp(),updatedAt:serverTimestamp()},parent=doc(owner,'cmsSpaces/production/mailDrafts/'+id),b=writeBatch(owner);b.set(parent,data);b.set(doc(parent,'history/r1'),{version:1,content:data,savedAt:serverTimestamp()});await assertSucceeds(b.commit());
  await seed('cmsSpaces/production/mailSettings/delivery',{enabled:true});
  const {version,entryId:unused,revision,createdAt,updatedAt,...payload}=data;
  const request={version:1,draftId:id,draftRevision:1,payload,action:'after-publication',entryId,publicationRevision:1,scheduledAt:plan.scheduledAt,status:'queued',createdAt:serverTimestamp(),updatedAt:serverTimestamp()},target=doc(owner,'cmsSpaces/production/mailJobs/'+id);
  await assertFails(setDoc(target,{...request,publicationRevision:2}));
  await assertFails(setDoc(target,{...request,scheduledAt:Timestamp.fromMillis(Date.now()+600000)}));
  await assertFails(setDoc(target,{...request,payload:{...payload,subject:'Unreviewed'}}));
  const {entryId:linked,publicationRevision:linkedRevision,...independent}=request;
  await assertFails(setDoc(target,{...independent,action:'send',scheduledAt:serverTimestamp()}));
  await assertFails(setDoc(target,{...independent,action:'schedule',scheduledAt:Timestamp.fromMillis(Date.now()+7200000)}));
  await assertSucceeds(setDoc(target,request));
  await assertFails(getDocs(query(collection(visitor,'cmsSpaces/production/mailJobs'),limit(100))));
  await assertSucceeds(getDocs(query(collection(owner,'cmsSpaces/production/mailJobs'),limit(100))));
  await assertFails(deleteDoc(parent));
  const {deleteMail}=await import('../../../assets/publication-schedule.js');await assertSucceeds(deleteMail({doc,runTransaction,serverTimestamp},owner,'production',id,1));
  assert.equal((await getDoc(target)).data().status,'cancelled');assert.equal((await getDoc(parent)).exists(),false);
});

test('independent Postcards can queue a YouTube button and an uploaded photo in the matching environment',async()=>{
  const root='cmsSpaces/production';
  const imageUrl='https://dotm-inbox-production.dainyelr.workers.dev/postcard-images/'+'a'.repeat(64)+'.jpg';
  const payload={subject:'Disposable email',previewText:'',headline:'Fixture',body:'Isolated email test words.',
    ctaText:'Watch',ctaUrl:'https://www.youtube.com/watch?v=abcdefghijk&t=90',imageUrl};
  await seed(root+'/mailSettings/delivery',{enabled:true});
  const plan=await seedSchedule('production');
  await assertSucceeds(setDoc(doc(owner,root+'/entrySchedules/'+entryId),plan));
  const request=(id,content)=>({version:1,draftId:id,draftRevision:1,payload:content,action:'schedule',
    scheduledAt:Timestamp.fromMillis(plan.scheduledAt.toMillis()+3600000),status:'queued',
    createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
  async function draftFor(space,id,content,link={}){
    const path='cmsSpaces/'+space+'/mailDrafts/'+id;
    const draft={version:1,...content,...link,revision:1,createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
    const batch=writeBatch(owner);
    batch.set(doc(owner,path),draft);
    batch.set(doc(owner,path+'/history/r1'),{version:1,content:draft,savedAt:serverTimestamp()});
    return batch.commit();
  }
  const independent='mail-'+'3'.repeat(32), independentRef=doc(owner,root+'/mailJobs/'+independent);
  await assertSucceeds(draftFor('production',independent,payload));
  await assertFails(setDoc(doc(visitor,root+'/mailJobs/'+independent),request(independent,payload)));
  await assertSucceeds(setDoc(independentRef,request(independent,payload)));
  const linked='mail-'+'4'.repeat(32);
  await assertSucceeds(draftFor('production',linked,payload,{entryId}));
  await assertFails(setDoc(doc(owner,root+'/mailJobs/'+linked),{...request(linked,payload),action:'after-publication',entryId,publicationRevision:1}));
  await assertFails(setDoc(doc(owner,root+'/mailJobs/'+linked),request(linked,payload)));
  const unsafe='mail-'+'5'.repeat(32), withRedirect={...payload,ctaUrl:payload.ctaUrl+'&next=example'};
  await assertSucceeds(draftFor('production',unsafe,withRedirect));
  await assertFails(setDoc(doc(owner,root+'/mailJobs/'+unsafe),request(unsafe,withRedirect)));
  const stagedPhoto={...payload,imageUrl:imageUrl.replace('-production','-staging')};
  await assertFails(draftFor('production','mail-'+'6'.repeat(32),stagedPhoto));
  await assertSucceeds(draftFor('staging','mail-'+'6'.repeat(32),stagedPhoto));
});

test('optional Postcard topics remain owner/TOTP-only and must match the exact approved draft',async()=>{
 const root='cmsSpaces/production',id='mail-'+'9'.repeat(32),payload={subject:'Disposable preference fixture',previewText:'',headline:'Fixture',body:'Isolated preference test words.',ctaText:'Read',ctaUrl:'https://dainyelonthemove.com/stories',imageUrl:'',audienceTopic:'tips'};
 const data={version:1,...payload,revision:1,createdAt:serverTimestamp(),updatedAt:serverTimestamp()},path=root+'/mailDrafts/'+id;
 const batch=writeBatch(owner);batch.set(doc(owner,path),data);batch.set(doc(owner,path+'/history/r1'),{version:1,content:data,savedAt:serverTimestamp()});await assertSucceeds(batch.commit());
 await seed(root+'/mailSettings/delivery',{enabled:true});
 const request={version:1,draftId:id,draftRevision:1,payload,action:'schedule',scheduledAt:Timestamp.fromMillis(Date.now()+7200000),status:'queued',createdAt:serverTimestamp(),updatedAt:serverTimestamp()},target=root+'/mailJobs/'+id;
 const noMfa=env.authenticatedContext('preferences-no-mfa',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
 for(const db of [visitor,noMfa]){await assertFails(getDoc(doc(db,path)));await assertFails(setDoc(doc(db,target),request));}
 for(const topic of ['stories','all',1,null])await assertFails(setDoc(doc(owner,target),{...request,payload:{...payload,audienceTopic:topic}}));
 const {audienceTopic,...legacy}=payload;await assertFails(setDoc(doc(owner,target),{...request,payload:legacy}));
 await assertFails(setDoc(doc(owner,target),{...request,payload:{...payload,segmentIds:[1]}}));
 await assertSucceeds(setDoc(doc(owner,target),request));
 await assertFails(updateDoc(doc(owner,target),{payload:{...payload,audienceTopic:'stories'},updatedAt:serverTimestamp()}));
});

test('existing campaign links are private owner requests and cannot forge provider evidence or send mail',async()=>{
  const id='mail-'+'7'.repeat(32),root='cmsSpaces/staging',parent=root+'/mailDrafts/'+id;
  await seed(parent,{revision:3,subject:'ISOLATED LINK FIXTURE'});
  const target=doc(owner,root+'/mailLinks/'+id),request={version:1,draftId:id,draftRevision:3,campaignId:101,revision:1,approvedScheduledAt:Timestamp.fromMillis(Date.now()+7200000),updatedAt:serverTimestamp()};
  await assertFails(setDoc(doc(visitor,root+'/mailLinks/'+id),request));
  await assertFails(setDoc(target,{...request,provider:{state:'sent'}}));
  await assertFails(setDoc(target,{...request,draftRevision:2}));
  await assertSucceeds(setDoc(target,request));
  await assertSucceeds(getDoc(target));
  await assertFails(deleteDoc(doc(owner,parent)));
  await assertFails(getDoc(doc(visitor,root+'/mailLinks/'+id)));
  await assertFails(updateDoc(target,{revision:3,updatedAt:serverTimestamp()}));
  await assertSucceeds(updateDoc(target,{revision:2,updatedAt:serverTimestamp()}));
  await assertFails(setDoc(doc(owner,root+'/mailJobs/'+id),{status:'queued'}));
  const event=root+'/mailJobs/'+id+'/providerHistory/fixture';
  await seed(event,{state:'scheduled',at:'2026-11-12T16:00:00Z'});
  await assertSucceeds(getDocs(query(collection(owner,root+'/mailJobs/'+id+'/providerHistory'),limit(20))));
  await assertFails(getDoc(doc(visitor,event)));
  await assertFails(setDoc(doc(owner,event),{state:'sent'}));
  await assertFails(deleteDoc(doc(owner,event)));
  const withoutMfa=env.authenticatedContext('fixture-link-no-mfa',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
  await assertFails(getDoc(doc(withoutMfa,event)));
  await seed(root+'/mailJobs/'+id,{status:'sent',campaignId:101,provider:{sentAt:'2026-11-12T16:00:00Z'}});
  await assertFails(updateDoc(target,{revision:3,updatedAt:serverTimestamp()}));
  await assertFails(deleteDoc(doc(owner,parent)));
});

test('a provider handoff cannot be cancelled or deleted through a queued-calendar action',async()=>{
  const id='mail-'+'8'.repeat(32),root='cmsSpaces/production';
  await seed(root+'/mailDrafts/'+id,{revision:1});
  await seed(root+'/mailJobs/'+id,{status:'queued',campaignId:101,phase:'dispatch-attempted'});
  await assertFails(updateDoc(doc(owner,root+'/mailJobs/'+id),{status:'cancelled',updatedAt:serverTimestamp()}));
  await assertFails(deleteDoc(doc(owner,root+'/mailDrafts/'+id)));
  await assertFails(updateDoc(doc(owner,root+'/mailJobs/'+id),{provider:{state:'sent'},updatedAt:serverTimestamp()}));
});

test('the calendar can load any month by confirmed provider time with exact Amsterdam boundaries',async()=>{
  const root='cmsSpaces/production/mailJobs';
  for(const [suffix,at] of [['a','2026-10-31T23:00:00+00:00'],['b','2026-11-30T22:59:59+00:00'],['c','2026-11-30T23:00:00+00:00']])await seed(root+'/mail-'+suffix.repeat(32),{provider:{calendarAt:at}});
  const monthly=db=>query(collection(db,root),where('provider.calendarAt','>=','2026-10-31T23:00:00+00:00'),where('provider.calendarAt','<','2026-11-30T23:00:00+00:00'),orderBy('provider.calendarAt','desc'),limit(100));
  const saved=await assertSucceeds(getDocs(monthly(owner)));
  assert.equal(saved.size,2);assert.deepEqual(saved.docs.map(row=>row.id),['mail-'+'b'.repeat(32),'mail-'+'a'.repeat(32)]);
  await assertFails(getDocs(monthly(visitor)));
});

// Only this disposable emulator receives location fixtures; never the cloud database.
const sharedVisit = (revision=1, countryCode='PE', visits={PE:[new Date().getUTCFullYear()]}) => ({version:2,revision,city:'',country:countryCode==='PE'?'Peru':'Curaçao',countryCode,visits,updatedAt:serverTimestamp()});
test('shared country and visited years save atomically in isolated staging storage',async()=>{
  const path=doc(owner,'siteStatus/staging');
  await assertSucceeds(runTransaction(owner,async tx=>{const prior=await tx.get(path);assert.equal(prior.exists(),false);tx.set(path,sharedVisit());}));
  assert.equal((await getDoc(doc(visitor,'siteStatus/staging'))).data().country,'Peru');
  assert.equal((await getDoc(doc(visitor,'siteStatus/current'))).exists(),false);
  await assertSucceeds(setDoc(path,sharedVisit(2)));
  await assertSucceeds(setDoc(path,sharedVisit(3,'CW',{PE:[new Date().getUTCFullYear()],CW:[new Date().getUTCFullYear()]})));
  await assertSucceeds(setDoc(path,{...sharedVisit(4,'', {PE:[new Date().getUTCFullYear()],CW:[new Date().getUTCFullYear()]}),city:'',country:''}));
  assert.equal((await getDoc(path)).data().country,'');
  await assertFails(deleteDoc(path));
  await assertFails(setDoc(path,{city:'Old client',country:'Peru',updatedAt:serverTimestamp()}));
});
test('automatic atlas logging adds one country and preserves the independently shared location and date', async()=>{
  const path='siteStatus/staging', ref=doc(owner,path), year=new Date().getUTCFullYear();
  const stamp=Timestamp.fromMillis(Date.now()-86400000);
  const id='PE-20261029', stops={[id]:{countryCode:'PE',date:Timestamp.fromMillis(0)}};
  const previous={...sharedVisit(1,'PE',{PE:[year-1]}),city:'Broad place',updatedAt:stamp,stops,lastStopId:id};
  await seed(path,previous);
  const next={...previous,revision:2,lastVisitCode:'CO',visits:{PE:[year-1],CO:[year]}};
  await assertFails(setDoc(doc(visitor,path),next));
  for(const change of [{city:'Different place'},{lastStopId:''},{updatedAt:serverTimestamp()},
    {lastVisitCode:'XX'},{visits:{PE:[year-1],CO:[year],CW:[year]}},{visits:{PE:[year-1],CO:[year-1]}},{latitude:0}]){
    await assertFails(setDoc(ref,{...next,...change}));
  }
  await assertSucceeds(setDoc(ref,next));
  const current=(await getDoc(ref)).data();
  assert.equal(current.city,'Broad place'); assert.equal(current.country,'Peru');
  assert.equal(current.updatedAt.toMillis(),stamp.toMillis());
  assert.deepEqual(current.visits,{PE:[year-1],CO:[year]});
});
test('an initial atlas-only visit does not create a public current location',async()=>{
  const year=new Date().getUTCFullYear(), ref=doc(owner,'siteStatus/staging');
  const initial={...sharedVisit(1,'',{CO:[year]}),country:'',lastVisitCode:'CO'};
  await assertSucceeds(setDoc(ref,initial));
  assert.equal((await getDoc(ref)).data().country,'');
});
test('only verified owner with second factor can append a valid current-year country',async()=>{
  await assertFails(setDoc(doc(visitor,'siteStatus/staging'),sharedVisit()));
  const singleFactor=env.authenticatedContext('owner-without-totp',{email:ownerEmail,email_verified:true,firebase:{sign_in_provider:'google.com'}}).firestore();
  await assertFails(setDoc(doc(singleFactor,'siteStatus/staging'),sharedVisit()));
  const year=new Date().getUTCFullYear(),ref=doc(owner,'siteStatus/staging');
  for(const change of [{revision:2},{countryCode:'XX',visits:{XX:[year]}},{visits:{PE:[year-1]}},{visits:{PE:[year,year]}},{visits:{PE:[year],CW:[year]}},{visits:{PE:['invalid']}},{latitude:0},{updatedAt:Timestamp.now()}])await assertFails(setDoc(ref,{...sharedVisit(),...change}));
  await assertFails(setDoc(doc(owner,'siteStatus/unrecognised'),sharedVisit()));
  await assertFails(getDocs(collection(visitor,'siteStatus')));
});
test('migration preserves prior years and rejects lost or rewritten history',async()=>{
  const year=new Date().getUTCFullYear(),ref=doc(owner,'siteStatus/current');
  await assertSucceeds(setDoc(ref,{city:'Legacy broad city',country:'Peru',updatedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(ref,sharedVisit()));
  for(const visits of [{CW:[year]},{PE:[year],CW:[year-1]},{PE:[year-1],CW:[year]}])await assertFails(setDoc(ref,sharedVisit(2,'CW',visits)));
  await seed('siteStatus/current',{...sharedVisit(1,'PE',{PE:[year-1]}),updatedAt:Timestamp.now()});
  await assertSucceeds(setDoc(ref,sharedVisit(2,'PE',{PE:[year-1,year]})));
  await assertFails(setDoc(ref,sharedVisit(2)));
});

test('manual exact publication completes the existing reviewed schedule without breaking its mail revision',async()=>{
  const data={...draft(),photoIds:[],photoPlacements:[],heroPhotoId:'',heroLayout:'split',heroPosition:'center',storyLabel:'',tripPeriod:''};
  await saveDraft(data);const content=schedulePayload(data),path='cmsSpaces/staging/';
  const plan={version:1,entryId,draftRevision:1,payload:content,scheduledAt:Timestamp.fromMillis(Date.now()+3600000),status:'queued',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
  await assertSucceeds(setDoc(doc(owner,path+'entrySchedules/'+entryId),plan));
  await assertFails(updateDoc(doc(owner,path+'entrySchedules/'+entryId),{status:'published',updatedAt:serverTimestamp()}));
  const batch=writeBatch(owner);
  batch.set(doc(owner,path+'published/'+entryId),{...content,publishedAt:serverTimestamp(),updatedAt:serverTimestamp()});
  batch.update(doc(owner,path+'entrySchedules/'+entryId),{status:'published',updatedAt:serverTimestamp()});
  await assertSucceeds(batch.commit());
  const saved=(await getDoc(doc(owner,path+'entrySchedules/'+entryId))).data();assert.equal(saved.draftRevision,1);assert.equal(saved.status,'published');
});


test('owner can remove exactly one accidental automatic visit without rewriting remaining history',async()=>{
  const year=new Date().getUTCFullYear(),ref=doc(owner,'siteStatus/staging');
  await seed('siteStatus/staging',{...sharedVisit(1,'PE',{PE:[year],CW:[year]}),updatedAt:Timestamp.now()});
  await assertFails(setDoc(ref,{...sharedVisit(2,'PE',{}),city:'',country:'',countryCode:''}));
  await assertFails(setDoc(ref,sharedVisit(2,'PE',{CW:[year]})));
  await assertSucceeds(setDoc(ref,{...sharedVisit(2,'', {CW:[year]}),country:'',city:''}));
  assert.deepEqual((await getDoc(ref)).data().visits,{CW:[year]});
});
test('dated trip updates are owner controlled, bounded, preserve previous stops and never accept GPS/private fields',async()=>{
  const ref=doc(owner,'siteStatus/staging'),id='PE-20261029',stops={[id]:{countryCode:'PE',date:Timestamp.fromDate(new Date('2026-10-29T00:00:00Z'))}};
  await assertSucceeds(setDoc(ref,{...sharedVisit(),stops,lastStopId:id}));
  await assertFails(setDoc(ref,{...sharedVisit(2),stops:{...stops,[id]:{...stops[id],latitude:0}},lastStopId:id}));
  await assertFails(setDoc(ref,{...sharedVisit(2),stops:{...stops,[id]:{...stops[id],date:Timestamp.fromMillis(Date.now()+86400000)}},lastStopId:id}));
  await assertSucceeds(setDoc(ref,{...sharedVisit(2),stops:{},lastStopId:id}));
  assert.equal(Object.keys((await getDoc(ref)).data().stops).length,0);
});
test('publication change marker and technical receipts are private and cannot be forged by visitors',async()=>{
  const marker=doc(owner,'cmsSpaces/staging/siteChanges/current');
  await assertSucceeds(setDoc(marker,{version:1,updatedAt:serverTimestamp()}));
  await assertFails(getDoc(doc(visitor,marker.path)));
  await assertFails(setDoc(doc(visitor,marker.path),{version:1,updatedAt:serverTimestamp()}));
  const path='adminOperations/staging/publicationJobs/'+entryId;
  await seed(path,{version:1,state:'published',attempts:1});
  await assertSucceeds(getDoc(doc(owner,path)));await assertFails(getDoc(doc(visitor,path)));await assertFails(setDoc(doc(owner,path),{state:'published'}));
});
test('public verification evidence is owner-readable but cannot be forged, and page publication marks the copy for refresh atomically',async()=>{
 const evidence='adminOperations/staging/status/publicReading';await seed(evidence,{version:1,source:'public-cdn',entries:{},pages:{}});
 await assertSucceeds(getDoc(doc(owner,evidence)));await assertFails(getDoc(doc(visitor,evidence)));await assertFails(setDoc(doc(owner,evidence),{version:1,state:'complete'}));
 const id='about-'+'d'.repeat(16),parent=doc(owner,'websiteSpaces/staging/drafts/'+id),content={version:1,pageId:'about',values:{f00:'ISOLATED page text'},photoIds:[],revision:1,updatedAt:serverTimestamp()},draft={...content,createdAt:serverTimestamp()};
 const batch=writeBatch(owner);batch.set(parent,draft);batch.set(doc(parent,'history/r1'),{version:1,content:draft,savedAt:serverTimestamp()});batch.set(doc(owner,'websiteSpaces/staging/published/'+id),{...content,publishedAt:serverTimestamp()});batch.set(doc(owner,'cmsSpaces/staging/siteChanges/current'),{version:1,updatedAt:serverTimestamp()});await assertSucceeds(batch.commit());
 const restore=writeBatch(owner);restore.delete(doc(owner,'websiteSpaces/staging/published/'+id));restore.set(doc(owner,'cmsSpaces/staging/siteChanges/current'),{version:1,updatedAt:serverTimestamp()});await assertSucceeds(restore.commit());await assertSucceeds(getDoc(parent));
});
