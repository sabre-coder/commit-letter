"""Assemble the offline editor and the published demo."""
import base64
from pathlib import Path
from hashlib import sha256

root=Path(__file__).resolve().parent
src=root/'editor'
page=(src/'frame.html').read_text(encoding='utf8')
for name, filename in [('STYLE','layout.css'), ('MODEL','model.js'), ('EDITOR','interface.js')]:
    marker='@@'+name+'@@'
    assert page.count(marker)==1
    page=page.replace(marker,(src/filename).read_text(encoding='utf8').strip())
for name in ('bitcoin','ethereum'):
    marker='@@'+name.upper()+'@@'
    assert page.count(marker)==1
    page=page.replace(marker,base64.b64encode((root/'payment'/(name+'.png')).read_bytes()).decode('ascii'))
assert '@@' not in page
file=root/'Commit-Letter.html'
file.write_text(page,encoding='utf8')
print(file.name, file.stat().st_size, sha256(file.read_bytes()).hexdigest())
