import {invitationEligible,invitationDismissal} from './home-follow-popup-model.js';

const success=document.getElementById('success-message');
const error=document.getElementById('error-message');
const panel=document.querySelector('[data-signup-thanks]');
const preview=new URLSearchParams(location.search).get('website-preview')==='1';
if(success&&panel&&!preview){
  const seenKey='dotm-postcards-thanks-v1';
  const invitationKey='dotm-home-invitation-v1';
  const sessionKey='dotm-home-invitation-session-v1';
  const read=key=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
  const write=(storage,key,value)=>{try{(storage==='local'?localStorage:sessionStorage).setItem(key,value);}catch{}};
  let handled=false;
  function confirmed(){
    // Brevo activates this panel only after its server accepts the submission.
    // A click, submit event, validation error or existing success text is not enough.
    if(handled||!success.classList.contains('sib-form-message-panel--active')||
      error?.classList.contains('sib-form-message-panel--active')||
      !success.getClientRects().length||getComputedStyle(success).display==='none')return;
    handled=true;
    let seenInSession=false;
    try{seenInSession=sessionStorage.getItem(sessionKey)==='shown';}catch{}
    const eligible=read(seenKey)?.version!==1&&invitationEligible({record:read(invitationKey),seenInSession});
    if(eligible){
      panel.hidden=false;
      write('local',seenKey,JSON.stringify({version:1,shownAt:Date.now()}));
    }
    // Coordinate with the existing homepage invitation; never stack two asks.
    write('local',invitationKey,JSON.stringify(invitationDismissal(Date.now(),true)));
    write('session',sessionKey,'shown');
    if(parent!==window)parent.postMessage({type:'postcards-subscribed',version:1},location.origin);
    observer.disconnect();
  }
  const observer=new MutationObserver(confirmed);
  observer.observe(success,{attributes:true,attributeFilter:['class','style','hidden']});
  panel.querySelector('[data-signup-thanks-dismiss]').addEventListener('click',()=>{panel.hidden=true;});
  panel.querySelector('[data-signup-coffee]').addEventListener('click',()=>{panel.hidden=true;});
  // A restored page can already contain a genuine successful provider response.
  confirmed();
}
