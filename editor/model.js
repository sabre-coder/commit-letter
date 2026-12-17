'use strict';
const Letter=(()=>{
  const groups=Object.freeze(['New','Improved','Fixed','Maintenance']);
  const clean=value=>String(value??'').replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu,' ').replace(/\s+/gu,' ').trim();
  const issuePattern=/(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|\s)#[0-9]+\b|\b[A-Z]{2,8}-\d{1,8}\b|\b(?:secret|confidential|internal|private|password|staging|WIP|TODO|DO NOT SHIP)\b|\.env\b|(?:^|\s)(?:\/(?:Users|home|var|private|opt)\/|[A-Z]:\\)|\b[0-9a-f]{12,}\b)/i;
  function suggest(input){
    const s=clean(input);
    const prefix=s.match(/^(feat|fix|chore|perf|build|ci|test|docs|style|refactor|revert)(?:\([^()]{1,60}\))?!?:\s*(.+)$/i);
    const categories={feat:'New',fix:'Fixed',perf:'Improved',style:'Improved'};
    return {text:prefix?prefix[2].trim():s,group:prefix?(categories[prefix[1].toLowerCase()]??'Maintenance'):'Improved',include:false};
  }
  function parse(text){
    const rows=text.split(/[\r\n]+/).map(clean).filter(Boolean);
    if(!rows.length)throw Error('Enter at least one non-empty title.');
    if(rows.length>40)throw Error('A draft can have up to 40 changes.');
    if(rows.some(s=>s.length>440||[...s].length>220))throw Error('Keep each title to 220 characters or fewer.');
    return rows.map(suggest);
  }
  function ready(fields,items){
    const out={};
    for(const key of ['project','period','summary','next','company','client'])out[key]=clean(fields[key]);
    out.colour=['navy','green','plum','black'].includes(fields.colour)?fields.colour:'navy';
    out.sections=groups.map(label=>({label,values:items.filter(r=>r.include&&r.group===label).map(r=>clean(r.text))})).filter(g=>g.values.length);
    out.count=out.sections.reduce((n,g)=>n+g.values.length,0);
    const all=out.sections.flatMap(g=>g.values);
    out.warnings=[];
    if([out.project,out.period,out.company,out.client,out.summary,out.next,...all].some(v=>issuePattern.test(v)))out.warnings.push('Check for a private link, identifier, address or internal note.');
    if(new Set(all.map(v=>v.toLowerCase())).size!==all.length)out.warnings.push('Two selected changes have the same wording.');
    out.error=!out.project?'Give this update a project name.':!out.count?'Include at least one change.':all.some(v=>!v)?'Fill or exclude each empty change.':'';
    return out;
  }
  // Escape markup, embedded HTML and autolinks in the generated Markdown.
  const quote=v=>v.replace(/([\\`*_{}\[\]()<>#!+|~&:$@])/g,'\\$1').replace(/^(\d+)\./,'$1\\.');
  function markdown(d){
    if(d.error)throw Error(d.error);
    const parts=['# '+quote(d.project)];
    if(d.period)parts.push(quote(d.period));
    if(d.summary)parts.push(quote(d.summary));
    for(const g of d.sections)parts.push('## '+g.label+'\n\n'+g.values.map(v=>'- '+quote(v)).join('\n'));
    if(d.next)parts.push('## Next step\n\n'+quote(d.next));
    return parts.join('\n\n')+'\n';
  }
  const sample=()=>({
    fields:{project:'Harbour Store',period:'1–7 June 2026',company:'Elm Studio',client:'Harbour Goods',colour:'navy',
      summary:'Customers can now retrieve a receipt after checkout. We also simplified the pickup instructions and corrected the store hours on Sundays.',
      next:'Please choose a pickup window for the summer schedule by Friday.'},
    items:[
      {group:'New',text:'Added a receipt download to the order confirmation page.',include:true},
      {group:'Improved',text:'Put the collection address and pickup time together in one place.',include:true},
      {group:'Fixed',text:'Corrected the Sunday closing time shown on mobile.',include:true},
      {group:'Maintenance',text:'Updated internal checks for order totals.',include:false}]
  });
  return Object.freeze({groups,suggest,parse,ready,markdown,sample,clean});
})();
if(typeof module!=='undefined' && module.exports)module.exports=Letter;
