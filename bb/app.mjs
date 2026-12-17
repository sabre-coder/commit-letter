// SPDX-License-Identifier: MIT
import {createElement, useEffect, useRef} from 'react';
import {definePluginApp} from '@get-bb/plugin-sdk/app';
import {mount} from './panel.mjs';

function ClientUpdate() {
  const host=useRef(null);
  useEffect(()=>mount(host.current),[]);
  return createElement('div',{ref:host,style:{height:'100%',minHeight:0,overflow:'auto'}});
}

export default definePluginApp(app=>{
  app.slots.navPanel({
    id:'compose',title:'Commit Letter',icon:'FileText',path:'compose',component:ClientUpdate
  });
});
