// Exercise the real rendered cards/router; block all services and media.
import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL('../../',import.meta.url),catalogue=JSON.parse(await readFile(new URL('data/youtube-videos.json',root),'utf8'));
const server=createServer(async(req,res)=>{try{
  const path=new URL(req.url,'http://fixture').pathname;
  if(['/','/videos','/about','/my-kit'].includes(path)){
    let text=await readFile(new URL(path==='/'?'index.html':path.slice(1)+'.html',root),'utf8');
    text=text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
    text=text.replace('</body>','<script src="/assets/site-ui.js"></script><script src="/assets/video-filters.js"></script><script type="module">import {initCarousels} from "/assets/collection-carousel.js";initCarousels();</script></body>');
    res.setHeader('Content-Type','text/html');res.end(text);return;
  }
  if(path==='/assets/home-experience.js'){res.setHeader('Content-Type','text/javascript');res.end('export function initHomeExperience(){}');return;}
  if(!/^\/assets\/[\w/.-]+\.(?:js|css|jpg|webp|avif|svg|woff2)$/.test(path)||path.includes('..')){res.writeHead(404).end();return;}
  const ext=path.split('.').at(-1),types={js:'text/javascript',css:'text/css',jpg:'image/jpeg',webp:'image/webp',avif:'image/avif',svg:'image/svg+xml',woff2:'font/woff2'};
  res.setHeader('Content-Type',types[ext]);res.end(await readFile(new URL('.'+path,root)));
}catch{res.writeHead(404).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
try{
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],connections=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base))return route.continue();connections.push(url);return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated player stub</title>'});});
  await page.goto(base+'/videos');await page.locator('.collection-loop-ready').waitFor();
  const cards=page.locator('#film-library .youtube-video-card');assert.equal(await cards.count(),catalogue.videos.length);
  assert.equal(await page.locator('iframe').count(),0);assert.equal(connections.length,0);
  const latest=page.locator('#film-library a[href="#youtube-'+catalogue.latestFilmId+'"]');await latest.scrollIntoViewIfNeeded();assert.equal(await latest.isVisible(),true);
  await latest.click();const panel=page.locator('#youtube-'+catalogue.latestFilmId);
  await panel.locator('[data-load-embed]').waitFor({state:'visible'});assert.equal(await page.locator('iframe').count(),0);
  assert.equal(await panel.getAttribute('role'),'dialog');
  await panel.locator('[data-load-embed]').click();await panel.locator('iframe').waitFor();
  assert.match(await panel.locator('iframe').getAttribute('src'),new RegExp('/embed/'+catalogue.latestFilmId+'\\?'));
  // An external iframe owns its own keystrokes; return to the dialog control.
  await panel.locator('[data-close-panel]').focus();await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('iframe'));
  await page.locator('#video-filters [data-video-filter="shorts"]').click();
  assert.equal(await page.locator('#film-library .youtube-video-card:not(.video-filtered-out)').count(),catalogue.videos.filter(v=>v.kind==='short').length);
  await page.locator('#video-filters [data-video-filter="films"]').click();
  assert.equal(await page.locator('#film-library .youtube-video-card:not(.video-filtered-out)').count(),catalogue.videos.filter(v=>v.kind==='film').length);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.YOUTUBE_SCREENSHOTS){await mkdir(process.env.YOUTUBE_SCREENSHOTS,{recursive:true});await page.locator('#film-library').screenshot({path:process.env.YOUTUBE_SCREENSHOTS+'/films-'+width+'.png'});}
  await page.goto(base+'/');const home=page.locator('#films [data-home-latest-film]').first();await home.scrollIntoViewIfNeeded();
  assert.equal(await home.getAttribute('href'),'#youtube-'+catalogue.latestFilmId);
  const bounds=await home.locator('.youtube-video-image').boundingBox();assert.ok(Math.abs(bounds.width/bounds.height-16/9)<.03);
  assert.equal(await page.locator('.youtube-video-panel iframe').count(),0);
  if(process.env.YOUTUBE_SCREENSHOTS)await home.screenshot({path:process.env.YOUTUBE_SCREENSHOTS+'/home-youtube-'+width+'.png'});
  await home.click();await page.locator('#youtube-'+catalogue.latestFilmId+'.is-open').waitFor();await page.keyboard.press('Escape');
  await page.goto(base+'/my-kit');assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('.kit-hero').count(),0);
  const kitImages=page.locator('#kit .gear-photo img');assert.equal(await kitImages.count(),7);
  for(const image of await kitImages.all()){await image.scrollIntoViewIfNeeded();await image.evaluate(img=>img.decode());}
  await page.locator('.kit-jump a[href="#kit-sound"]').click();assert.equal(await page.locator('#kit-sound').isVisible(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.YOUTUBE_SCREENSHOTS)await page.screenshot({path:process.env.YOUTUBE_SCREENSHOTS+'/kit-'+width+'.png',fullPage:true});
  await page.goto(base+'/about');const anecdote=page.locator('#about-amazon-moments details');
  assert.equal(await anecdote.getAttribute('open'),null);await anecdote.locator('summary').click();
  assert.match(await anecdote.innerText(),/eight litres/);assert.equal(await anecdote.locator('a').count(),2);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.YOUTUBE_SCREENSHOTS)await page.screenshot({path:process.env.YOUTUBE_SCREENSHOTS+'/about-'+width+'.png',fullPage:true});
  assert.deepEqual(errors,[]);
  console.log(width+'px: actual cards, format filters, exact player ID, explicit consent, Escape cleanup and landscape home passed');await context.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
