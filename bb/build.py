"""Build the panel's shared model and offline draft template with Python 3.9+."""
from pathlib import Path
import json

base=Path(__file__).resolve().parent
root=base.parent
model=(root/'editor/model.js').read_text(encoding='utf8')
tail="if(typeof module!=='undefined' && module.exports)module.exports=Letter;"
if model.count(tail)!=1:
    raise ValueError('Unexpected model source')
model=model.replace(tail,'export default Letter;')
(base/'model.mjs').write_text('// SPDX-License-Identifier: MIT\n'+model,encoding='utf8')

# Keep the public standalone file unchanged. The bundled variant accepts a
# payload of reviewed fields and selected rows, without the raw paste.
html=(root/'Commit-Letter.html').read_text(encoding='utf8')
guard="    if(!Array.isArray(entries)"
payload="""    if(entries?.format==='reviewed-update/1'){
      const {fields,items}=entries;
      if(!fields||!Array.isArray(items)||!items.length||items.length>40)throw Error();
      for(const [key,max] of Object.entries({project:72,period:50,summary:540,next:320})){
        if(typeof fields[key]!=='string'||fields[key].length>max)throw Error();
      }
      if(!items.every(r=>typeof r?.text==='string'&&r.text.length<=440&&
        Letter.groups.includes(r.group)&&r.include===true))throw Error();
      load({project:fields.project,period:fields.period,summary:fields.summary,next:fields.next},
        items.map(r=>({text:Letter.clean(r.text),group:r.group,include:true})),'reviewed');
      $('private').textContent='This file contains the entries and fields selected in Commit Letter. Share only reviewed exports. Edits here are not saved to this file.';
      return;
    }
"""
if html.count(guard)!=1 or html.count('<template id="picked"></template>')!=1:
    raise ValueError('Unexpected offline editor source')
html=html.replace(guard,payload+guard)
(base/'offline.mjs').write_text('// Generated from Commit-Letter.html. See LICENSE.md for print terms.\nexport default '+json.dumps(html,ensure_ascii=True)+';\n',encoding='utf8')
