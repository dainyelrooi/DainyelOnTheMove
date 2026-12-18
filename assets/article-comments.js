import {space} from './site-environment.js';
import {cloudflareRequest,submitCloudflareSubmission} from './cloudflare-inbox.js';
import {staticCommentArticles} from './article-comment-parents.js';

const ID=/^cf-[a-f0-9]{32}$/;
const active=new Map();
const make=(tag,text,className)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;};
export function validCommentPage(value,article){
  return value?.article===article&&Array.isArray(value.items)&&value.items.length<=3&&value.items.every(row=>row&&ID.test(row.id)&&typeof row.displayName==='string'&&row.displayName.length>=2&&row.displayName.length<=40&&typeof row.message==='string'&&row.message.length>=10&&row.message.length<=1000&&typeof row.answer==='string'&&row.answer.length<=3000&&typeof row.createdAt==='string'&&Number.isFinite(Date.parse(row.createdAt))&&Date.parse(row.createdAt)<=Date.now()+60000)&&(value.nextCursor===null||typeof value.nextCursor==='string'&&/^[A-Za-z0-9_-]{1,240}$/.test(value.nextCursor));
}
export function commentCard(row){
  const card=make('article',undefined,'story-comment');
  const date=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(row.createdAt));
  card.append(make('h3',row.displayName),make('p',date,'comment-date'),make('p',row.message,'comment-message'));
  if(row.answer){const answer=make('div',undefined,'comment-answer');answer.append(make('p','Dainyel replied','eyebrow'),make('p',row.answer,'comment-message'));card.append(answer);}
  return card;
}
function articleId(node){
  const id=node.dataset.articleComments,root=node.closest('[data-published-entry]');
  if(root)return ['blog','field-note'].includes(root.dataset.entryKind)&&/^entry-[a-f0-9]{32}$/.test(id||'')?id:null;
  return staticCommentArticles.some(row=>row.id===id&&row.url===location.pathname.replace(/\.html$/,'').replace(/\/$/,''))?id:null;
}
function mount(section,id){
  const controller=new AbortController(),signal=controller.signal;
  let request=0,cursor=null,busy=false,ready=false,disposed=false;
  const shown=new Set(),heading=make('h2','A word from you'),intro=make('p','A question, a travel memory or a tip of your own? Leave a note below.'),status=make('p','Your nickname and comment will appear publicly.','comment-status');status.setAttribute('role','status');
  const list=make('div',undefined,'story-comments-list'),more=make('button','More comments','secondary-button'),retry=make('button','Load comments','text-link');more.type=retry.type='button';more.hidden=true;
  const details=make('details',undefined,'comment-compose'),summary=make('summary','Leave a comment'),form=make('form');details.append(summary,form);
  const labelName=make('label','Name or nickname'),name=make('input');name.name='displayName';name.type='text';name.required=true;name.minLength=2;name.maxLength=40;name.autocomplete='nickname';labelName.append(name);
  const labelMessage=make('label','Your comment'),message=make('textarea');message.name='message';message.required=true;message.minLength=10;message.maxLength=1000;message.rows=4;labelMessage.append(message);
  const trapLabel=make('label','Leave this field empty','comment-honeypot'),trap=make('input');trap.name='website';trap.type='text';trap.tabIndex=-1;trap.autocomplete='off';trapLabel.setAttribute('aria-hidden','true');trapLabel.append(trap);
  const consent=make('label',undefined,'comment-consent'),check=make('input');check.type='checkbox';check.required=true;check.name='publicationConsent';const words=make('span','I agree that my nickname and comment will appear publicly. '),privacy=make('a','Privacy');privacy.href='/privacy';words.append(privacy);consent.append(check,words);
  const help=make('p','No account or email needed. Please keep personal details out of your comment.','comment-help'),send=make('button','Post comment','primary-button');send.type='submit';send.disabled=true;
  const receipt=make('p',undefined,'comment-status');receipt.setAttribute('role','status');
  form.append(labelName,labelMessage,trapLabel,consent,help,send,receipt);
  section.replaceChildren(make('span','Around this story','eyebrow'),heading,intro,status,list,retry,more,details);
  async function load(append=false){
    if(disposed||busy)return;busy=true;const run=++request;retry.disabled=more.disabled=true;
    status.textContent='Loading comments…';
    try{
      const query=new URLSearchParams({article:id});if(append&&cursor)query.set('cursor',cursor);
      const value=await cloudflareRequest('/article-comments?'+query,{signal});
      if(disposed||run!==request)return;
      if(!validCommentPage(value,id))throw Error('invalid-comments');
      if(!append){list.replaceChildren();shown.clear();}
      for(const row of value.items)if(!shown.has(row.id)){shown.add(row.id);list.append(commentCard(row));}
      cursor=value.nextCursor;more.hidden=!cursor;retry.hidden=true;ready=true;send.disabled=false;
      status.textContent=shown.size?'Thank you for keeping the conversation kind.':'No comments here yet. You are welcome to start the conversation.';
    }catch{if(!disposed){status.textContent='Comments could not load. Your story is still here; try again when the connection is available.';retry.hidden=false;retry.textContent='Try comments again';}}
    finally{if(!disposed){busy=false;retry.disabled=more.disabled=false;}}
  }
  retry.addEventListener('click',()=>load(),{signal});more.addEventListener('click',()=>load(true),{signal});
  details.addEventListener('toggle',()=>{if(details.open&&!ready)load();},{signal});
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(disposed||!ready||trap.value||!form.reportValidity())return;
    send.disabled=true;receipt.textContent='Posting your comment…';
    try{
      const result=await submitCloudflareSubmission(form,{kind:'comment',parentId:id,displayName:name.value.trim(),message:message.value.trim(),publicationConsent:check.checked});
      if(disposed)return;if(!result)throw Error('unavailable');
      form.reset();receipt.textContent='Thank you for joining the conversation! Reference: '+result.id;send.textContent='Post another comment';await load();
    }catch(error){if(!disposed){
      receipt.textContent=error?.code==='cloudflare-http-429'?'The comment limit has been reached. Keep this page open and try again in 15 minutes.':error?.reason==='article-unavailable'?'This story cannot receive comments right now. Your text is still here; refresh before trying again.':error?.code==='cloudflare-http-400'?'Check your nickname, message and publication choice, then try again.':error?.code==='cloudflare-http-410'?'This earlier submission was removed. You can choose to send a new comment.':error.reference?'Receipt could not be confirmed. Your text is still here. Retry this same request to avoid a duplicate. Reference: '+error.reference:'Comments could not connect. Your text is still here; please try again.';
      send.textContent='Try sending again';
    }}finally{if(!disposed)send.disabled=false;}
  },{signal});
  let observer;
  if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();load();}},{rootMargin:'120px'});observer.observe(section);}else load();
  return()=>{disposed=true;++request;controller.abort();observer?.disconnect();};
}
function sync(){
  for(const [node,stop] of active)if(!node.isConnected||!articleId(node)){stop();active.delete(node);node.replaceChildren();}
  for(const node of document.querySelectorAll('[data-article-comments]')){const id=articleId(node);if(id&&!active.has(node))active.set(node,mount(node,id));}
}
// Owner-approved release: supported live/test sites only; private previews stay inactive.
if(['production','staging'].includes(space)&&!/[?&](?:website-preview|preview)=/.test(location.search)&&window.parent===window){sync();window.addEventListener('site:article-rendered',sync);}
