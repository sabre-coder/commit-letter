// SPDX-License-Identifier: MIT
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import Letter from '../bb/model.mjs';
import {draft,review,unpack} from '../bb/review.mjs';
import offline from '../bb/offline.mjs';
import plugin from '../bb/server.mjs';

const sample=Letter.sample();
const base={project:'Bookshop',period:'May',summary:'Published',next:'Approve size'};
function decode(file){
  const slot=/<template id="picked">([a-zA-Z0-9+/=]+)<\/template>/g;
  const data=Array.from(file.matchAll(slot));assert.equal(data.length,1);
  return JSON.parse(Buffer.from(data[0][1],'base64').toString('utf8'));
}

test('Headings, fenced code, unchecked to-dos and separators stay out',()=>{
  const code=String.fromCharCode(96).repeat(3);
  const body=['# Sunday','- [ ] wait for partner','- [x] fix: correct Sunday hours','---',code+'js','secret',code,'* [X] feat: show map','1. perfume','~~~','private','~~~'].join('\r\n');
  const {rows,ignored}=unpack(body);
  assert.equal(ignored,9);
  assert.deepEqual(rows.map(r=>[r.group,r.text,r.include]),[['Fixed','correct Sunday hours',false],['New','show map',false],['Improved','perfume',false]]);
});
test('No export before selection and a project name',()=>{
  const rows=unpack('- fix: corrected time').rows;
  assert.equal(review(base,rows).value,null);
  rows[0].include=true;
  assert.equal(review({...base,project:''},rows).value,null);
  assert.equal(review(base,rows).value.items[0].text,'corrected time');
  assert.throws(()=>draft(offline,review({...base,project:''},rows)));
});
test('The offline file contains only selected edits and the four public fields',()=>{
  const malicious='</template></script><img src=x onerror=alert(1)> · 台北 🌐';
  const rows=[{text:malicious,group:'New',include:true,original:'do not include'}, {text:'nope',group:'Fixed',include:false}];
  const result=review({...base,secret:'do not include'},rows);
  const file=draft(offline,result);
  assert.deepEqual(decode(file),{format:'reviewed-update/1',fields:base,items:[{text:malicious,group:'New',include:true}]});
  assert(!file.includes(malicious));assert(result.markdown.includes('\\<img'));assert(!/(?<!\\)<img/.test(result.markdown));
  assert(!result.markdown.includes('nope'));
  result.value.items[0].text='changed after review';
  assert.throws(()=>draft(offline,result),/Review/);
});
test('Selection in all 1024 combinations agrees with both exported formats',()=>{
  const rows=Array.from({length:10},(_,i)=>({text:'CHANGE'+i+'END',group:Letter.groups[i%4]}));
  for(let mask=0;mask<1024;mask++){
    rows.forEach((r,i)=>r.include=Boolean(mask&(1<<i)));
    const result=review(base,rows);
    if(!mask){assert.equal(result.value,null);continue;}
    const data=decode(draft(offline,result));
    for(const row of rows){
      assert.equal(result.markdown.includes(row.text),row.include);
      assert.equal(data.items.some(a=>a.text===row.text),row.include);
    }
  }
});
test('Limits reject excess paste, oversized requests and very long entries',()=>{
  for(const x of [null,'','# Header\n- [ ] test','z'.repeat(221),'a\n'.repeat(41),' '.repeat(20001)])assert.throws(()=>unpack(x));
  assert.equal(unpack('- 🌐\n'.repeat(40)).rows.length,40);
  assert.throws(()=>review({...base,period:'1'.repeat(51)},[]));
  assert.throws(()=>review(base,[{include:true,group:'New',text:'x'.repeat(221)}]));
  assert.throws(()=>review(base,[{include:true,group:'anything',text:'x'}]));
  assert.throws(()=>draft('',review(sample.fields,sample.items)));
});
test('Potential internal notes are flagged only when selected',()=>{
  const rows=[{text:'A new map',include:true,group:'New'},{text:'Internal note TICKET-438',include:false,group:'Fixed'}];
  assert.equal(review(base,rows).doc.warnings.length,0);
  rows[1].include=true;assert(review(base,rows).doc.warnings.length);
  rows[1].text='check api key';assert(review(base,rows).doc.warnings.length);
});
test('Server activation never reads host services',async()=>{
  await plugin(new Proxy({},{get(){throw Error('unexpected API use');}}));
});
test('Manifest is UI-only and standalone model matches the original',()=>{
  const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  assert.deepEqual(pkg.bb.skills,[]);assert.equal(pkg.bb.server,'./bb/server.mjs');
  assert.equal(pkg.bb.app,'./bb/app.mjs');assert(!pkg.dependencies&&!pkg.scripts);
  assert.equal(pkg.name,'bb-plugin-commit-letter');
  const common=readFileSync(new URL('../editor/model.js',import.meta.url),'utf8').split("if(typeof module!=='undefined'")[0];
  assert(readFileSync(new URL('../bb/model.mjs',import.meta.url),'utf8').includes(common));
});
