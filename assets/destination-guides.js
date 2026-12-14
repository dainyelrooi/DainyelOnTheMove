import {guides} from './destination-guide-index.js';
import {countryFor,countries} from './visited-model.js';

export function guidesForCountry(place){
  const country=countries.find(country=>country.baseId&&country.baseId===place?.id)||countryFor(place?.name||'');
  const code=country?.code;
  return code?guides.filter(guide=>guide.country===code):[];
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
