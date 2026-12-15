import {entryContentKey} from './publishing-model.js';
import {countries} from './countries.js';
export async function blogGuideHash(entry){
  const text=JSON.stringify(JSON.parse(entryContentKey(entry)).slice(0,-2));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function preparedGuide(raw){
  if(!raw||Object.keys(raw).sort().join(',')!=='guide,reviewed'||!/^\d{4}-\d\d-\d\d$/.test(raw.reviewed)||!Number.isFinite(Date.parse(raw.reviewed))||raw.reviewed>new Date().toISOString().slice(0,10))throw Error('The guide needs a valid review date.');
  const g=raw.guide;
  if(!g||! /^[a-z][a-z0-9-]{5,79}$/.test(g.slug)||!countries.some(c=>c.code===g.country))throw Error('The guide needs a destination and a valid page address.');
  if(typeof g.place!=='string'||!g.place.trim()||g.place.length>120||typeof g.title!=='string'||!g.title.trim()||g.title.length>200)throw Error('Use a place name under 121 characters and a title under 201 characters.');
  for(const key of ['place','countryName','title','seoTitle','description','intro','quick','planning','alt','caption'])if(typeof g[key]!=='string'||!g[key].trim()||g[key].length>6000)throw Error('The prepared guide is incomplete: '+key+'.');
  if(g.photo!=='blog-cover'&&!(typeof g.photo==='string'&&g.photo.startsWith('/assets/')&&!g.photo.includes('..')))throw Error('Use the blog cover or an existing public website photograph.');
  if(!Number.isSafeInteger(g.width)||g.width<=0||!Number.isSafeInteger(g.height)||g.height<=0)throw Error('The guide photograph needs dimensions.');
  for(const key of ['activities','questions','stories','sources'])if(!Array.isArray(g[key])||g[key].length>15||g[key].some(pair=>!Array.isArray(pair)||pair.length!==2||pair.some(value=>typeof value!=='string'||!value.trim()||value.length>6000)))throw Error('Check the guide sections.');
  if(g.activities.length<3||g.activities.length>10||!g.sources.length)throw Error('Add activities and planning sources. The saved blog link is added automatically.');
  for(const [href] of [...g.stories,...g.sources]){
    if(/[\s<>\\]/.test(href))throw Error('Check the guide links.');
    if(href.startsWith('/')&&!href.startsWith('//')&&!href.includes('..'))continue;
    let url;try{url=new URL(href);}catch{throw Error('Check the guide links.');}
    if(url.protocol!=='https:'||url.username||url.password)throw Error('Guide links must be public HTTPS links.');
  }
  const text=JSON.stringify(raw);if(text.length>45000)throw Error('The guide is too large.');return text;
}
