// Owner's already-public travel photographs for the three legacy text-only facts.
// This is presentation only: no CMS revision, publication date or mail is changed.
// A photograph subsequently chosen in the editor always takes precedence.
const photographs=Object.freeze({
  'entry-21bcd9f653a64eea93f9b570e4f537fa':{src:'/assets/fact-photos/iquitos-arrival.webp',alt:'Small propeller aircraft on an airport apron at night, from my journey to Iquitos.',width:1600,height:1200},
  'entry-6ff46ae7443254ad95ded530fcb9dd61':{src:'/assets/fact-photos/iquitos-square.webp',alt:'An evening in Iquitos: the illuminated square and its colourful city sign.',width:1200,height:1600},
  'entry-4bfbf654c95a48d9875e69e0aca6c3fc':{src:'/assets/fact-photos/amazon-crossing.webp',alt:'Crossing the Amazon to Leticia in a small boat, with the riverbank ahead.',width:1200,height:1600}
});
export function factPhotograph(entry){
  if(entry?.kind!=='fact'||entry.photoIds?.length||entry.coverPhoto)return null;
  const photo=Object.hasOwn(photographs,entry.id)?photographs[entry.id]:null;
  return photo?{...photo,dataUrl:photo.src}:null;
}
export function requireFactPhotograph(entry){
  if(entry.kind==='fact'&&!entry.photoIds?.length&&!factPhotograph(entry))throw Error('Add a photograph to this Did you know? before publishing or scheduling. You can save a draft without one.');
  return entry;
}
