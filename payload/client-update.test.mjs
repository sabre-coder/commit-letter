// SPDX-License-Identifier: MIT
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clientUpdate} from './index.mjs'
import {takeTitles} from './selection.mjs'

const target={collection:'pages'}
const collection={
  slug:'pages',fields:[{name:'title',type:'text'}],
  admin:{description:'Keep',components:{beforeListTable:['/Other'],afterListTable:['/Keep']}},
  access:{read:()=>false},versions:{drafts:{autosave:true}}
}
const config={collections:[{slug:'other'},collection],admin:{importMap:{baseDir:'custom'}}}
const add=clientUpdate(target)
const patched=add(config)
const component=patched.collections[1].admin.components.beforeListTable[1]
const docs=[
  {id:8,title:'Seasonal\t delivery',_status:'published',body:'Private note'},
  {id:'8',title:'Contact',_status:'published',author:'Private author'},
  {id:'s23',title:'Embargoed',_status:'draft'}
]
const selection={
  ...component.clientProps,collectionSlug:'pages',docs,selectAll:'some',count:2,
  selected:new Map([['8',true],['s23',false],[8,true]])
}
const choose=input=>takeTitles({...selection,...input})

test('adds a single display slot and preserves access, data model and other components',()=>{
  assert.deepEqual(config.collections[1].admin.components.beforeListTable,['/Other'])
  assert.equal(patched.admin,config.admin)
  assert.equal(patched.collections[0],config.collections[0])
  const c=patched.collections[1]
  for(const name of ['access','fields','versions'])assert.equal(c[name],collection[name])
  assert.equal(c.admin.description,'Keep')
  assert.deepEqual(c.admin.components.afterListTable,['/Keep'])
  assert.equal(c.admin.components.beforeListTable[0],'/Other')
  assert.deepEqual(component,{path:'/commit-letter/payload/ClientUpdate.mjs',
    clientProps:{reportCollection:'pages',reportTitle:'title',requirePublished:true}})
  assert.throws(()=>add(patched),/already/)
})
test('only explicit content lists with single visible text headings qualify',()=>{
  assert.throws(()=>clientUpdate())
  assert.throws(()=>clientUpdate({collection:'missing'})(config))
  for(const key of ['auth','upload','folders','trash'])
    assert.throws(()=>add({collections:[{...collection,[key]:true}]}))
  for(const patch of [{hasMany:true},{hidden:true},{admin:{hidden:true}},{type:'richText'},{type:'relationship'},{name:'heading'}])
    assert.throws(()=>add({collections:[{...collection,fields:[{name:'title',type:'text',...patch}]}]}))
  for(const titleField of ['admin.secret','__proto__','id','updatedAt',''])
    assert.throws(()=>clientUpdate({...target,titleField}))
  for(const component of ['//example.com/app.mjs','https://store.invalid','/../file.mjs','app.jsx'])
    assert.throws(()=>clientUpdate({...target,component}))
})
test('supports an explicit heading field and non-drafts collections',()=>{
  const opts={...target,titleField:'heading',component:'/vendor/ClientUpdate.mjs'}
  const c=clientUpdate(opts)({collections:[{slug:'pages',fields:[{name:'heading',type:'text'}]}]})
  const slot=c.collections[0].admin.components.beforeListTable[0]
  assert.equal(slot.path,opts.component)
  assert.equal(slot.clientProps.requirePublished,false)
  const rows=[{id:8,title:'Ignored',heading:'Headline'},{id:'8',heading:'Headline'}]
  assert.deepEqual(choose({...slot.clientProps,docs:rows,selectAll:'allInPage'}),['Headline','Headline'])
})
test('list order and strict ID type are preserved, no extra fields leave the picker',()=>{
  assert.deepEqual(choose(),['Seasonal delivery','Contact'])
  assert.deepEqual(choose({selected:new Map([['8',true]]),count:1}),['Contact'])
  const safe=[...docs]
  safe[0]={id:8,title:'Visible',_status:'published',get body(){throw Error('read a body')}}
  safe[2]={id:'s23',get title(){throw Error('read an unselected title')}}
  assert.deepEqual(choose({docs:safe}),['Visible','Contact'])
  assert.ok(Object.isFrozen(choose()))
})
test('refuses unknown collection, stale pages, grouping and cross-page selection',()=>{
  for(const state of [{collectionSlug:'hidden'},{count:0},{count:1},{docs:[]},{docs:null},{selectAll:'none'},
    {selected:new Map([['8',true],['unknown',true]])},{selectAll:'allAvailable'},{selected:null},
    {docs:[docs[0],docs[0]]},{docs:[...docs,{id:'8'}]},{selected:new Map([['8',1],[8,true]])},
    {query:{groupBy:'author'}},{query:{trash:true}},{requirePublished:undefined}])
    assert.throws(()=>choose(state))
})
test('no partial update if any chosen title is unavailable, a draft or deleted',()=>{
  for(const changes of [{_status:'draft'},{_status:undefined},{deletedAt:'2025-01-01T00:00:00Z'},
      {title:null},{title:[]},{title:{en:'Hello'}},{title:'\u200b\u202d'},{title:'x'.repeat(221)}]){
    assert.throws(()=>choose({docs:[docs[0],{...docs[1],...changes}]}))
  }
  assert.throws(()=>choose({docs:[docs[0],{id:'8',title:'Test'}]}))
  assert.throws(()=>choose({requirePublished:false,docs:[docs[0],{...docs[1],_status:'draft'}]}))
})
test('normalises line breaks, leaves names literal and handles 220 Unicode characters',()=>{
  const html='feat: <b>What\nchanged?</b>'
  const out=choose({docs:[{...docs[0],title:html},{...docs[1],title:'🐳'.repeat(220)}]})
  assert.deepEqual(out,['feat: <b>What changed?</b>','🐳'.repeat(220)])
})
test('all 1,024 subsets produce exactly the selected titles or reject the empty set',()=>{
  const rows=Array.from({length:10},(_,id)=>({id,title:'Page '+id,_status:'published'}))
  for(let mask=0;mask<1024;mask++){
    const selected=new Map(rows.map(r=>[r.id,!!(mask&(1<<r.id))]))
    const names=rows.filter(r=>selected.get(r.id)).map(r=>r.title)
    const input={selected,docs:rows,count:names.length}
    if(mask)assert.deepEqual(choose(input),names)
    else assert.throws(()=>choose(input))
  }
})
test('allows 40, rejects 41 and never clips a selection',()=>{
  for(const count of [40,41]){
    const rows=Array.from({length:count},(_,id)=>({id,title:'Article '+id,_status:'published'}))
    const input={docs:rows,selected:new Map(rows.map(r=>[r.id,true])),count,selectAll:'allInPage'}
    if(count===40)assert.equal(choose(input).length,count)
    else assert.throws(()=>choose(input),/40/)
  }
})
