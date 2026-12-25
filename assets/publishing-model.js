// Plain text is the source of truth. HTML supplied in an entry is never executed.
import {atlasHref,photoAlbumFor} from './content-destinations.js';
import {factPhotograph} from './fact-photographs.js';
import {incaPlanning} from './inca-planning-data.js';
import {incaPlanningNote} from './inca-planning-note.js';
export const MAX_PHOTOS=12, MAX_IMAGE_BYTES=140*1024;
export const MAX_STORY_MEDIA=100;
export const kinds={blog:'Travel story','field-note':'Field Note',fact:'Did you know?',tip:'Travel tip'};
export {space} from './site-environment.js';
export const validId=value=>/^entry-[a-f0-9]{32}$/.test(value);
export const mediaId=value=>/^photo-[a-f0-9]{32}$/.test(value);
export const newId=prefix=>prefix+'-'+crypto.randomUUID().replaceAll('-','');
export const entryUrl=id=>'/entry/'+id;
export const presentationFields=['heroPhotoId','heroPosition','heroLayout','storyLabel','tripPeriod'];
export function normaliseEntry(value){return {...value,heroPhotoId:value.heroPhotoId??value.photoIds?.[0]??'',heroPosition:value.heroPosition||'center',heroLayout:value.heroLayout||'split',storyLabel:value.storyLabel||'',tripPeriod:value.tripPeriod||'',photoPlacements:value.photoPlacements??(value.photoIds||[]).map(()=>0)};}
// Shared by the initial HTML renderer and browser: compare all displayed content,
// not just a timestamp, before retaining already-loaded photos and chapter DOM.
export function entryContentKey(value){
  const entry=normaliseEntry(value),date=value=>{try{return new Date(value?.toDate?.()??value).toISOString();}catch{return '';}};
  return JSON.stringify(['kind','title','excerpt','body','place','sources','videoUrl','photoIds','photoPlacements',...presentationFields].map(key=>entry[key]??'').concat([date(entry.publishedAt),date(entry.updatedAt)]));
}
export function chaptersFrom(text){
  const chapters=[{title:'Opening',text:'',index:0}];
  let block=false;for(const line of text.replaceAll('\r\n','\n').split('\n')){if(/^:::(?:fact\s|gallery\b|film\b|hero-film\b)/.test(line))block=true;const heading=!block&&line.match(/^##\s+(.+?)\s*$/);if(heading)chapters.push({title:heading[1],text:'',index:chapters.length});else chapters.at(-1).text+=line+'\n';if(line.trim()===':::')block=false;}
  return chapters;
}
// Directives remain plain text in the existing body field. Only these bounded,
// explicitly validated media objects can become DOM; supplied HTML never can.
export function articleBlocks(text){
  const blocks=[],lines=String(text).replaceAll('\r\n','\n').split('\n');let prose=[];
  const flush=()=>{if(prose.length)blocks.push({type:'text',text:prose.join('\n')});prose=[];};
  for(let i=0;i<lines.length;i++){
    const match=lines[i].match(/^:::(gallery|film|hero-film)([^\n]*)$/)||lines[i].match(/^:::(fact)[ \t]+(.+)$/);
    if(!match){prose.push(lines[i]);continue;}
    flush();const content=[];let closed=false;
    while(++i<lines.length){if(/^:::[ \t]*$/.test(lines[i])){closed=true;break;}content.push(lines[i]);}
    blocks.push({type:match[1],title:match[2].trim(),text:content.join('\n'),closed});
  }
  flush();return blocks;
}
function assetUrl(value,film=false){
  if(typeof value!=='string'||value.length>500)return false;
  try{const u=new URL(value);return u.href===value&&u.origin==='https://dainyelonthemove.com'&&!u.username&&!u.password&&!u.search&&!u.hash
    &&(film?/^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.mp4$/:/^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:webp|jpg|jpeg)$/).test(u.pathname);}catch{return false;}
}
export function storyMedia(block){
  if(!block.closed||block.title)throw Error('Close each media block with ::: and put its JSON on the following line.');
  let value;try{value=JSON.parse(block.text);}catch{throw Error('Use valid JSON inside each media block.');}
  const gallery=block.type==='gallery',items=gallery?value:[value];
  if(!Array.isArray(items)||!items.length||items.length>MAX_STORY_MEDIA)throw Error('Use one to one hundred media items in a gallery.');
  for(const item of items){
    if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).some(key=>!(gallery?['src','alt','width','height']:block.type==='hero-film'?['src','poster','staticPoster','alt','width','height']:['src','poster','alt','width','height']).includes(key))
      ||!assetUrl(item.src,!gallery)||typeof item.alt!=='string'||!item.alt.trim()||item.alt.length>400
      ||!['width','height'].every(key=>Number.isInteger(item[key])&&item[key]>0&&item[key]<=20000)
      ||(!gallery&&(!assetUrl(item.poster)||(item.staticPoster!==undefined&&!assetUrl(item.staticPoster)))))throw Error('Media needs a canonical HTTPS website asset, description and valid dimensions; films also need a poster.');
  }
  return gallery?items:value;
}
export function readingMinutes(entry){const prose=articleBlocks(entry.body).filter(block=>['text','fact'].includes(block.type)).map(block=>[block.type==='fact'?block.title:'',block.text].join(' ')).join(' '),text=[entry.excerpt,prose].join(' ').replace(/https:\/\/\S+/g,'').replace(/[:*#[\]()>_-]/g,' ');return Math.max(1,Math.ceil((text.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu)||[]).length/200));}
export function element(tag,text,className){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e;}
export function safeLink(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}
export function validateEntry(value,{complete=true}={}){
  value=normaliseEntry(value);
  if(!kinds[value.kind])throw Error('Choose an entry type.');
  for(const [key,min,max] of [['title',1,140],['excerpt',10,320],['body',10,60000],['place',0,100],['sources',0,3000],['videoUrl',0,500]])if(typeof value[key]!=='string'||value[key].trim().length<(complete?min:0)||value[key].length>max)throw Error('Check the '+key+' field and its length.');
  if(!Array.isArray(value.photoIds)||value.photoIds.length>MAX_PHOTOS||value.photoIds.some(id=>!mediaId(id))||new Set(value.photoIds).size!==value.photoIds.length)throw Error('Choose up to twelve different photos.');
  if(complete&&value.videoUrl){const u=new URL(value.videoUrl);if(!safeLink(value.videoUrl)||!['www.youtube.com','youtube.com','youtu.be','vimeo.com','www.vimeo.com'].includes(u.hostname))throw Error('Use a YouTube or Vimeo video link.');}
  if(complete&&value.sources.split('\n').filter(Boolean).some(url=>!safeLink(url.trim())))throw Error('Put one complete HTTPS source link on each line.');
  if(!['split','wide'].includes(value.heroLayout)||!['top','center','bottom'].includes(value.heroPosition))throw Error('Choose a banner layout and crop.');
  if(typeof value.heroPhotoId!=='string'||value.heroPhotoId&&!value.photoIds.includes(value.heroPhotoId))throw Error('Choose a banner from this entry’s photographs.');
  for(const [key,max] of [['storyLabel',120],['tripPeriod',80]])if(typeof value[key]!=='string'||value[key].length>max)throw Error('Check the '+key+' field.');
  if(!Array.isArray(value.photoPlacements)||value.photoPlacements.length!==value.photoIds.length||value.photoPlacements.some(n=>!Number.isInteger(n)||n< -1||n>24))throw Error('Choose where each photograph appears.');
  const chapters=chaptersFrom(value.body);
  if(complete&&(chapters.length>25||chapters.some(c=>c.title.length>140)))throw Error('Use up to 24 chapters, with headings no longer than 140 characters.');
  if(complete&&value.photoPlacements.some(n=>n>=chapters.length))throw Error('A photo refers to a removed chapter. Choose a new position for that photo.');
  let mediaCount=0,heroCount=0;
  for(const block of articleBlocks(value.body).filter(block=>['gallery','film','hero-film'].includes(block.type))){const media=storyMedia(block);mediaCount+=Array.isArray(media)?media.length:1;if(block.type==='hero-film')heroCount++;}
  if(mediaCount>MAX_STORY_MEDIA||heroCount>1)throw Error('Use up to one hundred story media items and one moving header.');
  if(complete)for(const block of value.body.matchAll(/^:::fact\s+(.+)\n([\s\S]*?)\n:::$/gm)){if(!block[2].match(/^Source:\s*(https:\/\/\S+)\s*$/m)||!safeLink(block[2].match(/^Source:\s*(https:\/\/\S+)\s*$/m)[1]))throw Error('Add a complete HTTPS source to each fact card.');}
  return value;
}
function inline(parent,text){
  // Bounded plain-text explanations: [[word|meaning]]. Never interpret HTML
  // or URLs in a definition. Native popovers provide Escape/light dismissal.
  const pattern=/\[\[([^\]\n|]{1,80})\|([^\]\n]{1,600})\]\]|\[([^\]\n]{1,180})\]\((https:\/\/[^\s)]+)\)|\*\*([^*\n]+)\*\*/g;let start=0;
  for(const match of text.matchAll(pattern)){
    parent.append(document.createTextNode(text.slice(start,match.index)));
    if(match[1]){
      const term=element('span',undefined,'cms-term'),button=element('button',match[1],'cms-term-trigger'),note=element('span',undefined,'cms-term-note'),close=element('button','Close','cms-term-close');
      note.id=newId('term');note.setAttribute('popover','auto');note.setAttribute('role','note');
      button.setAttribute('type','button');button.setAttribute('popovertarget',note.id);button.setAttribute('aria-details',note.id);button.setAttribute('title',match[2]);
      close.setAttribute('type','button');close.setAttribute('popovertarget',note.id);close.setAttribute('popovertargetaction','hide');close.setAttribute('aria-label','Close explanation');
      note.append(element('strong',match[1]),element('span',match[2],'cms-term-definition'),close);term.append(button,note);parent.append(term);
    }else if(match[5])parent.append(element('strong',match[5]));
    else{const href=safeLink(match[4]);if(href){const a=element('a',match[3]);a.href=href;a.target='_blank';a.rel='noopener noreferrer';parent.append(a);}else parent.append(document.createTextNode(match[0]));}
    start=match.index+match[0].length;
  }
  parent.append(document.createTextNode(text.slice(start)));
}
// Keep the saved writing intact; only join runs of short prose for reading.
// Longer paragraphs already have the Tunisia journal's comfortable rhythm.
export function readingBlocks(text){
  const blocks=[],pending=[];
  let words=0;
  const flush=()=>{if(pending.length)blocks.push(pending.join(' '));pending.length=0;words=0;};
  for(const part of text.replaceAll('\r\n','\n').split(/\n\s*\n/).map(part=>part.trim()).filter(Boolean)){
    const visible=part.replace(/\[([^\]]+)\]\(https:\/\/[^\s)]+\)/g,'$1').replaceAll('**','');
    const count=visible.split(/\s+/).length;
    // Preserve chapter/list/quote boundaries, sign-offs, subheads and links
    // that stand on their own. A multi-line block keeps its authored layout.
    const separate=/\n|^(?:#{1,6}\s|[-*>]\s|:::|[—–]\s|Source:|Take the scenic route\.|(?:Read|Discover|Explore|Watch)\b)/i.test(part)
      ||/^\*\*[^*]+\*\*$/.test(part)||/^\[[^\]]+\]\(https:\/\/[^\s)]+\)$/.test(part);
    if(separate||count>=45){flush();blocks.push(part);continue;}
    if(words+count>75)flush();
    pending.push(part);words+=count;
    if(words>=45)flush();
  }
  flush();return blocks;
}
export function renderBody(parent,text){
  for(const part of readingBlocks(text)){
    if(part.startsWith('## ')){const h=element('h2');inline(h,part.slice(3));parent.append(h);}
    else if(part.split('\n').every(line=>line.startsWith('- '))){const list=element('ul');for(const line of part.split('\n')){const item=element('li');inline(item,line.slice(2));list.append(item);}parent.append(list);}
    else{const p=element('p');inline(p,part);p.style.whiteSpace='pre-line';parent.append(p);}
  }
}
function mediaImage(photo){
  const image=element('img');image.src=new URL(photo.src).pathname;image.alt=photo.alt;image.width=photo.width;image.height=photo.height;image.loading='lazy';image.decoding='async';return image;
}
function mediaGallery(photos,id){
  const gallery=element('div',undefined,'story-gallery cms-gallery');gallery.id=id;
  for(const photo of photos){const figure=element('figure');figure.append(mediaImage(photo),element('figcaption',photo.alt));gallery.append(figure);}
  return gallery;
}
function mediaFilm(film,{hero=false}={}){
  const figure=element('figure',undefined,hero?'masthead-photo cms-hero-media':'cms-film cms-native-film'),video=element('video');
  video.width=film.width;video.height=film.height;video.dataset.cmsMedia=hero?'hero':'film';video.dataset.src=new URL(film.src).pathname;
  if(!hero)video.style.aspectRatio=film.width+'/'+film.height;
  video.setAttribute('preload','none');video.setAttribute('playsinline','');video.setAttribute('poster',new URL(film.poster).pathname);
  if(hero){
    const stage=element('div',undefined,'cms-hero-stage'),image=mediaImage({...film,src:film.staticPoster||film.poster});
    image.setAttribute('loading','eager');image.setAttribute('fetchpriority','high');
    video.setAttribute('muted','');video.setAttribute('loop','');video.setAttribute('aria-hidden','true');video.setAttribute('tabindex','-1');stage.append(image,video);figure.append(stage,element('figcaption',film.alt));
  }else{
    video.setAttribute('controls','');video.setAttribute('aria-label',film.alt);
    const player=element('div',undefined,'cms-native-player'),start=element('button','Play film','cms-film-start');start.setAttribute('type','button');start.dataset.cmsFilmStart='';start.setAttribute('aria-label','Play film: '+film.alt);player.append(video,start);
    const caption=element('figcaption',undefined),link=element('a','Open the film ↗');link.href=new URL(film.src).pathname;caption.append(document.createTextNode(film.alt+' · '),link);figure.append(player,caption);
  }
  return figure;
}
export function renderArticle(target,value,photos=[],{prefix='entry',preview=false}={}){
  const entry=normaliseEntry({...value,id:value.id||prefix}),chapters=chaptersFrom(entry.body),byId=new Map(photos.filter(Boolean).map((p,index)=>[p.id||entry.photoIds[index],p]));
  let heroFilm;const heroBlock=articleBlocks(entry.body).find(block=>block.type==='hero-film');if(heroBlock)try{heroFilm=storyMedia(heroBlock);}catch{/* Invalid saved media never becomes a URL or raw HTML. */}
  target.replaceChildren();target.classList.add('publishing-article','article-page','cms-story');target.dataset.heroLayout=entry.heroLayout;target.dataset.entryKind=entry.kind;
  const masthead=element('section',undefined,'story-masthead'),grid=element('div',undefined,'wrap masthead-grid'),copy=element('div',undefined,'masthead-copy'),title=element('h1',entry.title),meta=element('div',undefined,'story-meta');title.id=prefix+'-title';
  const byline=element('p',undefined,'story-byline'),author=element('a','Dainyel');author.href='/about';author.rel='author';
  byline.append(document.createTextNode(entry.photoIds.length||factPhotograph(entry)?'Words & photographs by ':'Words by '),author);
  copy.append(element('span',entry.storyLabel||[kinds[entry.kind],entry.place].filter(Boolean).join(' · '),'eyebrow'),title,element('p',entry.excerpt),byline);
  if(entry.tripPeriod)meta.append(element('span',entry.tripPeriod));
  if(entry.place){const href=atlasHref(entry.place),place=element(href?'a':'span',entry.place);if(href)place.href=href;meta.append(place);}meta.append(element('span','Approx. '+readingMinutes(entry)+' min read'));copy.append(meta);grid.append(copy);
  const hero=byId.get(entry.heroPhotoId)||(entry.kind==='fact'&&byId.get(entry.photoIds[0]))||factPhotograph(entry);
  if(heroFilm)grid.append(mediaFilm(heroFilm,{hero:true}));else if(hero){const figure=element('figure',undefined,'masthead-photo'),image=element('img');image.src=hero.dataUrl;image.alt=hero.alt;image.width=hero.width;image.height=hero.height;image.decoding='async';image.style.objectPosition=entry.heroPosition;figure.append(image,element('figcaption',hero.alt));grid.append(figure);}else grid.classList.add('cms-no-banner');
  masthead.append(grid);target.append(masthead);
  const story=element('section',undefined,'story'),wrap=element('div',undefined,'wrap'),layout=element('div',undefined,'reading-layout'),rail=element('aside',undefined,'reading-rail'),toc=element('nav',undefined,'story-toc'),article=element('article',undefined,'story-article');
  toc.dataset.cmsToc='';toc.setAttribute('aria-label','Story chapters');toc.append(element('span','In this story','story-toc-label'));rail.setAttribute('aria-label','Reading navigation');article.dataset.readingBody='';
  if(!preview&&entry.id===incaPlanning.entryId)article.append(incaPlanningNote());
  for(const chapter of chapters){
    const chapterPhotos=entry.photoIds.map((id,index)=>({id,position:entry.photoPlacements[index],photo:byId.get(id)})).filter(p=>p.position===chapter.index&&p.photo);
    if(!chapter.index&&!chapter.text.trim()&&!chapterPhotos.length)continue;
    const section=element('section',undefined,'article-chapter'),prose=element('div',undefined,'article-prose');section.id=prefix+'-chapter-'+chapter.index;
    const heading=element('h2',chapter.title);heading.id=section.id+'-title';section.setAttribute('aria-labelledby',heading.id);heading.tabIndex=-1;
    if(chapter.index)prose.append(element('span','Chapter '+chapter.index,'eyebrow'),heading);else heading.className='sr-only';
    if(!chapter.index)prose.append(heading);
    let galleryIndex=0;
    for(const block of articleBlocks(chapter.text)){
      if(block.type==='text'){renderBody(prose,block.text);continue;}
      if(block.type==='hero-film')continue;
      if(['gallery','film'].includes(block.type)){
        try{const media=storyMedia(block);prose.append(block.type==='gallery'?mediaGallery(media,prefix+'-gallery-'+chapter.index+'-inline-'+(++galleryIndex)):mediaFilm(media));}catch{prose.append(element('p','This media is unavailable.','field-help'));}continue;
      }
      if(block.type==='fact'){
        const card=element('aside',undefined,'island-fact'),source=block.text.match(/^Source:\s*(https:\/\/\S+)\s*$/m);card.append(element('span','Did you know?','eyebrow'),element('h3',block.title));renderBody(card,block.text.replace(/^Source:.*$/m,''));if(source&&safeLink(source[1])){const a=element('a','Source: '+new URL(source[1]).hostname+' ↗');a.href=safeLink(source[1]);a.target='_blank';a.rel='noopener noreferrer';card.append(a);}prose.append(card);
      }
    }
    section.append(prose);
    if(chapterPhotos.length){const gallery=element('div',undefined,'story-gallery cms-gallery');gallery.id=prefix+'-gallery-'+chapter.index;for(const {photo} of chapterPhotos){const figure=element('figure'),image=element('img');image.src=photo.dataUrl;image.alt=photo.alt;image.width=photo.width;image.height=photo.height;image.loading='lazy';image.decoding='async';figure.append(image,element('figcaption',photo.alt));gallery.append(figure);}section.append(gallery);}
    const link=element('a',chapter.title);link.href='#'+section.id;toc.append(link);article.append(section);
  }
  if(entry.videoUrl){const block=element('figure',undefined,'cms-film'),a=element('a','Watch my film ↗','text-link');a.href=safeLink(entry.videoUrl);a.target='_blank';a.rel='noopener noreferrer';block.append(element('p','From this journey','eyebrow'),a,element('figcaption','Opens on YouTube or Vimeo when you choose to watch.'));article.append(block);}
  const urls=entry.sources.split('\n').map(url=>safeLink(url.trim())).filter(Boolean);
  const album=!preview&&!['fact','tip'].includes(entry.kind)&&photoAlbumFor(entry.place);
  if(album){
    const block=element('details',undefined,'story-photo-notebook'),summary=element('summary'),cover=element('img'),copy=element('span'),meta=element('span','Open the photo album','notebook-meta'),content=element('div',undefined,'notebook-content');
    block.dataset.storyPhotoNotebook=album.sections.join(' ');block.dataset.notebookPrefix=prefix+'-album';
    cover.src=album.cover;cover.alt='';cover.width=96;cover.height=96;cover.loading='lazy';cover.decoding='async';
    copy.append(element('span','Through my lens','eyebrow'),element('span',album.title,'notebook-title'),meta);summary.append(cover,copy);block.append(summary);
    const status=element('p','The photographs open here, without leaving the story.','notebook-status');status.setAttribute('role','status');content.append(status);block.append(content);
    const fallback=element('p',undefined,'notebook-fallback'),link=element('a',album.label,'text-link');link.href=album.href;fallback.append(link);content.append(fallback);article.append(block);
  }
  if(urls.length){const aside=element('aside',undefined,'publishing-sources');aside.append(element('h2','Sources & further reading'));const list=element('ul');for(const url of urls){const li=element('li'),a=element('a',new URL(url).hostname+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);list.append(li);}aside.append(list);article.append(aside);}
  const back=element('a','Back to the opening ↑','text-link back-to-opening');back.href='#'+title.id;rail.append(toc,back);layout.append(rail,article);wrap.append(layout);story.append(wrap);target.append(story);
  if(!preview&&['blog','field-note'].includes(entry.kind)){const comments=element('section',undefined,'wrap article-comments');comments.dataset.articleComments=entry.id;comments.setAttribute('data-editor-static','');comments.setAttribute('aria-label','Story comments');target.append(comments);}
  if(!preview){const ending=element('section',undefined,'journal-next'),inner=element('div',undefined,'wrap');inner.append(element('span','Take the scenic route.','eyebrow'),element('h2',entry.kind==='tip'?'A little more for your next adventure.':entry.kind==='fact'?'More discoveries from the road.':'More stories from the road.'));for(const [text,url] of (entry.kind==='tip'?[['Explore all travel tips →','/travel-tips'],['Find this place in the Atlas →',atlasHref(entry.place)||'/atlas']]:entry.kind==='fact'?[['Explore all travel facts →','/did-you-know'],['Find this place in the Atlas →',atlasHref(entry.place)||'/atlas']]:[['Explore the travel stories →','/stories'],['Read the Field Notes →','/stories#field-notes']])){const a=element('a',text,'text-link');a.href=url;inner.append(a);}ending.append(inner);target.append(ending);}
}
export async function preparePhoto(file,{mimeType='image/webp'}={}){
  if(file.size>35*1024*1024)throw Error('Choose a photograph smaller than 35 MB.');
  let bitmap;try{bitmap=await createImageBitmap(file);}catch{throw Error('This photo format cannot be opened by this browser. Export it as JPEG, PNG or WebP first.');}
  try{
    for(const longest of [1600,1200,900])for(const quality of [.82,.65,.48]){
      const scale=Math.min(1,longest/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const drawing=canvas.getContext('2d');
      if(mimeType==='image/jpeg'){drawing.fillStyle='#fff';drawing.fillRect(0,0,canvas.width,canvas.height);}
      drawing.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,mimeType,quality));
      if(blob?.type===mimeType&&blob.size<=MAX_IMAGE_BYTES){const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});return {dataUrl,width:canvas.width,height:canvas.height,alt:'Photograph from this story'};}
    }
    throw Error('This photo could not be reduced enough. Choose a smaller export.');
  }finally{bitmap.close();}
}
