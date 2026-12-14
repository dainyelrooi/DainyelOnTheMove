const filter=document.querySelector('[data-guide-filter]');
const cards=[...document.querySelectorAll('[data-guide-country]')];
const status=document.querySelector('[data-guide-status]');
if(filter&&status&&cards.length){
  const allowed=new Set([...filter.options].map(option=>option.value));
  function show(){
    const selected=allowed.has(filter.value)?filter.value:'';
    let count=0;
    for(const card of cards){card.hidden=!!selected&&card.dataset.guideCountry!==selected;if(!card.hidden)count++;}
    status.textContent=count+' '+(count===1?'guide':'guides')+(selected?' for '+filter.selectedOptions[0].textContent:' from my published journeys')+'.';
  }
  filter.addEventListener('change',show);
  document.querySelector('[data-guide-filter-control]').hidden=false;
  // Native select and browser-restored selection; no query, storage or tracking.
  window.addEventListener('pageshow',show);
  show();
}
