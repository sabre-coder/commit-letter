// SPDX-License-Identifier: MIT
import Letter from '../bb/model.mjs';

const own=(row,name)=>row!==null&&typeof row==='object'&&Object.hasOwn(row,name);
const validID=id=>(typeof id==='string'&&id.trim()!=='')||Number.isSafeInteger(id);
const stale='Selection changed or incomplete. Select the rows again on one page.';
export function takeTitles({docs,query,selected,count,selectAll,collectionSlug,reportCollection,reportTitle,requirePublished}){
  if(!reportCollection||collectionSlug!==reportCollection||typeof requirePublished!=='boolean'||
      typeof reportTitle!=='string'||!/^[A-Za-z][A-Za-z0-9_]*$/.test(reportTitle))
    throw Error('Open the configured content list to review titles.');
  if(query?.groupBy||query?.trash||!Array.isArray(docs)||!(selected instanceof Map))
    throw Error('Use the normal, ungrouped list with the title column visible.');
  if(selectAll==='allAvailable')throw Error('Choose rows on one page. A selection across all pages cannot be used.');
  if(!count)throw Error('Tick one or more rows first.');
  if(!Number.isInteger(count)||!['some','allInPage'].includes(selectAll))throw Error(stale);
  if(count>40)throw Error('Choose at most 40 rows.');
  const pending=new Set();
  for(const [id,checked] of selected){
    if(checked===false)continue;
    if(!validID(id)||checked!==true)throw Error(stale);
    pending.add(id);
  }
  if(!pending.size||pending.size!==count)throw Error(stale);
  const seen=new Set(),titles=[];
  for(const doc of docs){
    if(!own(doc,'id')||!validID(doc.id)||seen.has(doc.id))throw Error(stale);
    seen.add(doc.id);
    if(!pending.delete(doc.id))continue;
    if(doc.deletedAt!=null||((requirePublished||own(doc,'_status'))&&doc._status!=='published'))
      throw Error('Deselect drafts and deleted rows. On a drafts collection, include the Status column and choose only published rows.');
    if(!own(doc,reportTitle)||typeof doc[reportTitle]!=='string')
      throw Error('Show the configured text column. Every selection needs a readable title in the current language.');
    const raw=doc[reportTitle];
    if(raw.length>440)throw Error('Each selected title must contain 1 to 220 characters.');
    const title=Letter.clean(raw);
    if(!title||Array.from(title).length>220)throw Error('Each selected title must contain 1 to 220 characters.');
    titles.push(title);
  }
  if(pending.size||titles.length!==count)throw Error(stale);
  // Never return row IDs, bodies, links, authors, original objects or selection state.
  return Object.freeze(titles);
}
