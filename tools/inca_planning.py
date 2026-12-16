"""Render the same dated planning data used by the public article renderer."""
from html import escape
import json

def planning_note(root):
    # This data-only JS module is a JSON object wrapped in one export. Parse
    # as JSON, never execute source or fetch an operator's promotional copy.
    source=(root/'assets/inca-planning-data.js').read_text(encoding='utf-8').strip()
    data=json.loads(source.removeprefix('export const incaPlanning = ').removesuffix(';'))
    out='<aside class="guide-start" data-inca-planning="2027"><details><summary>'+escape(data['title'])+'</summary><p>'+escape(data['intro'])+'</p>'
    out+='<table><caption>2027 visits · December 2026 release dates</caption><thead><tr>'+''.join('<th scope="col">'+escape(h)+'</th>' for h in data['headings'])+'</tr></thead><tbody>'
    for row in data['rows']:
        out+='<tr><th scope="row">'+escape(row[0])+'</th>'+''.join('<td>'+escape(cell)+'</td>' for cell in row[1:])+'</tr>'
    out+='</tbody></table>'+''.join('<p>'+escape(data[k])+'</p>' for k in ['calendar','trail','fee'])+'<ul>'
    out+=''.join('<li><a href="'+escape(url,quote=True)+'" rel="noopener noreferrer">'+escape(label)+'</a></li>' for label,url in data['sources'])
    return out+'</ul></details></aside>'
