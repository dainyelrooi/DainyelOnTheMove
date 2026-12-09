// The same reading and photo conventions as the hand-authored journals,
// scoped to a replaceable entry so live corrections do not leak listeners.
import {element} from './publishing-model.js';
import {initStoryPhotoNotebooks} from './story-photo-notebook.js';

export function initPublishingReader(root,{preview=false}={}){
  const controller=new AbortController(),options={signal:controller.signal},toc=root.querySelector('[data-cms-toc]');
  const stopMedia=initPublishingMedia(root);
  if(!toc||!root.querySelector('h1')||!root.querySelector('[data-reading-body]'))return()=>{controller.abort();stopMedia();};
  const pairs=[...toc.querySelectorAll('a')].map(link=>({link,chapter:root.querySelector('#'+CSS.escape(link.hash.slice(1)))})).filter(pair=>pair.chapter),links=pairs.map(pair=>pair.link),chapters=pairs.map(pair=>pair.chapter),small=matchMedia('(max-width:900px)');
  const scrollHost=preview?root.closest('dialog'):window;
  const toggle=element('button','In this story · show chapters','toc-toggle');toggle.type='button';toggle.setAttribute('aria-expanded','false');toc.id=root.querySelector('h1').id+'-toc';toggle.setAttribute('aria-controls',toc.id);toc.before(toggle);
  const isSmall=()=>small.matches||root.classList.contains('cms-preview-phone');
  const collapse=()=>toc.dataset.collapsed=String(isSmall()&&toggle.getAttribute('aria-expanded')==='false');
  toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'In this story · hide chapters':'In this story · show chapters';collapse();},options);small.addEventListener('change',collapse,options);collapse();
  const chapterStatus=element('p',undefined,'story-chapter-status');chapterStatus.dataset.readingTocStatus='';root.querySelector('.masthead-copy').append(chapterStatus);
  const body=root.querySelector('[data-reading-body]'),bar=preview?scrollHost.querySelector('[data-cms-progress]'):null;
  let frame=0;
  function update(){
    frame=0;const top=preview?scrollHost.getBoundingClientRect().top+90:180;let current=0;
    chapters.forEach((chapter,index)=>{if(chapter.getBoundingClientRect().top<=top)current=index;});
    links.forEach((link,index)=>{if(index===current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});chapterStatus.textContent='Chapter '+(current+1)+' of '+chapters.length+' · '+(links[current]?.textContent||'');
    if(bar){const bounds=body.getBoundingClientRect(),host=scrollHost.getBoundingClientRect(),fraction=Math.max(0,Math.min(1,(host.top+90-bounds.top)/Math.max(1,bounds.height-scrollHost.clientHeight+140)));bar.style.transform='scaleX('+fraction+')';}
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
  scrollHost.addEventListener('scroll',schedule,{...options,passive:true});window.addEventListener('resize',schedule,options);
  root.querySelectorAll('.reading-rail a').forEach(link=>link.addEventListener('click',event=>{const target=root.querySelector('#'+CSS.escape(link.hash.slice(1)));if(!target)return;if(preview){event.preventDefault();target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});}requestAnimationFrame(()=>{const heading=target.querySelector('h2')||target;heading.tabIndex=-1;heading.focus({preventScroll:true});});if(isSmall()){toggle.setAttribute('aria-expanded','false');collapse();}},options));
  root.addEventListener('cms:preview-size',()=>{collapse();schedule();},options);
  const resize=new ResizeObserver(schedule);resize.observe(body);update();
  const stopPhotos=initReadingPhotoGalleries(root,{preview,onLayout:schedule});
  if(!preview)window.dispatchEvent(new Event('site:article-rendered'));
  return ()=>{controller.abort();resize.disconnect();cancelAnimationFrame(frame);stopPhotos();stopMedia();};
}

