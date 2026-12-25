import {catalogEntry,catalogFresh,readPublishedCatalog} from './published-catalog.js';

export function recentHomeStories(entries,now=Date.now()) {
  const seen=new Set();
  return (entries||[]).map(catalogEntry)
    .filter(entry=>entry?.kind==='blog'&&Date.parse(entry.publishedAt)<=now)
    .sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)||a.id.localeCompare(b.id))
    .filter(entry=>{if(seen.has(entry.id))return false;seen.add(entry.id);return true;}).slice(0,3);
}

export function homeStoryCard(entry) {
  const node=(tag,text,classes)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(classes)n.className=classes;return n;};
  const card=node('a',null,'editorial-card');card.href='/entry/'+entry.id;card.setAttribute('data-home-story-id',entry.id);
  const media=node('div',null,'image-wrap');
  if(entry.coverPhoto){
    const image=node('img');image.src=entry.coverPhoto.src;image.alt=entry.coverPhoto.alt;
    image.width=640;image.height=420;image.loading='lazy';image.decoding='async';media.append(image);
  }else media.append(node('span','Travel story','eyebrow'));
  const arrow=node('span','→','card-arrow');arrow.setAttribute('aria-hidden','true');
  card.append(media,node('small',entry.place||'Travel story'),node('h3',entry.title),node('p',entry.excerpt),arrow);
  return card;
}

export function homeStoriesEmpty() {
  const message=document.createElement('p');message.setAttribute('role','status');
  message.textContent='Explore the story archive for the latest journeys.';return message;
}

export function initHomeRecentStories() {
  const root=document.querySelector('[data-home-recent-stories]');if(!root||root.dataset.ready)return;
  root.dataset.ready='true';let generatedAt=root.dataset.recentGeneratedAt,expiry,revision=0,away=false;
  function clear(){root.replaceChildren(homeStoriesEmpty());}
  function expire(){
    clearTimeout(expiry);
    if(!catalogFresh({generatedAt})){clear();return;}
    if(!away&&!document.hidden)expiry=setTimeout(expire,Date.parse(generatedAt)+86400000-Date.now());
  }
  async function refresh(){
    const run=++revision;
    try{
      const value=await readPublishedCatalog({refresh:true});
      if(away||run!==revision||!value||!catalogFresh(value))return;
      if(catalogFresh({generatedAt})&&Date.parse(value.generatedAt)<Date.parse(generatedAt))return;
      const stories=recentHomeStories(value.entries,Math.min(Date.now(),Date.parse(value.generatedAt)));
      generatedAt=value.generatedAt;root.dataset.recentGeneratedAt=generatedAt;
      root.replaceChildren(...(stories.length?stories.map(homeStoryCard):[homeStoriesEmpty()]));expire();
    }catch{/* Keep a fresh approved initial public copy through a failed request. */}
  }
  expire();refresh();
  document.addEventListener('visibilitychange',()=>{expire();if(!document.hidden&&!away)refresh();});
  window.addEventListener('pagehide',()=>{away=true;++revision;clearTimeout(expiry);});
  window.addEventListener('pageshow',event=>{if(event.persisted){away=false;expire();refresh();}});
}
if(typeof document!=='undefined'&&typeof document.querySelector==='function')initHomeRecentStories();
