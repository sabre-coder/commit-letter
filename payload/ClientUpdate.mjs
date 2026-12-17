'use client'
// SPDX-License-Identifier: MIT
import {createElement,useRef,useEffect} from 'react'
import {useListQuery,useSelection} from '@payloadcms/ui'
import {mountPicker} from './picker.mjs'
import {takeTitles} from './selection.mjs'

export default function ClientUpdate({collectionSlug,reportCollection,reportTitle,requirePublished}){
  const host=useRef(null)
  const read=useRef(null)
  const {data,query,collectionSlug:fromList}=useListQuery()
  const {selected,count,selectAll}=useSelection()

  useEffect(()=>{
    read.current=()=>{
      if(fromList&&fromList!==collectionSlug)throw Error('Return to the configured collection.')
      return takeTitles({
        docs:data?.docs,query,selected,count,selectAll,
        collectionSlug,reportCollection,reportTitle,requirePublished
      })
    }
    return ()=>{read.current=null}
  },[collectionSlug,fromList,data,query,selected,count,selectAll,reportCollection,reportTitle,requirePublished])

  useEffect(()=>mountPicker(host.current,()=>read.current()),[collectionSlug,reportTitle])
  return createElement('div',{ref:host})
}
