// SPDX-License-Identifier: MIT
// A Payload config plugin. No new fields, hooks, routes, access rules or jobs.
const validField=name=>typeof name==='string'&&/^[A-Za-z][A-Za-z0-9_]*$/.test(name)&&
  !['constructor','prototype','id','deletedAt','createdAt','updatedAt'].includes(name);

export function clientUpdate({collection,titleField='title',component='/commit-letter/payload/ClientUpdate.mjs'}={}){
  if(typeof collection!=='string'||!collection.trim()||!validField(titleField))
    throw Error('Choose one content collection and a top-level plain text field.');
  if(typeof component!=='string'||!/^\/(?!\/)[A-Za-z0-9_./-]+\.mjs$/.test(component)||component.includes('..'))
    throw Error('Use a local component path relative to the Payload import map base directory.');
  return config=>{
    const source=config?.collections?.find(c=>c.slug===collection);
    if(!source||source.auth||source.upload||source.folders||source.trash)
      throw Error('Choose a regular content collection without authentication, uploads, folders or trash.');
    const field=source.fields?.find(f=>f.name===titleField);
    if(field?.type!=='text'||field.hasMany||field.admin?.hidden||field.hidden)
      throw Error('The report title must be a visible, single-value text field at the collection root.');
    const admin=source.admin??{},components=admin.components??{};
    const before=components.beforeListTable??[];
    if(before.some(entry=>entry===component||entry?.path===component))
      throw Error('The client update panel is already registered here.');
    const slot={
      path:component,
      clientProps:{reportCollection:collection,reportTitle:titleField,requirePublished:Boolean(source.versions?.drafts)}
    };
    const patched={...source,admin:{...admin,components:{...components,beforeListTable:[...before,slot]}}};
    return {...config,collections:config.collections.map(c=>c===source?patched:c)};
  };
}
