// SPDX-License-Identifier: MIT
import Letter from './model.mjs';

const maximums={project:72,period:50,summary:540,next:320};
const toPlain=line=>line.replace(/^\s*(?:[-+*]|\d{1,3}[.)])\s+/,'').replace(/^\s*\[[xX]\]\s+/,'').trim();

// Pasted change titles are candidates, never a command to include, run, or follow a link.
export function unpack(raw){
  if(typeof raw!=='string'||raw.length>20000)throw Error('Paste up to 20,000 characters at once.');
  const rows=[];
  let fence=null,ignored=0;
  for(const part of raw.split(/\r\n?|\n/)){
    const line=part.trim();
    if(!line)continue;
    const marker=line.match(/^(\x60{3,}|~{3,})/);
    if(fence){
      ignored++;
      if(marker&&marker[1][0]===fence[0]&&marker[1].length>=fence.length&&!line.slice(marker[1].length).trim())fence=null;
      continue;
    }
    if(marker){fence=marker[1];ignored++;continue;}
    if(/^#{1,6}(?:\s|$)|^(?:(?:[-*+]|\d{1,3}[.)])\s+)?\[ \](?:\s|$)|^---+$/.test(line)){ignored++;continue;}
    const plain=Letter.clean(toPlain(line));
    if(!plain){ignored++;continue;}
    if(plain.length>440||Array.from(plain).length>220)throw Error('Use at most 220 characters per change. Shorten long entries before adding.');
    rows.push(Letter.suggest(plain));
  }
  if(!rows.length)throw Error('No changes to review. Add one line per change. Headings, fenced code and unchecked tasks are skipped.');
  if(rows.length>40)throw Error('A letter can have at most 40 changes.');
  return {rows,ignored};
}

export function review(input,rows){
  if(!Array.isArray(rows)||rows.length>40)throw Error('Too many changes.');
  const fields={};
  for(const [key,limit] of Object.entries(maximums)){
    if(typeof input?.[key]!=='string'||input[key].length>limit)throw Error('Check the length of the project fields.');
    fields[key]=Letter.clean(input[key]);
  }
  const items=[];
  for(const row of rows){
    if(row?.include!==true)continue;
    if(!Letter.groups.includes(row.group)||typeof row.text!=='string')throw Error('Check the selected changes.');
    const text=Letter.clean(row.text);
    if(text.length>440||Array.from(text).length>220)throw Error('Shorten selected changes to 220 characters each.');
    items.push({group:row.group,text,include:true});
  }
  const doc=Letter.ready(fields,items);
  const text=[...Object.values(fields),...items.map(r=>r.text)].join(' ');
  if(/(?:[a-f\d]{8}-[\da-f]{4}|\b(?:api[ _-]?key|token|credential|bearer|not for sharing)\b|(?:^|\s)@[\w-]+)/i.test(text))
    doc.warnings.push('Check the selection for sensitive text before exporting.');
  const value=doc.error?null:{format:'reviewed-update/1',fields,items};
  return {doc,value,markdown:value?Letter.markdown(doc):''};
}

export function draft(template,reviewed){
  const slot='<template id="picked"></template>';
  if(!reviewed?.value||reviewed.doc?.error)throw Error('Review your update first.');
  if(typeof template!=='string'||template.split(slot).length!==2)throw Error('The offline template is missing.');
  // Project into the small schema again so no caller metadata enters the file.
  const {fields,items}=reviewed.value;
  const selected=review(fields,items);
  if(!selected.value||selected.markdown!==reviewed.markdown)throw Error('Review the update again before exporting.');
  const bytes=new TextEncoder().encode(JSON.stringify(selected.value));
  const encoded=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
  return template.replace(slot,'<template id="picked">'+encoded+'</template>');
}
