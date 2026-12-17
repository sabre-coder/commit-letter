const assert=require('node:assert/strict');
const {test}=require('node:test');
const {clean,groups,suggest,parse,ready,markdown,sample}=require('../editor/model.js');

test('category suggestions require an explicit opt-in',()=>{
  for(const [prefix,group] of [['feat(scope)!','New'],['fix','Fixed'],['docs','Maintenance'],['style','Improved']]){
    assert.deepEqual(suggest(prefix+': Add an option'),{text:'Add an option',group,include:false});
  }
  assert.equal(suggest('client: text').text,'client: text');
  assert.equal(suggest('fix: ').text,'fix:');
});
test('accepts LF, CRLF, CR, accents and spaces',()=>{
  assert.deepEqual(parse(' title \r\n\rfix: 支払い\n\n add café  ').map(o=>o.text),['title','支払い','add café']);
  assert.equal(clean(' t\u202e\t\x1bs\0\n'),'t s');
});
test('enforces predictable paste limits',()=>{
  for(const s of ['','  \n','x\n'.repeat(41),'A'.repeat(221),'🔍'.repeat(221)])assert.throws(()=>parse(s));
  assert.equal(parse('🔍'.repeat(220)).length,1);
  assert.equal(parse('x\n'.repeat(40)).length,40);
});
test('the fictional Markdown is portable',()=>{
  const {fields,items}=sample();
  const report=ready(fields,items);
  assert.equal(report.count,3);
  const out=markdown(report);
  assert.ok(out.startsWith('# Harbour Store\n\n1–7 June 2026'));
  for(const part of ['## New','## Fixed','## Improved','## Next step'])assert(out.includes(part));
  assert(!/Elm Studio|internal checks|Harbour Goods/.test(out));
});
test('empty changes and missing project block export',()=>{
  const {fields,items}=sample();
  assert.throws(()=>markdown(ready({},items)));
  assert.throws(()=>markdown(ready(fields,[])));
  items[0].text='\t';
  assert.throws(()=>markdown(ready(fields,items)));
  items[0].include=false;
  assert.equal(ready(fields,items).error,'');
});
test('suggest a review without changing selected wording',()=>{
  for(const text of ['Private','@john@example.invalid','#721','check https://example.invalid','TSK-2','/Users/me/work','a2c464ecffff1000']){
    const report=ready({project:'Clean'},[{text,group:'New',include:true}]);
    assert.equal(report.warnings.length,1,text);
    assert.equal(report.sections[0].values[0],text);
  }
  const report=ready({project:'ABC'},['Blue','blue'].map(text=>({text,group:'New',include:true})));
  assert.equal(report.warnings.length,1);
  assert.equal(report.count,2);
});
test('escape Markdown links and formatting',()=>{
  const output=markdown(ready({project:'<script>',summary:'[click](https://example.invalid)'},[{include:true,text:'_special_ <b> *strong*',group:'Fixed'}]));
  assert(!output.includes('<script>'));
  assert(!output.includes('[click]('));
  assert(output.includes('\\<b\\>'));
  assert(output.includes('\\*strong\\*'));
});
test('only selected rows enter either report for 1024 combinations',()=>{
  for(let mask=0;mask<1024;mask++){
    const rows=Array.from({length:10},(_,n)=>({group:groups[n%4],include:Boolean(mask & (1<<n)),text:'unique change '+n}));
    const report=ready({project:'For review'},rows);
    const body=JSON.stringify(report);
    const file=mask?markdown(report):'';
    for(const row of rows){
      assert.equal(body.includes(row.text),row.include);
      assert.equal(file.includes(row.text),row.include);
    }
  }
});
