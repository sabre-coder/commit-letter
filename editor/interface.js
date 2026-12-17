'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const make=(tag,text=null,cls='')=>{
    const el=document.createElement(tag);
    if(text!==null)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const keys=['project','period','summary','next','client','company','colour'];
  const sample=Letter.sample();
  const standard=JSON.stringify(Letter.ready(sample.fields,sample.items));
  let rows=[], data, demo=false, stage='blank', error=false;
  const dialog=id=>$(id).showModal();
  const close=id=>$(id).close();
  function renderReport(){
    const article=$('report');
    article.replaceChildren();article.dataset.ink=data.colour;
    const top=make('div',null,'paperTop');
    top.append(make('span',data.company||'Project update'),make('span',data.period));
    article.append(top);
    if(data.client) article.append(make('p','Prepared for '+data.client,'prepared'));
    article.append(make('h3',data.project||'Project update'));
    if(data.summary)article.append(make('p',data.summary,'intro'));
    for(const section of data.sections){
      const ul=make('ul');
      for(const title of section.values)ul.append(make('li',title||'Missing text'));
      const group=make('div',null,'section');
      group.append(make('h4',section.label),ul);
      article.append(group);
    }
    if(!data.sections.length)article.append(make('p','Select a change to see it here.','empty'));
    if(data.next){
      const next=make('div',null,'next');
      next.append(make('h4','Next step'),make('p',data.next));article.append(next);
    }
  }
  function guard(){
    const blocked=!data||error||Boolean(data.error)||!$('reviewed').checked;
    $('md').disabled=blocked;$('pdf').disabled=blocked;
    $('confirmPrint').disabled=blocked||!$('paid').checked;
    $('status').textContent=error?'Check file':blocked?'Review':'Ready';
  }
  function changed(){
    if(stage==='sample')stage='edited';
    redraw();
  }
  function redraw(){
    data=Letter.ready(Object.fromEntries(keys.map(k=>[k,$(k).value])),rows);
    demo=JSON.stringify(data)===standard;
    $('reviewed').checked=false;
    $('n').textContent=data.count+' of '+rows.length;
    $('add').disabled=rows.length>=40;
    $('add').textContent=stage==='sample'?'+ Start with a blank change':'+ Add a change';
    $('origin').textContent=demo?'Fictional sample':stage==='edited'?'Edited sample':stage==='git'?'Local Git draft':'Your draft';
    if(stage==='edited'&&!demo)data.warnings.unshift('This began as an example. Replace sample names, branding and changes before sharing.');
    $('problems').textContent=error?'Unable to open the draft. Start blank or regenerate your working copy.':data.error||data.warnings.join(' ');
    $('feedback').textContent='';
    $('terms').textContent=demo?'Print this example free. Real reports cost 6,400 sats or 0.0021 ETH once per author, plus wallet fees. Turn off browser headers and footers before printing.':
        'Markdown is free. Printing a real update costs 6,400 sats or 0.0021 ETH once per author, plus wallet fees. Review the licence or use an existing one when printing.';
    guard();renderReport();
  }
  function renderRows(){
    const choices=$('choices');choices.replaceChildren();
    rows.forEach((row,i)=>{
      const wrap=make('div',null,'choice');
      const bar=make('div',null,'pickbar');
      const label=make('label',null,'tick');
      const check=make('input');check.type='checkbox';check.checked=row.include;
      check.setAttribute('aria-label','Include change '+(i+1));
      label.append(check,make('span','Include'));
      const kind=make('select');kind.setAttribute('aria-label','Section for change '+(i+1));
      for(const group of Letter.groups)kind.add(new Option(group,group,false,group===row.group));
      const remove=make('button','Remove','quiet');
      remove.setAttribute('aria-label','Remove change '+(i+1));
      bar.append(label,kind,remove);
      const edit=make('textarea');edit.value=row.text;edit.rows=2;edit.maxLength=440;
      edit.setAttribute('aria-label','Change '+(i+1));
      edit.placeholder='Describe the result';
      edit.dir='auto';
      wrap.dataset.included=String(row.include);
      check.onchange=()=>{row.include=check.checked;wrap.dataset.included=String(row.include);changed();};
      edit.oninput=()=>{row.text=edit.value;changed();};
      kind.onchange=()=>{row.group=kind.value;changed();};
      remove.onclick=()=>{
        rows.splice(i,1);renderRows();changed();
        (choices.children[Math.min(i,rows.length-1)]?.querySelector('textarea')||$('add')).focus();
      };
      wrap.append(bar,edit);choices.append(wrap);
    });
  }
  function load(fields,values,kind){
    for(const key of keys)$(key).value=fields[key]??(key==='colour'?'navy':'');
    rows=values;stage=kind;error=false;
    $('private').textContent=kind==='git'?'This private file retains the original selected titles. Only share a reviewed export. No changes are saved automatically.':
      'Use the sample or your own titles. This editor keeps changes in memory until you close the page.';
    renderRows();redraw();
  }
  for(const key of keys)$(key).addEventListener('input',changed);
  $('add').onclick=()=>{
    if(rows.length>=40)return;
    if(stage==='sample')load({},[],'blank');
    rows.push({include:false,group:'Improved',text:''});
    renderRows();changed();$('choices').lastElementChild.querySelector('textarea').focus();
  };
  $('guide').onclick=$('rules').onclick=()=>dialog('info');
  $('reset').onclick=()=>dialog('resetDialog');
  $('confirmReset').onclick=()=>{close('resetDialog');load({},[],'blank');$('project').focus();};
  $('reviewed').onchange=guard;
  $('paste').onclick=()=>{
    $('subjects').value='';$('bulkIssue').textContent='';
    $('import').textContent=stage==='sample'?'Replace sample with titles':'Add titles';
    dialog('bulk');$('subjects').focus();
  };
  $('import').onclick=()=>{
    try {
      const additions=Letter.parse($('subjects').value);
      if(stage!=='sample'&&additions.length+rows.length>40)throw Error('A draft can have up to 40 changes.');
      const start=stage==='sample'?0:rows.length;
      if(stage==='sample')load({},additions,'blank');
      else{rows.push(...additions);renderRows();changed();}
      $('subjects').value='';close('bulk');
      $('choices').children[start].querySelector('textarea').focus();
    }catch(e){$('bulkIssue').textContent=e.message;}
  };
  for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
  $('md').onclick=()=>{
    if($('md').disabled)return;
    const blob=new Blob([Letter.markdown(data)],{type:'text/markdown;charset=utf-8'});
    const a=make('a');a.href=URL.createObjectURL(blob);a.download='project-update.md';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),20000);
    $('feedback').textContent='Check Downloads for project-update.md. Review it before sending.';
  };
  function printReport(){
    if($('pdf').disabled||(!demo&&!$('paid').checked))return;
    document.body.classList.add('printing');
    document.title='Project update';
    try{window.print();}finally{
      document.title='Commit Letter · Private editor';
      document.body.classList.remove('printing');
    }
  }
  $('pdf').onclick=()=>demo?printReport():dialog('payment');
  $('confirmPrint').onclick=()=>{
    if($('confirmPrint').disabled)return;
    close('payment');printReport();
  };
  $('currency').onchange=()=>{
    for(const name of ['bitcoin','ethereum'])$(name).hidden=$('currency').value!==name;
  };
  $('paid').checked=false;$('paid').onchange=guard;$('currency').onchange();
  const encoded=$('picked').content.textContent.trim();
  if(!encoded)load(sample.fields,sample.items,'sample');
  else try{
    const entries=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))));
    if(!Array.isArray(entries)||entries.length<1||entries.length>40||!entries.every(e=>
       typeof e?.subject==='string'&&e.subject.length<=440&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)))throw Error();
    const dates=entries.map(e=>e.date).sort();
    load({period:dates[0]===dates.at(-1)?dates[0]:dates[0]+' – '+dates.at(-1)},entries.map(e=>Letter.suggest(e.subject)),'git');
  }catch{
    load({},[],'blank');error=true;redraw();
  }
})();
