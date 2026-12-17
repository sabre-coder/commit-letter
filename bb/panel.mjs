// SPDX-License-Identifier: MIT
import css from './styles.mjs';
import editor from './offline.mjs';
import Letter from './model.mjs';
import {unpack,review,draft} from './review.mjs';

const view=`<main class="wrap">
 <header class="bar">
  <div class="identity">
   <svg aria-hidden="true" class="mark" viewBox="0 0 36 39" fill="none">
    <path d="M4 3H24L32 11V35H4Z" fill="#fff" stroke="#142f46" stroke-width="2.2"/>
    <path d="M24 4V12H31M10 12H18M10 18H25M10 24H22" stroke="#142f46" stroke-width="2.1"/>
    <path d="M19 31L23 28L27 31L34 23" stroke="#166456" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
   </svg>
   <h1>Commit Letter</h1>
   <span class="tag" id="mode">New update</span>
  </div>
  <div class="actions">
   <button id="example">Use example</button>
   <button id="clear" class="light">Start blank</button>
  </div>
 </header>
 <div id="confirm" class="confirm" hidden>
  <p>Discard this draft and all pasted notes? This cannot be undone.</p>
  <div class="actions"><button id="cancel">Keep editing</button><button id="erase" class="primary">Discard and start blank</button></div>
 </div>
 <div class="area">
  <section class="panel" aria-labelledby="editTitle">
    <h2 id="editTitle">Write a client update</h2>
    <p class="note">Choose what changed and what needs a decision.</p>
    <div class="fields">
     <label>Project<input type="text" id="project" autocomplete="off" maxlength="72" placeholder="Project name"></label>
     <label>Reporting period<input type="text" id="period" autocomplete="off" maxlength="50" placeholder="8–14 June"></label>
    </div>
    <label>Summary <small>· optional</small><textarea id="summary" maxlength="540" rows="2" autocomplete="off" placeholder="What changed for the client?"></textarea></label>
    <div class="line heading">
     <h2>Changes</h2>
     <button class="light" id="add">+ Write one</button>
    </div>
    <p class="note">Only ticked changes go into the update. Edit their wording here.</p>
    <div id="rows"></div>
    <details id="import" open>
     <summary>Paste project notes</summary>
     <p class="note">One change per line. Skip private details. Headings, fenced code and unchecked tasks are ignored. New changes start unchecked.</p>
     <label for="titles">Notes or commit titles</label>
     <textarea id="titles" rows="5" autocomplete="off" placeholder="Paste bullet points or commit titles here"></textarea>
     <button id="load">Add for review</button>
     <p id="importProblem" class="warning" role="alert"></p>
    </details>
    <p class="status" role="status" id="added"></p>
    <div class="rule"></div>
    <label>Next step <small>· optional</small><textarea id="next" rows="2" autocomplete="off" maxlength="320" placeholder="What should happen next?"></textarea></label>
  </section>
  <section class="review" aria-labelledby="previewTitle">
   <div class="tagline">
    <h2 id="previewTitle" class="eyebrow">Client preview</h2>
    <span id="count" aria-live="polite">0 of 0 changes</span>
   </div>
   <article id="sheet" class="sheet"></article>
   <div class="export">
    <p class="warning" role="alert" id="warning"></p>
    <label class="check"><input type="checkbox" id="reviewed">I’ve reviewed this update for accuracy and privacy.</label>
    <div class="actions">
     <button id="copy" disabled>Copy Markdown</button>
     <button class="primary" id="save" disabled>Save Markdown</button>
    </div>
    <p class="status" id="message" role="status"></p>
    <textarea id="fallback" hidden readonly aria-label="Markdown for manual copy" rows="6"></textarea>
    <details id="more">
     <summary>Branded PDF or print</summary>
     <p class="note">Save a private, editable HTML draft with only the previewed content. Open it in a browser to add client and studio names. Keep the draft to yourself.</p>
     <p class="note">Drafts and Markdown are free. Printing your own update in this layout requires one author licence of 6,400 sats or 0.0021 ETH, plus wallet fees. Existing Commit Letter licences apply. Payment details are in the offline editor.</p>
     <button id="draft" class="download" disabled>Save private HTML draft</button>
    </details>
   </div>
  </section>
 </div>
 <footer class="bottom">
  <p class="note">Save before leaving this panel. It uses only the text you enter and keeps no draft history.</p>
  <span class="eyebrow">Markdown is free</span>
 </footer>
</main>`;

