import {db} from '../js/firebase.js';
import {collection,query,where,limit,getDocs,writeBatch,doc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import {space} from './publishing-model.js';
import {replyPayload,replyStatus} from './contact-reply-model.js';
const composers=new Map();
export function clearContactReplies(){composers.clear();}
export function retainContactReplyIds(ids){for(const id of composers.keys())if(!ids.has(id))composers.delete(id);}

export function contactReply(messageId,enquiry){
  if(composers.has(messageId))return composers.get(messageId);
  const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Reply from the website';details.className='admin-disclosure';
  const form=document.createElement('form'),intro=document.createElement('p'),subjectLabel=document.createElement('label'),subject=document.createElement('input'),bodyLabel=document.createElement('label'),body=document.createElement('textarea'),status=document.createElement('p'),send=document.createElement('button'),refresh=document.createElement('button'),history=document.createElement('div');
  intro.textContent=space==='production'?'To: '+enquiry.email+' · From: Dainyel on the Move <postcards@dainyelonthemove.com>. Replies go to support@dainyelonthemove.com.':'Test inbox: replies can be saved for review. No email is sent.';
  subject.required=true;subject.maxLength=160;subject.value='Re: your website enquiry';subjectLabel.textContent='Subject';subjectLabel.append(subject);
  body.required=true;body.maxLength=5000;body.rows=7;bodyLabel.textContent='Your reply';bodyLabel.append(body);status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  send.type='submit';send.textContent=space==='production'?'Send email reply':'Save test reply';refresh.type='button';refresh.textContent='Refresh reply status';refresh.className='secondary-button';
  let requestId='',attempt=null,busy=false;
  async function load(){
    refresh.disabled=true;
    try{const rows=await getDocs(query(collection(db,'contactSpaces',space,'replies'),where('messageId','==',messageId),limit(20)));history.replaceChildren();
      for(const item of rows.docs){const value=item.data(),row=document.createElement('details'),heading=document.createElement('summary'),text=document.createElement('p');heading.textContent=value.subject+' · '+replyStatus(value.status);text.textContent=value.body;text.style.whiteSpace='pre-wrap';row.append(heading,text);
        if(['accepted','held'].includes(value.status)){const remove=document.createElement('button');remove.type='button';remove.textContent='Delete this reply record';remove.className='danger-button';remove.addEventListener('click',async()=>{if(!confirm('Permanently delete this private reply record? An email already sent cannot be recalled.'))return;remove.disabled=true;try{const batch=writeBatch(db);batch.set(doc(db,'contactSpaces',space,'removedReplies',item.id),{removedAt:serverTimestamp()});batch.delete(item.ref);await batch.commit();await load();}catch{status.textContent='Could not delete the reply record.';remove.disabled=false;}});row.append(remove);}history.append(row);}
      if(!rows.size)history.textContent='No replies saved for this enquiry.';
    }catch{history.textContent='Reply history could not load. Nothing was sent by this check.';}finally{refresh.disabled=false;}
  }
  details.addEventListener('toggle',()=>{if(details.open)load();});refresh.addEventListener('click',load);
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(busy||!form.reportValidity())return;
    try{if(!attempt){attempt=replyPayload(messageId,enquiry.email,subject.value,body.value);requestId=crypto.randomUUID().replaceAll('-','');}}catch{status.textContent='Enter a valid subject and reply (up to 5,000 characters).';return;}
    busy=true;send.disabled=true;subject.readOnly=body.readOnly=true;
    try{
      const ref=doc(db,'contactSpaces',space,'replies',requestId);
      await runTransaction(db,async transaction=>{const saved=await transaction.get(ref);if(saved.exists()){const value=saved.data();if(['messageId','recipient','subject','body'].some(key=>value[key]!==attempt[key]))throw Error('reply-conflict');return;}transaction.set(ref,{...attempt,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});});
      status.textContent=space==='production'?replyStatus('queued'):'Saved in the private test outbox. No email sent.';send.hidden=true;await load();
    }catch{status.textContent='Saving could not be confirmed. Your reply is retained. Retry this same reply; do not create another copy.';send.disabled=false;}finally{busy=false;}
  });
  form.append(intro,subjectLabel,bodyLabel,send,refresh,status,history);details.append(summary,form);composers.set(messageId,details);return details;
}
export async function hasContactReplies(messageId){return !(await getDocs(query(collection(db,'contactSpaces',space,'replies'),where('messageId','==',messageId),limit(1)))).empty;}
