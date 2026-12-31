// Isolated replay of already-public content. No database, provider or mail writes.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {renderEntries} from '../tools/render-public-entries.mjs';
import {recentHomeNotes} from '../../assets/home-recent-notes.js';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL('../../',import.meta.url);
if(!process.env.HOME_PUBLIC_CATALOGUE)throw Error('Provide an already-public catalogue replay file');
const replay=JSON.parse(await readFile(process.env.HOME_PUBLIC_CATALOGUE,'utf8'));
const expected=recentHomeNotes(replay.entries).map(row=>row.id);assert.equal(expected.length,3);
const videos=JSON.parse(await readFile(new URL('data/youtube-videos.json',root),'utf8'));
const filmIds=videos.videos.filter(row=>row.kind==='film').sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).slice(0,3).map(row=>row.videoId);
let active,legacyJournalReads=0;
const photos=new Set(replay.entries.map(row=>row.coverPhoto?.src).filter(Boolean));
const source=await readFile(new URL('index.html',root),'utf8');
const server=createServer(async(req,res)=>{try{
 const path=new URL(req.url,'http://fixture').pathname;
 if(path==='/'){
  let html=source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
  const rendered=renderEntries({space:'production',generatedAt:active.generatedAt,entries:[],summaries:replay.entries},'<main></main>');
  html=html.replace(/<!-- notes-home:start -->[\s\S]*?<!-- notes-home:end -->/,'<!-- notes-home:start -->'+rendered.homeNotes+'<!-- notes-home:end -->');
  html=html.replace('data-home-recent-notes>','data-home-recent-notes data-notes-generated-at="'+active.generatedAt+'">');
  html=html.replace('</body>','<script src="/assets/site-ui.js"></script><script type="module">import {initCarousels} from "/assets/collection-carousel.js";initCarousels();</script><script type="module" src="/assets/home-recent-notes.js"></script></body>');
  res.setHeader('Content-Type','text/html');res.end(html);return;
 }
 if(path==='/data/public-content/catalog.json'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(active));return;}
 if(path==='/data/journey.json'){legacyJournalReads++;res.writeHead(500).end();return;}
 if(path==='/assets/site-environment.js'){res.setHeader('Content-Type','text/javascript');res.end('export const space="production";');return;}
 if(path==='/assets/home-experience.js'){res.setHeader('Content-Type','text/javascript');res.end('export function initHomeExperience(){}');return;}
 if(photos.has(path)){
  const reply=await fetch('https://dainyelonthemove.com'+path),bytes=Buffer.from(await reply.arrayBuffer());assert.ok(reply.ok&&bytes.length<=144000);
  res.setHeader('Content-Type','image/webp');res.end(bytes);return;
 }
 if(!/^\/assets\/[\w/.-]+\.(?:js|css|jpg|webp|avif|svg|woff2)$/.test(path)||path.includes('..')){res.writeHead(404).end();return;}
 const ext=path.split('.').at(-1),types={js:'text/javascript',css:'text/css',jpg:'image/jpeg',webp:'image/webp',avif:'image/avif',svg:'image/svg+xml',woff2:'font/woff2'};
 res.setHeader('Content-Type',types[ext]);res.end(await readFile(new URL('.'+path,root)));
}catch(error){res.writeHead(500).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
try{for(const width of [1280,390]){
 active={...replay,generatedAt:new Date().toISOString()};
 const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];let external=0;
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>{if(route.request().url().startsWith(base))return route.continue();external++;return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated player</title>'});});
 await page.goto(base+'/');await page.waitForFunction(()=>document.querySelectorAll('[data-home-note-id]').length===3);
 assert.deepEqual(await page.locator('[data-home-note-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.homeNoteId)),expected);
 assert.deepEqual(await page.locator('#films [data-home-latest-film]').evaluateAll(nodes=>nodes.map(n=>n.dataset.homeLatestFilm)),filmIds);
 assert.equal(await page.locator('#youtube-diary .youtube-short-cover').count(),0);
 assert.equal(await page.locator('.youtube-video-panel iframe').count(),0);assert.equal(external,0);
  assert.equal(legacyJournalReads,0);
 for(const image of await page.locator('[data-home-note-id] img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(i=>i.decode());}
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 if(process.env.HOME_SCREENSHOTS){await mkdir(process.env.HOME_SCREENSHOTS,{recursive:true});for(const id of ['journal','films'])await page.locator('#'+id).screenshot({path:process.env.HOME_SCREENSHOTS+'/'+id+'-'+width+'.png'});}
 const film=page.locator('#films [data-home-latest-film]').first();await film.scrollIntoViewIfNeeded();
 const bounds=await film.locator('.youtube-video-image').boundingBox();assert.ok(Math.abs(bounds.width/bounds.height-16/9)<.03);
 await film.click();const panel=page.locator('#youtube-'+filmIds[0]+'.is-open');await panel.locator('[data-load-embed]').click();await panel.locator('iframe').waitFor();assert.match(await panel.locator('iframe').getAttribute('src'),new RegExp('/embed/'+filmIds[0]));await panel.locator('[data-close-panel]').focus();await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.youtube-video-panel iframe'));
 const latest={...replay.entries.find(row=>row.id===expected[0]),id:'entry-'+'f'.repeat(32),title:'ISOLATED new public export fixture',publishedAt:new Date(Date.now()-1000).toISOString()};
 active={...replay,generatedAt:new Date().toISOString(),entries:[latest,...replay.entries]};
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.waitForFunction(id=>document.querySelector('[data-home-note-id]')?.dataset.homeNoteId===id,latest.id);
 assert.equal(await page.locator('[data-home-note-id]').count(),3);
 active={...replay,generatedAt:new Date().toISOString(),entries:replay.entries.filter(row=>row.kind!=='field-note')};
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.waitForFunction(()=>!document.querySelector('[data-home-note-id]'));
 assert.equal(await page.locator('[data-home-recent-notes] a[href="/stories#field-notes"]').isVisible(),true);
 assert.deepEqual(errors,[]);console.log(width+'px: current notes/films, photographs, exact opt-in player, later export and withdrawal passed');await context.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