function el(tag,value,cls){
  const node=document.createElement(tag);
  if(value!==undefined)node.textContent=value;
  if(cls)node.className=cls;
  return node;
}
function paint(sheet,doc){
  const head=el('div',undefined,'over');
  head.append(el('span','Project update','kicker'),el('span',doc?.period??''));
  sheet.replaceChildren(head,el('h3',doc?.project||'Your project'));
  if(doc?.summary)sheet.append(el('p',doc.summary));
  for(const group of doc?.sections??[]){
    const ul=el('ul');
    for(const text of group.values)ul.append(el('li',text||'Missing change'));
    sheet.append(el('h4',group.label),ul);
  }
  if(!doc?.count)sheet.append(el('p','Selected changes will appear here.','placeholder'));
  if(doc?.next){
    const block=el('div',undefined,'request');
    block.append(el('h4','Next step'),el('p',doc.next));
    sheet.append(block);
  }
}
function save(text,mime,name,parent){
  const link=el('a');
  const url=URL.createObjectURL(new Blob([text],{type:mime+';charset=utf-8'}));
  link.href=url;link.download=name;
  parent.append(link);
  try {link.click();}
  finally {link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
}

export function mount(host,{titles}={}){
  const box=el('div');
  const root=box.attachShadow({mode:'open'});
  const style=el('style',css);
  const template=el('template');
  // Static, author-controlled markup only. Notes enter through textContent and value.
  template.innerHTML=view;
  root.append(style,template.content.cloneNode(true));host.append(box);
  const get=id=>root.getElementById(id);
  const keys=['project','period','summary','next'];
  let items=[],sample=false,edited=false,record=null;
  const fields=()=>Object.fromEntries(keys.map(k=>[k,get(k).value]));
  const busy=()=>keys.some(k=>get(k).value!=='')||items.length>0||Boolean(get('titles').value);
  const allowed=()=>Boolean(record?.value)&&get('reviewed').checked&&get('confirm').hidden;
  function controls(){
    for(const id of ['copy','save','draft'])get(id).disabled=!allowed();
    get('example').disabled=busy();
    get('add').disabled=items.length>=40;
  }
  function draw(change=true){
    if(change&&sample)edited=true;
    get('mode').textContent=sample?(edited?'Edited example':'Fictional example'):(busy()?'Your draft':'New update');
    get('reviewed').checked=false;get('message').textContent='';
    get('fallback').value='';get('fallback').hidden=true;
    let issue='';
    try{record=review(fields(),items);}
    catch(err){issue=err.message;record=null;}
    paint(get('sheet'),record?.doc);
    get('count').textContent=(record?.doc.count??0)+' of '+items.length+' changes';
    if(sample&&edited)issue+=' Replace the example details before sharing.';
    if(busy()&&record?.doc.error)issue+=' '+record.doc.error;
    get('warning').textContent=[issue.trim(),...(record?.doc.warnings??[])].filter(Boolean).join(' ');
    get('reviewed').disabled=!record?.value;controls();
  }
  function rows(){
    const target=get('rows');target.replaceChildren();
    items.forEach((row,i)=>{
      const card=el('div',undefined,'entry');
      card.dataset.active=String(row.include);
      const head=el('div',undefined,'rowhead'),label=el('label',undefined,'check');
      const check=el('input');check.type='checkbox';check.checked=row.include;
      check.setAttribute('aria-label','Include change '+(i+1));
      label.append(check,'Include');
      const group=el('select');group.setAttribute('aria-label','Section for change '+(i+1));
      for(const category of Letter.groups)group.add(new Option(category,category,false,category===row.group));
      const remove=el('button','Remove','remove light');remove.setAttribute('aria-label','Remove change '+(i+1));
      const text=el('textarea');
      text.setAttribute('aria-label','Wording for change '+(i+1));text.rows=2;text.value=row.text;
      text.autocomplete='off';text.maxLength=440;
      head.append(label,group,remove);card.append(head,text);target.append(card);
      check.onchange=()=>{row.include=check.checked;card.dataset.active=String(row.include);draw();};
      group.onchange=()=>{row.group=group.value;draw();};
      text.oninput=()=>{row.text=text.value;draw();};
      remove.onclick=()=>{
        items.splice(i,1);rows();get('added').textContent='';draw();
        (target.children[Math.min(i,items.length-1)]?.querySelector('textarea')||get('add')).focus();
      };
    });
  }
  function reset(example){
    sample=example;edited=false;
    const data=sample?Letter.sample():{fields:{},items:[]};
    for(const k of keys)get(k).value=data.fields[k]??'';
    items=data.items;get('titles').value='';
    get('import').open=!sample;
    get('importProblem').textContent='';get('added').textContent='';
    get('confirm').hidden=true;get('more').open=false;
    rows();draw(false);
  }
  get('example').onclick=()=>{if(!busy()){reset(true);get('project').focus();}};
  get('clear').onclick=()=>{
    if(!busy()){reset(false);get('project').focus();return;}
    get('confirm').hidden=false;controls();get('cancel').focus();
  };
  get('cancel').onclick=()=>{get('confirm').hidden=true;controls();get('clear').focus();};
  get('erase').onclick=()=>{reset(false);get('project').focus();};
  for(const k of keys)get(k).oninput=()=>draw();
  get('reviewed').onchange=controls;
  get('titles').oninput=()=>{get('added').textContent='';get('importProblem').textContent='';controls();};
  get('add').onclick=()=>{
    if(items.length>=40)return;
    items.push({text:'',group:'Improved',include:false});
    get('added').textContent='';rows();draw();get('rows').lastElementChild.querySelector('textarea').focus();
  };
  get('load').onclick=()=>{
    try{
      const imported=unpack(get('titles').value);
      if(items.length+imported.rows.length>40)throw Error('Up to 40 changes in total. Remove entries or paste fewer lines.');
      const first=items.length;
      items.push(...imported.rows);
      get('titles').value='';get('importProblem').textContent='';
      get('import').open=false;
      get('added').textContent='Added '+imported.rows.length+' for review. Skipped '+imported.ignored+' lines.';
      rows();draw();get('rows').children[first].querySelector('input').focus();
    }catch(err){get('importProblem').textContent=err.message;}
  };
  get('copy').onclick=async()=>{
    if(!allowed())return;
    const current=record;
    try{
      await navigator.clipboard.writeText(current.markdown);
      if(record===current)get('message').textContent='Markdown copied. Check the recipient before sharing.';
    }catch{
      if(record!==current||!allowed())return;
      const text=get('fallback');text.hidden=false;text.value=current.markdown;
      text.focus();text.select();get('message').textContent='Select and copy the Markdown below.';
    }
  };
  for(const button of ['save','draft'])get(button).onclick=()=>{
    if(!allowed())return;
    try{
      if(button==='save')save(record.markdown,'text/markdown','client-update.md',root);
      else save(draft(editor,record),'text/html','private-client-update.html',root);
      get('message').textContent=button==='save'?'Check Downloads for client-update.md.':'Open private-client-update.html locally. Keep this draft private.';
    }catch{get('message').textContent='The file could not be prepared. Try Copy Markdown.';}
  };
  reset(false);
  if(titles){
    const main=get('mode').closest('main');
    const region=el('section',undefined,'wrap');
    region.setAttribute('aria-label','Commit Letter editor');
    region.append(...main.childNodes);
    main.replaceWith(region);
    region.querySelector('.panel .note').textContent='Rewrite each title as a change you verified. Choose the correct section. A title alone doesn’t establish what changed.';
    root.querySelector('footer .note').textContent='Save before leaving. Imported titles and edits stay in this tab until you save or copy.';
    items=titles.map(text=>({text,group:'Improved',include:false}));
    get('import').open=false;
    rows();draw(false);
  }
  return ()=>{items=[];record=null;box.remove();};
}
