import {incaPlanning as data} from './inca-planning-data.js';
export function incaPlanningNote(){
  const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
  const aside=node('aside'),details=node('details'),summary=node('summary',data.title);aside.className='island-fact';aside.setAttribute('data-inca-planning','2027');
  details.append(summary,node('p',data.intro));const table=node('table'),caption=node('caption','2027 visits · December 2026 release dates'),head=node('thead'),header=node('tr'),body=node('tbody');
  for(const label of data.headings){const th=node('th',label);th.setAttribute('scope','col');header.append(th);}head.append(header);
  for(const row of data.rows){const tr=node('tr');row.forEach((text,index)=>{const cell=node(index?'td':'th',text);if(!index)cell.setAttribute('scope','row');tr.append(cell);});body.append(tr);}
  table.append(caption,head,body);details.append(table,...['calendar','trail','fee'].map(key=>node('p',data[key])));
  const list=node('ul');for(const [label,url] of data.sources){const li=node('li'),a=node('a',label);a.href=url;a.rel='noopener noreferrer';li.append(a);list.append(li);}details.append(list);aside.append(details);return aside;
}
