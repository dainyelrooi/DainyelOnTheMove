import {doc,getDoc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import {db} from '../js/firebase.js';
import {space} from './site-environment.js';
import {blogGuideHash,preparedGuide} from './prepared-guide-model.js';

export function initPreparedGuide(host,current,signal){
  const root=host.querySelector('[data-prepared-guide]');
  if(!root)return {refresh(){}};
  const file=root.querySelector('input[type=file]'),consent=root.querySelector('input[type=checkbox]'),status=root.querySelector('[role=status]');
  const save=root.querySelector('[data-guide-prepare]'),check=root.querySelector('[data-guide-check]'),disable=root.querySelector('[data-guide-disable]');
  let selected=null,identifier='',revision=0,busy=false;
  const ref=(id,hash)=>doc(db,'cmsSpaces',space,'guideReleases',id+'-'+hash.slice(0,32));
  function refresh(){
    const state=current();root.hidden=!['staging','production'].includes(space)||state.kind!=='blog';
    if(state.id!==identifier){identifier=state.id;selected=null;file.value='';consent.checked=false;status.textContent='Add a reviewed guide for this saved blog. Its text stays private until the matching blog is published.';}
    if(state.revision!==revision){revision=state.revision;consent.checked=false;}
    for(const node of [file,consent,save,check,disable])node.disabled=busy||!state.ready;
    save.disabled=save.disabled||!selected||!consent.checked||state.dirty;
  }
  file.addEventListener('change',async()=>{selected=null;consent.checked=false;const id=current().id;try{const chosen=file.files[0];if(!chosen||chosen.size>45000)throw Error('Choose a prepared guide file under 45 KB.');const raw=JSON.parse(await chosen.text());preparedGuide(raw);if(signal.aborted||current().id!==id)return;selected=raw;status.textContent=raw.guide.title+' · '+raw.guide.place+' · '+raw.guide.activities.length+' activities. Review the guide before preparing release.';}catch(error){status.textContent=error.message||'This guide file could not be read.';}refresh();},{signal});
  consent.addEventListener('change',refresh,{signal});
  async function write(state){
    const context=current();if(busy||!context.ready||context.dirty){status.textContent='Save your blog first, then prepare its guide.';return;}
    if(state==='prepared'&&(!selected||!consent.checked))return;
    const id=context.id;busy=true;refresh();
    try{
      await runTransaction(db,async tx=>{
        const draft=await tx.get(doc(db,'cmsSpaces',space,'drafts',id));
        if(signal.aborted||current().id!==id||!draft.exists()||draft.data().kind!=='blog'||draft.data().revision!==context.revision)throw Error('Reopen the saved blog before preparing its guide.');
        const hash=await blogGuideHash(draft.data()),target=ref(id,hash),old=await tx.get(target);
        const guideJson=state==='prepared'?preparedGuide(selected):old.data()?.guideJson;
        if(!guideJson)throw Error('There is no prepared guide for this blog.');
        tx.set(target,{version:1,entryId:id,blogHash:hash,guideJson,state,revision:(old.data()?.revision||0)+1,draftRevision:context.revision,updatedAt:serverTimestamp()});
        tx.set(doc(db,'cmsSpaces',space,'siteChanges','current'),{version:1,updatedAt:serverTimestamp()});
      });
      if(!signal.aborted&&current().id===id)status.textContent=state==='prepared'?'Guide prepared. It follows only this saved blog text and the chosen photograph. The existing publication checks handle release; no email is sent.':'Guide release for this saved version disabled. An earlier published guide may remain. The blog and its email schedule are unchanged.';
    }catch(error){if(!signal.aborted&&current().id===id)status.textContent=error.code==='permission-denied'?'Guide storage is unavailable. Check your owner sign-in and try again.':error.message||'Guide preparation could not be confirmed.';}
    finally{busy=false;refresh();}
  }
  save.addEventListener('click',()=>write('prepared'),{signal});disable.addEventListener('click',()=>write('disabled'),{signal});
  check.addEventListener('click',async()=>{
    const id=current().id;try{const draft=await getDoc(doc(db,'cmsSpaces',space,'drafts',id));if(!draft.exists())throw Error('Save the blog first.');const hash=await blogGuideHash(draft.data()),stored=await getDoc(ref(id,hash));if(signal.aborted||current().id!==id)return;
      if(!stored.exists()){status.textContent='No guide is prepared for this saved blog.';return;}
      const value=stored.data();if(value.state==='disabled'){status.textContent='Guide release is disabled.';return;}
      const response=await fetch('/data/public-content/guide-releases.json',{cache:'no-store'}),registry=response.ok?await response.json():null;
      const active=registry?.space===space&&registry.releases?.find(r=>r.entryId===id&&r.blogHash===value.blogHash);
      if(signal.aborted||current().id!==id)return;
      status.replaceChildren();if(active){const a=document.createElement('a');a.href='/'+active.guide.slug;a.textContent='Guide included in the public website copy →';status.append(a);}else status.textContent='Guide prepared; waiting for the matching blog publication and the next website refresh. If the blog text changes, review and prepare the guide again.';
    }catch{if(!signal.aborted&&current().id===id)status.textContent='Guide status is unavailable. Existing blog and email schedules are unchanged.';}
  },{signal});
  return {refresh};
}
