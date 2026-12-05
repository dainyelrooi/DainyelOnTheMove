import {routeStops,routeGeometry,routeInView,routeOverview} from './atlas-route-model.js?v=shared-checkin2';
const ns='http://www.w3.org/2000/svg';
const element=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
const svg=(tag,attributes={})=>{const node=document.createElementNS(ns,tag);for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);return node;};
export async function initAtlasRoute(map,zoomTo,revision=''){
  if(map.querySelector('#journey-route-layer'))return;
  let stops;
  try{
    const response=await fetch(new URL('../data/atlas-route.json'+revision,import.meta.url),{cache:'no-cache',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(4500)});
    if(!response.ok)return;
    const text=await response.text();if(new TextEncoder().encode(text).length>65536)return;
    stops=routeStops(JSON.parse(text));
  }catch{return;}
  if(!map.isConnected)return;
  const {legs,clusters,bounds}=routeGeometry(stops),layer=svg('g',{id:'journey-route-layer','aria-label':'Shared South America route'}),checkin=map.querySelector('#checkin-layer');
  for(const leg of legs){
    layer.append(svg('path',{d:leg.d,class:'atlas-route-halo','aria-hidden':'true','vector-effect':'non-scaling-stroke'}),svg('path',{d:leg.d,class:'atlas-route-line','aria-hidden':'true','vector-effect':'non-scaling-stroke'}));
  }
  const marks=clusters.map(cluster=>{
    const names=[...new Set(cluster.stops.map(s=>s.label))],label=names.join(' / '),story=cluster.stops[0].story,link=svg(story?'a':'g',{...(story?{href:story}:{role:'img'}),class:'atlas-route-stop','data-route-places':names.join('|'),'aria-label':label+' · Stops '+cluster.visits.join(', ')+' in travel order · '+(story?'Read the story':'Shared check-in')});
    const title=svg('title');title.textContent=label+' · Stops '+cluster.visits.join(', ');link.append(title,svg('circle',{r:14,class:'atlas-route-hit'}),svg('circle',{r:4,class:'atlas-route-dot'}));
    const text=svg('text',{class:'atlas-route-label',x:9,y:4});text.textContent=label;link.append(text);layer.append(link);return{...cluster,link,text,label,story};
  });
  layer.style.display='none';map.insertBefore(layer,checkin);map.dataset.sharedRoute='true';
  map.querySelectorAll('#marker-layer .map-route').forEach(node=>node.remove());
  const button=element('button','Route');button.type='button';button.className='atlas-route-focus';button.setAttribute('aria-label','Zoom to the shared South America route');button.setAttribute('aria-controls',map.id);
  button.addEventListener('click',()=>{const view=routeOverview(bounds);zoomTo(view.centre,view.zoom);});map.closest('.atlas-map')?.querySelector('.map-controls')?.append(button);
  const details=element('details'),summary=element('summary','My route · stops in travel order'),description=element('p','Approximate connections between the places I have shared. Story links appear where available.'),list=element('ol');details.className='atlas-route-stops';
  for(const stop of stops){const row=element('li'),label=element(stop.story?'a':'span',stop.label);if(stop.story)label.href=stop.story;row.append(label);if(!stop.story)row.append(document.createTextNode(' · shared check-in'));list.append(row);}details.append(summary,description,list);
  map.closest('.map-frame')?.after(details);
  const credit=map.closest('.atlas-map')?.querySelector('.map-credit');
  if(credit){credit.append(document.createTextNode(' Route place areas: '));for(const [index,[name,href]] of [['© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'],['UNESCO','https://whc.unesco.org/en/list/274/'],['MINCETUR','https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=617']].entries()){if(index)credit.append(document.createTextNode(' · '));const a=element('a',name);a.href=href;a.target='_blank';a.rel='noopener noreferrer';credit.append(a);}}
  let frame=0;
  function draw(){
    frame=0;const box=map.viewBox.baseVal,shown=routeInView(box,bounds);layer.style.display=shown?'':'none';
    if(!shown)return;
    const scale=box.width/(map.clientWidth||1000),rect=map.getBoundingClientRect(),pinNames=new Set([...(checkin?.querySelectorAll('.atlas-pin-label')||[])].map(node=>node.textContent.toLowerCase())),occupied=[...(checkin?.querySelectorAll('.atlas-pin-shape,.atlas-pin-label')||[])].map(node=>{const r=node.getBoundingClientRect();return[r.left-rect.left-3,r.top-rect.top-3,r.right-rect.left+3,r.bottom-rect.top+3];}).filter(r=>r[2]>r[0]&&r[3]>r[1]);
    for(const mark of marks){
      const [x,y]=mark.position;mark.link.setAttribute('transform','translate('+x+' '+y+') scale('+scale+')');
      const inside=x>=box.x&&x<=box.x+box.width&&y>=box.y&&y<=box.y+box.height;
      mark.link.setAttribute('tabindex',inside&&mark.story?'0':'-1');mark.link.setAttribute('aria-hidden',inside?'false':'true');
      const px=(x-box.x)/scale,py=(y-box.y)/scale,length=mark.label.length*6+8;
      const options=[[9,'start',[px+8,py-9,px+length+8,py+9]],[-9,'end',[px-length-8,py-9,px-8,py+9]]];
      const fit=!pinNames.has(mark.label.toLowerCase())&&options.find(([, ,b])=>b[0]>=3&&b[1]>=3&&b[2]<=(map.clientWidth||1000)-3&&b[3]<=box.height/scale-3&&!occupied.some(a=>b[0]<a[2]&&b[2]>a[0]&&b[1]<a[3]&&b[3]>a[1]));
      mark.text.style.display=fit?'':'none';
      if(fit){mark.text.setAttribute('x',fit[0]);mark.text.setAttribute('text-anchor',fit[1]);occupied.push(fit[2]);}
    }
  }
  const queue=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  const observer=new MutationObserver(queue);observer.observe(map,{attributes:true,attributeFilter:['viewBox']});if(checkin)observer.observe(checkin,{attributes:true,subtree:true,childList:true,attributeFilter:['transform']});
  const resize='ResizeObserver'in window?new ResizeObserver(queue):null;resize?.observe(map);
  window.addEventListener('pagehide',()=>{observer.disconnect();resize?.disconnect();if(frame)cancelAnimationFrame(frame);frame=0;});
  window.addEventListener('pageshow',event=>{if(event.persisted){observer.observe(map,{attributes:true,attributeFilter:['viewBox']});if(checkin)observer.observe(checkin,{attributes:true,subtree:true,childList:true,attributeFilter:['transform']});resize?.observe(map);queue();}});
  queue();
}