// CMS articles can be replaced after the page's global video driver has loaded.
// Keep their playback scoped to this reader and release every listener/observer.
export function initPublishingMedia(root){
  const controller=new AbortController(),options={signal:controller.signal},reduce=matchMedia('(prefers-reduced-motion:reduce)'),records=new Map();let stopped=false;
  const pause=video=>{video.pause();video.classList.remove('is-playing');};
  const allowed=state=>!stopped&&state.inView&&!document.hidden&&(!state.hero||!reduce.matches);
  function hydrate(video,state){
    if(state.hydrated)return;state.hydrated=true;video.src=video.dataset.src;video.preload='none';video.load();
  }
  function play(video,state){
    if(!allowed(state))return;hydrate(video,state);
    const result=video.play();result?.catch(()=>{video.classList.remove('is-playing');if(state.button)state.button.hidden=false;});
  }
  function startHero(video,state){
    if(!state.hero||!allowed(state)||state.waiting)return;
    // Paint the still image before assigning a clip URL. Re-check visibility and
    // motion preference after that paint, so deferred work never starts hidden.
    const poster=video.parentElement.querySelector('img');state.waiting=true;
    const ready=()=>{if(stopped)return;state.frame=requestAnimationFrame(()=>{state.frame=0;state.waiting=false;play(video,state);});};
    if(poster&&!poster.complete){poster.addEventListener('load',ready,{...options,once:true});poster.addEventListener('error',ready,{...options,once:true});}else ready();
  }
  const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    for(const entry of entries){const video=entry.target,state=records.get(video);state.inView=entry.isIntersecting&&entry.intersectionRatio>=.15;if(state.inView)startHero(video,state);else pause(video);}
  },{threshold:[0,.15]}):null;
  for(const video of root.querySelectorAll('video[data-cms-media]')){
    if(!/^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.mp4$/.test(video.dataset.src||''))continue;
    const state={hero:video.dataset.cmsMedia==='hero',inView:false,hydrated:false,waiting:false,frame:0,button:video.parentElement.querySelector('[data-cms-film-start]')};records.set(video,state);
    video.preload='none';video.playsInline=true;
    if(state.hero){video.muted=true;video.defaultMuted=true;video.loop=true;}
    else if(state.button){
      video.controls=false;
      state.button.addEventListener('click',()=>{if(stopped)return;state.inView=true;hydrate(video,state);video.controls=true;play(video,state);},options);
    }
    video.addEventListener('playing',()=>{if(!allowed(state)){pause(video);return;}video.classList.add('is-playing');if(state.button)state.button.hidden=true;},options);
    video.addEventListener('pause',()=>video.classList.remove('is-playing'),options);
    video.addEventListener('error',()=>{video.classList.remove('is-playing');if(state.button){state.button.hidden=false;state.button.textContent='Try film again';state.hydrated=false;}},options);
    observer?.observe(video);
  }
  const refresh=()=>records.forEach((state,video)=>{if(!allowed(state))pause(video);else startHero(video,state);});
  document.addEventListener('visibilitychange',refresh,options);reduce.addEventListener('change',refresh,options);
  return()=>{stopped=true;controller.abort();observer?.disconnect();records.forEach((state,video)=>{cancelAnimationFrame(state.frame);pause(video);if(state.hero&&state.hydrated){video.removeAttribute('src');video.load();}});};
}

