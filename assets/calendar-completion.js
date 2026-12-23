import {MAX_POSTS,calendarKinds,calendarValueEqual,isDue} from './content-calendar-model.js';

const planId=/^plan-[a-f0-9]{32}$/;
export function calendarCompletionCandidates(entries,now=new Date()){
  return [...entries].filter(entry=>!entry.source&&planId.test(entry.id||'')&&Object.hasOwn(calendarKinds,entry.kind||'social')&&isDue(entry,now));
}
function validPath(path){return Array.isArray(path)&&(path.length===1&&path[0]==='contentCalendar'||path.length===3&&path[0]==='calendarSpaces'&&path[1]==='staging'&&path[2]==='posts');}

// Only checklist flags, in one owner-authenticated transaction. All reads precede
// all writes; a changed/deleted item rejects the entire selection, never a subset.
export async function saveCalendarCompletion(sdk,db,path,selection,done,current=()=>true,now=new Date()){
  if(!validPath(path)||typeof done!=='boolean'||!Array.isArray(selection)||!selection.length||selection.length>MAX_POSTS||new Set(selection.map(row=>row.id)).size!==selection.length||selection.some(row=>!planId.test(row.id||'')||row.source||typeof row.updatedAt?.isEqual!=='function'))throw Error('calendar-completion-invalid');
  if(!current())throw Error('calendar-conflict');
  const targets=selection.map(row=>sdk.doc(db,...path,row.id));
  let originals;
  await sdk.runTransaction(db,async tx=>{
    const snapshots=await Promise.all(targets.map(target=>tx.get(target)));
    if(!current())throw Error('calendar-conflict');
    snapshots.forEach((snapshot,index)=>{
      const value=snapshot.data(),expected=selection[index];
      if(!snapshot.exists()||!expected.updatedAt.isEqual(value.updatedAt)||value.published===done||(!done?value.published!==true:!calendarCompletionCandidates([{...value,id:expected.id}],now).length))throw Error('calendar-conflict');
    });
    originals=snapshots.map(snapshot=>snapshot.data());
    for(const target of targets)tx.update(target,{published:done,updatedAt:sdk.serverTimestamp()});
  });
  if(!current())throw Error('calendar-conflict');
  const confirmed=await Promise.all(targets.map(target=>sdk.getDoc(target)));
  const unchanged=(actual,before)=>calendarValueEqual(Object.fromEntries(Object.entries(actual).filter(([key])=>!['published','updatedAt'].includes(key))),Object.fromEntries(Object.entries(before).filter(([key])=>!['published','updatedAt'].includes(key))));
  if(!current()||confirmed.some((snapshot,index)=>!snapshot.exists()||snapshot.data().published!==done||typeof snapshot.data().updatedAt?.isEqual!=='function'||snapshot.data().updatedAt.isEqual(originals[index].updatedAt)||!unchanged(snapshot.data(),originals[index])))throw Error('calendar-completion-unconfirmed');
  return selection.map((row,index)=>({id:row.id,updatedAt:confirmed[index].data().updatedAt}));
}
