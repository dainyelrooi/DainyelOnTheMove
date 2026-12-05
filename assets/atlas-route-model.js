import {projectPlacePoint} from './shared-place-point.js';
const southAmerica=new Set(['AR','BO','BR','CL','CO','EC','FK','GF','GY','PE','PY','SR','UY','VE']);
export function routeStops(value){
  if(value?.version!==1||typeof value.title!=='string'||value.title.length>100||!Array.isArray(value.stops)||value.stops.length<2||value.stops.length>120)throw Error('Route unavailable');
  const seen=new Set();
  return value.stops.map(row=>{
    if(!row||!/^stop-[a-z0-9-]{1,45}$/.test(row.id)||seen.has(row.id)||typeof row.label!=='string'||!row.label.trim()||row.label.length>80||/[\u0000-\u001f\u007f]/.test(row.label)||!southAmerica.has(row.country)||typeof row.story!=='string'||row.story!==''&&!/^\/entry\/entry-[a-f0-9]{32}$/.test(row.story))throw Error('Invalid shared stop');
    const p=row.point;
    if(!Array.isArray(p)||p.length!==2||!p.every(n=>Number.isFinite(n)&&Math.abs(n*10-Math.round(n*10))<1e-8)||p[0]<-90||p[0]>-30||p[1]<-60||p[1]>15)throw Error('Invalid approximate route area');
    seen.add(row.id);return {id:row.id,label:row.label,country:row.country,story:row.story,point:[...p],position:projectPlacePoint(p)};
  });
}
export function routeGeometry(stops){
  const legs=[],clusters=new Map();
  stops.forEach((stop,index)=>{
    const key=stop.point.join(',');
    if(!clusters.has(key))clusters.set(key,{position:stop.position,stops:[],visits:[]});
    clusters.get(key).stops.push(stop);clusters.get(key).visits.push(index+1);
    if(!index)return;
    const a=stops[index-1].position,b=stop.position,dx=b[0]-a[0],dy=b[1]-a[1];
    if(Math.hypot(dx,dy)<1e-8)return; // Coarse nearby areas share a marker, not an invented detour.
    // Opposite directions bend to opposite sides, making repeat journeys visible.
    const control=[(a[0]+b[0])/2-dy*.1,(a[1]+b[1])/2+dx*.1];
    legs.push({from:stops[index-1].id,to:stop.id,d:'M '+a.join(' ')+' Q '+control.join(' ')+' '+b.join(' ')});
  });
  const x=stops.map(s=>s.position[0]),y=stops.map(s=>s.position[1]);
  const bounds=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];
  return {legs,clusters:[...clusters.values()],bounds};
}
export function routeInView(box,bounds){return 1000/box.width>=3&&box.x<=bounds[2]&&box.x+box.width>=bounds[0]&&box.y<=bounds[3]&&box.y+box.height>=bounds[1];}
export function routeOverview(bounds){
  const [x0,y0,x1,y1]=bounds;
  return {centre:[(x0+x1)/2,(y0+y1)/2],zoom:Math.min(9,1000/Math.max(10,(x1-x0)*1.5),500/Math.max(10,(y1-y0)*1.5))};
}
