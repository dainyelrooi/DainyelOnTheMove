// Isolated browser acceptance: synthetic checklist only; every external request
// is blocked or replaced by the in-memory SDK. Never opens an owner session.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL('../../',import.meta.url);
// Render only the trusted calendar partial, rather than trying to sanitize a
// full authentication page. These fixture sources contain no executable scripts.
const calendarSource=await readFile(new URL('.github/templates/content-calendar.html',root),'utf8');
const createSource=await readFile(new URL('.github/templates/calendar-create-dialog.html',root),'utf8');
const html='<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/admin-desk.css"><link rel="stylesheet" href="/assets/content-calendar.css"></head><body><main class="wrap main"><div id="dashboard" class="dashboard"><nav><a href="#admin-content" data-calendar-nav>Calendar <span data-calendar-badge hidden></span></a></nav>'+calendarSource.replace('{{include:calendar-create-dialog.html}}',createSource)+'</div></main></body></html>';
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://fixture').pathname;if(path==='/admin'){res.setHeader('Content-Type','text/html');res.end(html);return;}if(!/^\/assets\/[a-z0-9-]+\.(?:js|css|svg|woff2)$/.test(path)){res.writeHead(404).end();return;}res.setHeader('Content-Type',path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'image/svg+xml');res.end(await readFile(new URL('.'+path,root)));}catch{res.writeHead(404).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
function sdkFixture(){
 class Timestamp{constructor(date){this.ms=+date;}static fromDate(date){return new Timestamp(date);}toDate(){return new Date(this.ms);}toMillis(){return this.ms;}isEqual(other){return this.ms===other?.ms;}}
 const rows=new Map(),listeners=[],path='calendarSpaces/staging/posts/',ids=[],writes=[];let tick=0;
 const stamp=()=>Timestamp.fromDate(new Date(Date.parse('2026-12-22T21:00:00Z')+(++tick)));
 for(let i=1;i<=57;i++){const id='plan-'+i.toString(16).padStart(32,'0');ids.push(id);rows.set(path+id,{version:1,kind:i%2?'task':'social',title:'ISOLATED checklist '+i,caption:'Private test notes',platforms:i%2?[]:['pinterest'],publishAt:Timestamp.fromDate(new Date(i===56?'2099-01-01T12:00Z':i%3?'2026-12-20T12:00Z':'2026-10-01T12:00Z')),updatedAt:Timestamp.fromDate(new Date('2026-12-19T12:00Z')),createdAt:Timestamp.fromDate(new Date('2026-12-18T12:00Z')),timezone:'Europe/Amsterdam',scheduled:false,published:i===57,remindersEnabled:true});}
 rows.set('cmsSpaces/staging/entrySchedules/entry-'+'c'.repeat(32),{status:'review',payload:{title:'ISOLATED website review'},scheduledAt:Timestamp.fromDate(new Date('2026-12-20T12:00Z'))});
 const doc=(db,...parts)=>parts.join('/'),collection=doc,query=(path,...clauses)=>({path,clauses}),where=(...args)=>args,orderBy=(...args)=>args,limit=(...args)=>args;
 const snapshot=target=>typeof target==='string'?{exists:()=>rows.has(target),data:()=>rows.get(target),metadata:{fromCache:false}}:{docs:[...rows].filter(([key])=>key.startsWith(target.path+'/')).map(([key,data])=>({id:key.split('/').at(-1),data:()=>data})),metadata:{fromCache:false},size:[...rows].filter(([key])=>key.startsWith(target.path+'/')).length};
 function notify(){for(const item of listeners)if(item.active)item.next(snapshot(item.target));}
 function onSnapshot(target,options,next){if(typeof options==='function')next=options;const item={target,next,active:true};listeners.push(item);queueMicrotask(()=>{if(item.active)next(snapshot(target));});return()=>item.active=false;}
 async function runTransaction(db,callback){const pending=[];await callback({get:async target=>snapshot(target),update:(target,patch)=>pending.push({target,patch})});for(const {target,patch} of pending){rows.set(target,{...rows.get(target),...patch});writes.push({target,patch});}notify();}
 const getDoc=async target=>{if(window.fixture.failReadback)throw Error('ISOLATED readback failure');return snapshot(target);},setDoc=async()=>{throw Error('Unexpected fixture write');},serverTimestamp=stamp;
 window.fixture={rows,ids,path,writes,stamp,notify,failReadback:false,protectedBefore:JSON.stringify([...rows].filter(([key])=>!key.startsWith(path)||key.endsWith(ids[55])||key.endsWith(ids[56])))};
 return {Timestamp,doc,collection,query,where,orderBy,limit,onSnapshot,runTransaction,getDoc,setDoc,serverTimestamp};
}
const sdk='const sdk=('+sdkFixture.toString()+')();export const {Timestamp,doc,collection,query,where,orderBy,limit,onSnapshot,runTransaction,getDoc,setDoc,serverTimestamp}=sdk;';
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
try{
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.request().url()==='https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js'?route.fulfill({contentType:'text/javascript',body:sdk}):route.abort());
  async function load(){await page.goto(base+'/admin?fixture='+Date.now()+'#admin-content');await page.evaluate(async()=>{window.calendar=await import('/assets/content-calendar.js');window.calendar.initContentCalendar({});});await page.locator('[data-calendar-total]').filter({hasText:'58'}).waitFor();await page.locator('[data-calendar-complete]').filter({hasText:'55'}).waitFor();}
  const complete=page.locator('[data-calendar-complete]'),confirmation=page.locator('.owner-confirm'),status=page.locator('[data-calendar-complete-status]');
  await load();assert.match(await page.locator('[data-calendar-attention]').innerText(),/^56 items/);
  await complete.click();assert.match(await confirmation.innerText(),/all 55.*across all loaded months/);await confirmation.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await page.evaluate(()=>fixture.writes.length),0);
  if(process.env.CALENDAR_SCREENSHOTS){await mkdir(process.env.CALENDAR_SCREENSHOTS,{recursive:true});await page.locator('.calendar-overview').screenshot({path:process.env.CALENDAR_SCREENSHOTS+'/calendar-'+width+'.png'});}
  await complete.click();await confirmation.getByRole('button',{name:'Confirm',exact:true}).click();await status.filter({hasText:'55 checklist items marked as done'}).waitFor();
  assert.match(await page.locator('[data-calendar-attention]').innerText(),/^1 item needs/);assert.equal(await page.evaluate(()=>fixture.writes.length),55);
  assert.equal(await page.locator('[data-calendar-complete-undo]').evaluate(node=>node===document.activeElement),true);
  assert.equal(await page.evaluate(()=>JSON.stringify([...fixture.rows].filter(([key])=>!key.startsWith(fixture.path)||key.endsWith(fixture.ids[55])||key.endsWith(fixture.ids[56])))===fixture.protectedBefore),true);
  await page.locator('[data-calendar-complete-undo]').click();await confirmation.getByRole('button',{name:'Confirm',exact:true}).click();await status.filter({hasText:'55 checklist items restored'}).waitFor();assert.equal(await page.evaluate(()=>fixture.writes.length),110);
  await complete.click();await page.evaluate(()=>{const key=fixture.path+fixture.ids[0];fixture.rows.set(key,{...fixture.rows.get(key),title:'ISOLATED concurrent edit',updatedAt:fixture.stamp()});fixture.notify();});await confirmation.getByRole('button',{name:'Confirm',exact:true}).click();await status.filter({hasText:'could not be confirmed'}).waitFor();assert.equal(await page.evaluate(()=>fixture.writes.length),110);assert.equal(await complete.isDisabled(),true);assert.equal(await page.locator('[data-calendar-retry]').isVisible(),true);
  await page.locator('[data-calendar-retry]').click();await page.waitForFunction(()=>!document.querySelector('[data-calendar-complete]').disabled);
  await complete.click();await page.evaluate(()=>window.calendar.clearContentCalendar());assert.equal(await confirmation.count(),0);assert.equal(await page.locator('[data-calendar-completion]').isVisible(),false);
  await load();await page.evaluate(()=>fixture.failReadback=true);await complete.click();await confirmation.getByRole('button',{name:'Confirm',exact:true}).click();await status.filter({hasText:'could not be confirmed'}).waitFor();assert.equal(await page.evaluate(()=>fixture.writes.length),55);assert.equal(await page.locator('[data-calendar-retry]').isVisible(),true);assert.equal(await page.locator('[data-calendar-complete-undo]').isVisible(),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);
  console.log(width+'px: 55-item cancel/commit/undo, preserved linked review/future/done records, concurrent edit refusal, reconnect, sign-out and uncertain commit passed');await context.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