// The same photo controls can also serve a notebook on an overview page.
// Chapters and reading progress are deliberately not created for that page.
export function initReadingPhotoGalleries(root,{preview=false,onLayout=()=>{}}={}){
  const controller=new AbortController(),options={signal:controller.signal};
  let dialog,active,position=0,previousFocus,previousOverflow;
  const galleries=new Map();
  function close(){if(!dialog?.open)return;dialog.close();if(!preview)document.body.style.overflow=previousOverflow||'';active=null;const focus=previousFocus;requestAnimationFrame(()=>{if(focus?.isConnected)focus.focus({preventScroll:true});});}
  function show(){const gallery=galleries.get(active);if(!gallery)return;const photo=gallery.photos[position];gallery.select(position);previousFocus=photo.button;dialog.querySelector('img').src=photo.image.src;dialog.querySelector('img').alt=photo.image.alt;dialog.querySelector('figcaption').textContent=photo.caption+' · '+(position+1)+' / '+gallery.photos.length;dialog.querySelector('[data-photo-controls]').hidden=gallery.photos.length<2;}
  function route(){const match=location.hash.match(/^#(photos-[a-zA-Z0-9_-]+)-(\d+)$/);if(!match||!galleries.has(match[1])){close();return;}const index=Number(match[2])-1;if(index<0||index>=galleries.get(match[1]).photos.length){close();return;}open(match[1],index);}
  function move(delta){const gallery=galleries.get(active);position=(position+delta+gallery.photos.length)%gallery.photos.length;if(!preview)history.replaceState(history.state,'','#'+active+'-'+(position+1));show();}
  function open(id,index){
    active=id;position=index;
    if(!dialog){
      dialog=element('dialog',undefined,'photo-viewer cms-photo-viewer');dialog.setAttribute('aria-label','Travel photographs');
      const head=element('div',undefined,'photo-viewer-bar'),closeButton=element('button','×','photo-close');closeButton.type='button';closeButton.setAttribute('aria-label','Close photo gallery');head.append(element('h2','Through my lens'),closeButton);
      const figure=element('figure',undefined,'photo-viewer-figure'),image=element('img'),caption=element('figcaption');image.decoding='async';figure.append(image,caption);
      const controls=element('div',undefined,'photo-viewer-controls'),previous=element('button','← Previous'),next=element('button','Next →');previous.type=next.type='button';controls.dataset.photoControls='';controls.append(previous,element('span','Use ← and → to explore'),next);dialog.append(head,figure,controls);document.body.append(dialog);
      const leave=()=>{if(!preview&&history.state?.cmsPhotoEntry)history.back();else{if(!preview)history.replaceState(null,'',location.pathname+location.search);close();}};
      closeButton.addEventListener('click',leave,options);dialog.addEventListener('cancel',event=>{event.preventDefault();leave();},options);dialog.addEventListener('click',event=>{if(event.target===dialog)leave();},options);previous.addEventListener('click',()=>move(-1),options);next.addEventListener('click',()=>move(1),options);
      dialog.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();move(event.key==='Home'?-position:event.key==='End'?galleries.get(active).photos.length-1-position:event.key==='ArrowRight'?1:-1);},options);
      image.addEventListener('error',()=>{caption.textContent='This photograph could not load. Try another photo or close the viewer.';},options);
    }
    if(!dialog.open){previousFocus=document.activeElement;if(!preview){previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';}dialog.showModal();dialog.querySelector('.photo-close').focus();}show();
  }
  function registerGallery(container){
    if(galleries.has('photos-'+container.id))return;
    const figures=[...container.querySelectorAll('figure')],photos=figures.map(figure=>{const image=figure.querySelector('img'),button=element('button',undefined,'photo-open'),hint=element('span','⤢','photo-zoom');button.type='button';button.setAttribute('aria-label','Enlarge photo: '+image.alt);hint.setAttribute('aria-hidden','true');image.before(button);button.append(image,hint);return {image,button,caption:figure.querySelector('figcaption').textContent};}),id='photos-'+container.id;let current=0;
    function select(index){const focused=figures[current]?.contains(document.activeElement);current=(index+photos.length)%photos.length;const image=photos[current].image;if(image.dataset.albumSrc&&!image.getAttribute('src'))image.src=image.dataset.albumSrc;figures.forEach((figure,n)=>figure.hidden=n!==current);const count=container.querySelector('.slideshow-counter');if(count)count.textContent=(current+1)+' / '+photos.length;if(focused)photos[current].button.focus({preventScroll:true});}
    galleries.set(id,{photos,select});container.classList.add('slideshow-ready');container.setAttribute('role','region');container.setAttribute('aria-roledescription','carousel');if(!container.hasAttribute('aria-label'))container.setAttribute('aria-label','Photographs from '+container.closest('section').querySelector('h2,h3').textContent);
    if(photos.length>1){const controls=element('div',undefined,'slideshow-controls'),previous=element('button','←'),next=element('button','→'),count=element('span',undefined,'slideshow-counter');previous.type=next.type='button';previous.setAttribute('aria-label','Previous photo');next.setAttribute('aria-label','Next photo');count.setAttribute('aria-live','polite');controls.append(previous,count,next);container.append(controls);previous.addEventListener('click',()=>select(current-1),options);next.addEventListener('click',()=>select(current+1),options);}
    photos.forEach((photo,index)=>photo.button.addEventListener('click',()=>{if(preview)open(id,index);else{history.pushState({cmsPhotoEntry:true},'','#'+id+'-'+(index+1));route();}},options));
    container.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey)return;event.preventDefault();select(event.key==='Home'?0:event.key==='End'?photos.length-1:current+(event.key==='ArrowRight'?1:-1));},options);select(0);
  }
  root.querySelectorAll('.cms-gallery').forEach(registerGallery);
  if(!preview)initStoryPhotoNotebooks(root,{signal:controller.signal,onGallery:registerGallery,onReady:()=>{route();onLayout();}});
  if(!preview){window.addEventListener('hashchange',route,options);window.addEventListener('popstate',route,options);route();if(location.hash&&!location.hash.startsWith('#photos-'))root.querySelector('#'+CSS.escape(location.hash.slice(1)))?.scrollIntoView({block:'start'});}
  return ()=>{controller.abort();close();dialog?.remove();};
}
