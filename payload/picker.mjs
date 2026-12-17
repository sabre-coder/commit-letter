// SPDX-License-Identifier: MIT
import {mount} from '../bb/panel.mjs'

const css=`
 :host{display:block;min-width:0;color-scheme:light;color:#16354a;font:15px/1.45 system-ui,sans-serif;margin-bottom:16px;container-type:inline-size}
 *{box-sizing:border-box}
 [hidden]{display:none!important}
 .box{border-radius:9px;border:1px solid #becdd4;background:white;overflow-wrap:anywhere}
 .bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px clamp(14px,3cqi,32px)}
 .text{flex:1 1 32ch}
 h2,p{margin:0}
 h2{font:600 16px/1.4 system-ui,sans-serif}
 p{color:#415865;font-size:14px;margin-top:3px}
 button{font:600 14px/1.5 system-ui,sans-serif;border:1px solid #9cabb3;padding:10px 14px;max-width:100%;background:#fff;color:#16354a;border-radius:6px;cursor:pointer}
 button:hover{background:#edf2f5}
 button:focus-visible{outline:3px solid #a04620;outline-offset:3px}
 .start{background:#155647;color:white;border-color:#155647}
 .start:hover{background:#16493e}
 .warning{color:#8e2f0f;font-weight:600}
 .confirm{background:#fff5df;border-top:1px solid #e8d1a1}
 .danger{color:#8e2f0f}
`
function node(tag,txt,cssClass){
  const el=document.createElement(tag)
  if(txt)el.textContent=txt
  if(cssClass)el.className=cssClass
  if(tag==='button')el.type='button'
  return el
}

export function mountPicker(host,getTitles){
  const outer=node('div')
  const root=outer.attachShadow({mode:'open'})
  const box=node('section','','box')
  box.setAttribute('aria-label','Client updates')
  const bar=node('div','','bar'),txt=node('div','','text')
  const description='Tick up to 40 content rows on this page. Review their titles before writing a client update.'
  const help=node('p',description),error=node('p','','warning')
  error.setAttribute('role','alert')
  const start=node('button','Review selected titles','start'),close=node('button','Close draft')
  const confirm=node('div','','bar confirm'),keep=node('button','Return to draft'),discard=node('button','Discard draft','danger')
  const body=node('div')
  const status=node('p')
  status.setAttribute('role','status')
  txt.append(node('h2','Client update'),help,status,error)
  bar.append(txt,start,close)
  confirm.append(node('div','Close and discard all edits? Save a copy first.','text'),keep,discard)
  box.append(bar,confirm,body)
  root.append(node('style',css),box)
  host.append(outer)
  let destroy=null
  close.hidden=confirm.hidden=true
  start.onclick=()=>{
    if(destroy)return
    error.textContent=''
    let titles
    try{titles=getTitles()}
    catch(e){error.textContent=e.message;return}
    destroy=mount(body,{titles})
    help.textContent='A snapshot of the selection. Changes in the list won’t update this draft. Save before navigating away.'
    status.textContent='Only the changes you tick go into the report.'
    start.hidden=true
    close.hidden=false
    close.focus()
  }
  close.onclick=()=>{confirm.hidden=false;keep.focus()}
  keep.onclick=()=>{confirm.hidden=true;close.focus()}
  discard.onclick=()=>{
    destroy?.()
    destroy=null
    close.hidden=confirm.hidden=true
    start.hidden=false
    help.textContent=description
    status.textContent=''
    start.focus()
  }
  return ()=>{destroy?.();outer.remove()}
}
