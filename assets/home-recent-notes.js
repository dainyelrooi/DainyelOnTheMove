import {catalogEntry,catalogFresh,readPublishedCatalog} from './published-catalog.js';

export function recentHomeNotes(entries,now=Date.now()) {
  const seen=new Set();
  return (entries||[]).map(catalogEntry)
    .filter(entry=>entry?.kind==='field-note'&&Date.parse(entry.publishedAt)<=now)
    .sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)||a.id.localeCompare(b.id))
    .filter(entry=>{if(seen.has(entry.id))return false;seen.add(entry.id);return true;}).slice(0,3);
}

export function homeNoteCard(entry) {
  const node=(tag,text,classes)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(classes)n.className=classes;return n;};
  const card=node('article',null,'note');card.setAttribute('data-home-note-id',entry.id);
  if(entry.coverPhoto){
    const image=node('img');image.src=entry.coverPhoto.src;image.alt=entry.coverPhoto.alt;
    image.width=640;image.height=420;image.loading='lazy';image.decoding='async';card.append(image);
  }
  const copy=node('div',null,'note-copy'),meta=node('span',entry.place||'Field Note','note-meta');
  const heading=node('h3'),title=node('a',entry.title);title.href='/entry/'+entry.id;heading.append(title);
  const date=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Amsterdam'}).format(new Date(entry.publishedAt));
  const time=node('time','Published '+date,'home-note-date');time.setAttribute('datetime',entry.publishedAt);
  const link=node('a','Read Field Note →','text-link');link.href=title.href;
  copy.append(meta,heading,time,node('p',entry.excerpt),link);card.append(copy);return card;
}

export function homeNotesEmpty() {
  const message=document.createElement('p');message.setAttribute('role','status');
  const link=document.createElement('a');link.href='/stories#field-notes';link.className='text-link';link.textContent='Explore the latest Field Notes →';message.append(link);return message;
}

export function initHomeRecentNotes() {
  const root=document.querySelector('[data-home-recent-notes]');if(!root||root.dataset.ready)return;
  root.dataset.ready='true';let generatedAt=root.dataset.notesGeneratedAt,expiry,revision=0,away=false;
  function clear(){root.replaceChildren(homeNotesEmpty());}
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
      const notes=recentHomeNotes(value.entries,Math.min(Date.now(),Date.parse(value.generatedAt)));
      generatedAt=value.generatedAt;root.dataset.notesGeneratedAt=generatedAt;
      root.replaceChildren(...(notes.length?notes.map(homeNoteCard):[homeNotesEmpty()]));expire();
    }catch{/* Keep only a fresh, already-public initial copy through an outage. */}
  }
  expire();refresh();
  document.addEventListener('visibilitychange',()=>{expire();if(!document.hidden&&!away)refresh();});
  window.addEventListener('pagehide',()=>{away=true;++revision;clearTimeout(expiry);});
  window.addEventListener('pageshow',event=>{if(event.persisted){away=false;expire();refresh();}});
}
if(typeof document!=='undefined'&&typeof document.querySelector==='function')initHomeRecentNotes();
