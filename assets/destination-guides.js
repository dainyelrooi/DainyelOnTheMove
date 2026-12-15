import {guides} from './destination-guide-index.js';
import {countryFor,countries} from './visited-model.js';
let currentGuides=guides;
export async function loadGuideIndex(){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4000);
  try{
    const response=await fetch('/data/destination-guides.json',{cache:'no-store',signal:controller.signal});
    if(!response.ok) return;
    const value=await response.json();
    if(value.version!==1||!Array.isArray(value.guides)||value.guides.length>200) return;
    if(value.guides.some(g=>!g||!/^[-a-z0-9]{6,80}$/.test(g.slug)||!countries.some(c=>c.code===g.country)||typeof g.place!=='string'||g.place.length>120||typeof g.title!=='string'||g.title.length>200))return;
    if(new Set(value.guides.map(g=>g.slug)).size!==value.guides.length)return;
    currentGuides=value.guides;
  }catch{/* Base authored guides remain available when the ordinary file cannot load. */}finally{clearTimeout(timer);}
}

export function guidesForCountry(place){
  const country=countries.find(country=>country.baseId&&country.baseId===place?.id)||countryFor(place?.name||'');
  const code=country?.code;
  return code?currentGuides.filter(guide=>guide.country===code):[];
}

export function renderCountryGuides(container,place){
  if(!container)return;
  const matching=guidesForCountry(place);
  container.replaceChildren();container.hidden=matching.length===0;
  if(!matching.length)return;
  const title=document.createElement('h4');title.textContent='Travel guides';
  const list=document.createElement('ul');
  for(const guide of matching){
    const item=document.createElement('li'),link=document.createElement('a');
    link.href='/'+guide.slug;link.textContent=guide.place+' · things to do';item.append(link);list.append(item);
  }
  container.append(title,list);
}
