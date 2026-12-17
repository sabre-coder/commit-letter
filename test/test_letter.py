"""Offline tests. All Git history and Herdr context are synthetic."""
import base64
import datetime
import io
import json
import os
from pathlib import Path
import re
import runpy
import stat
import subprocess
import tempfile
import unittest
from contextlib import redirect_stdout, redirect_stderr
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
app=runpy.run_path(str(ROOT/'letter.py'))
Problem=app['Problem']


def contents(path):
    payload=re.search(r'<template id="picked">([A-Za-z0-9/+=]+)</template>',path.read_text(encoding='utf8'))
    return json.loads(base64.b64decode(payload[1],validate=True))


class Logic(unittest.TestCase):
    def test_control_text(self):
        self.assertEqual(app['plain']('X\n\t\x1b[1m\u202eY\u200d \u0000Z'), 'X [1m Y Z')
        self.assertEqual(app['plain']('プレビュー café'), 'プレビュー café')

    def test_invalid_records(self):
        read=app['read_rows']
        self.assertEqual(read(b''),[])
        self.assertEqual(read(b'0\0\0'),[])
        for raw in [b'1',b'0\0message',b'0\0x\0z\0',b'xyz\0t\0',
                    b'999999999999\0t\0',b'1\0x\0'*151,b'9'*2_000_001]:
            with self.assertRaises(Problem):
                read(raw)

    def test_truncation_and_utf8(self):
        rows=app['read_rows'](b'0\0\xff\0'+b'86400\0'+b'X'*221+b'\0')
        self.assertEqual(rows[0],{'date':'1970-01-01','subject':'\ufffd'})
        self.assertEqual(rows[1]['date'],'1970-01-02')
        self.assertEqual(rows[1]['subject'],'X'*219+'…')

    def test_select(self):
        choose=app['choose']
        rows=list(range(150))
        self.assertEqual(choose('5, 4, 2-5,1',rows),[0,1,2,3,4])
        self.assertEqual(choose('111-150',rows),rows[-40:])
        for bad in ['','0','-1','2-1','1,','01','151','1-41','1-3-4','*','+5','1-30000000','1;exit']:
            with self.assertRaises(Problem):
                choose(bad,rows)

    def test_inert_encoding(self):
        rows=[{'date':'2026-01-01','subject':'</template><script>DO_NOT_EXECUTE</script>'}]
        html=app['render'](rows)
        self.assertNotIn('DO_NOT_EXECUTE',html)
        self.assertEqual(html.count('<script>'),2)
        self.assertNotIn('https://',html)
        self.assertIn("connect-src 'none'",html)

    def test_workspace_paths(self):
        hint=app['suggestion']
        self.assertEqual(hint('{"focused_pane_cwd":"/one","workspace_cwd":"/fallback"}'),'/one')
        self.assertEqual(hint('{"focused_pane_cwd":"../repo","workspace_cwd":"/fallback"}'),'/fallback')
        for raw in ['{}','not json','[]','{"workspace_cwd":3}',json.dumps({'workspace_cwd':'/a\x1b[31m'})]:
            self.assertEqual(hint(raw),'')

    def test_no_ambient_git_or_private_environment(self):
        with tempfile.TemporaryDirectory() as base:
            (Path(base)/'.git').mkdir()
            with patch.dict(os.environ,{'GIT_DIR':'/elsewhere','PRIVATE_KEY_FOR_TEST':'do not inherit'}), \
                    patch('subprocess.run',return_value=subprocess.CompletedProcess([],0,b'0\0test\0')) as call:
                app['git_rows'](base,3)
            argv=call.call_args.args[0]
            self.assertEqual(argv[-2:],['HEAD','--'])
            self.assertIn('--no-patch',argv)
            self.assertIn('--max-count=3',argv)
            env=call.call_args.kwargs['env']
            self.assertNotIn('GIT_DIR',env)
            self.assertNotIn('PRIVATE_KEY_FOR_TEST',env)
            self.assertEqual(env['GIT_ALLOW_PROTOCOL'],'')
            self.assertEqual(env['GIT_NO_LAZY_FETCH'],'1')
            self.assertFalse(call.call_args.kwargs.get('shell',False))

    def test_reject_bad_limits(self):
        for n in [0,151,True,3.0,'1']:
            with self.assertRaises(Problem):
                app['git_rows']('.',n)

    def test_manifest(self):
        try:
            import tomllib
        except ImportError:
            self.skipTest('Manifest reader requires Python 3.11+')
        meta=tomllib.loads((ROOT/'herdr-plugin.toml').read_text(encoding='utf8'))
        self.assertEqual(set(meta),{'id','name','version','description','min_herdr_version','platforms','panes'})
        self.assertRegex(meta['id'],r'^[A-Za-z0-9.:_-]+$')
        self.assertEqual(meta['platforms'],['linux','macos'])
        self.assertEqual(meta['min_herdr_version'],'0.9.5')
        self.assertEqual(len(meta['panes']),1)
        pane=meta['panes'][0]
        self.assertEqual(pane['placement'],'overlay')
        self.assertRegex(pane['id'],r'^[A-Za-z0-9:_-]+$')
        self.assertEqual(pane['command'],['python3','-I','-B','letter.py','--pane'])


class Integration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.base=Path(cls.temp.name)
        cls.repo=cls.base/'project sample'
        cls.repo.mkdir()
        def git(*args):
            clean={k:os.environ[k] for k in ('PATH','SYSTEMROOT') if k in os.environ}
            clean.update({'GIT_CONFIG_GLOBAL':os.devnull,'GIT_CONFIG_NOSYSTEM':'1',
                          'GIT_COMMITTER_DATE':'2026-06-05T20:30:00-07:00',
                          'GIT_AUTHOR_DATE':'2024-03-01T00:00:00Z'})
            subprocess.run(['git','-C',str(cls.repo),'-c','user.name=Example',
                            '-c','user.email=example@example.invalid','-c','core.hooksPath='+os.devnull,
                            *args],check=True,env=clean,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
        git('init','--quiet')
        for title in ['private title','fix: Show café hours','feat: Add pickup']:
            git('commit','--allow-empty','-m',title,'-m','DO NOT INCLUDE BODY')

    def invoke(self,argv,answers=()):
        buf=io.StringIO()
        with redirect_stdout(buf),redirect_stderr(buf),patch('builtins.input',side_effect=answers):
            status=app['main'](argv)
        return status,buf.getvalue()

    def test_local_git(self):
        rows=app['git_rows'](self.repo,2)
        self.assertEqual([r['subject'] for r in rows],['feat: Add pickup','fix: Show café hours'])
        self.assertTrue(all(r['date']=='2026-06-06' for r in rows))
        self.assertNotIn('BODY',str(rows))
        self.assertNotIn('@',str(rows))

    def test_noninteractive(self):
        path=self.base/'review.html'
        argv=['--repo',str(self.repo),'--out',str(path),'--pick','2']
        code,log=self.invoke(argv)
        self.assertEqual(code,0,log)
        self.assertNotIn('private title',log)
        self.assertEqual(contents(path),[{'date':'2026-06-06','subject':'fix: Show café hours'}])
        self.assertEqual(stat.S_IMODE(path.stat().st_mode),0o600)
        self.assertEqual(self.invoke(argv)[0],2)

    def test_cancel_and_subdirectory(self):
        dst=self.base/'cancel.html'
        args=['--repo',str(self.repo),'--out',str(dst)]
        self.assertEqual(self.invoke(args,[''])[0],0)
        self.assertFalse(dst.exists())
        (self.repo/'nested').mkdir()
        self.assertEqual(self.invoke(['--repo',str(self.repo/'nested'),'--out',str(dst),'--pick','1'])[0],2)
        self.assertFalse(dst.exists())

    def test_private_output(self):
        for dst in [self.repo/'shared.html',self.base/'bad.txt',self.base/'missing'/'file.html']:
            code,_=self.invoke(['--repo',str(self.repo),'--out',str(dst),'--pick','1'])
            self.assertEqual(code,2)
            self.assertFalse(dst.exists())
        sentinel=self.base/'existing.html'
        sentinel.write_text('keep')
        path=self.base/'link.html'
        path.symlink_to(sentinel)
        self.assertEqual(self.invoke(['--repo',str(self.repo),'--out',str(path),'--pick','1'])[0],2)
        self.assertEqual(sentinel.read_text(),'keep')

    def test_pane(self):
        state=self.base/'state'
        state.mkdir()
        context=json.dumps({'workspace_cwd':str(self.repo),'selected_text':'MUST STAY PRIVATE'})
        with patch.dict(os.environ,{'HERDR_PLUGIN_CONTEXT_JSON':context,'HERDR_PLUGIN_STATE_DIR':str(state)}):
            result,log=self.invoke(['--pane'],['','1-2',''])
            self.assertEqual(result,0,log)
            self.assertNotIn('MUST STAY PRIVATE',log)
        files=list(state.glob('*.html'))
        self.assertEqual(len(files),1)
        self.assertEqual(len(contents(files[0])),2)

    def test_interactive_error(self):
        self.assertEqual(self.invoke(['--pane','--pick','1'])[0],2)
        self.assertEqual(self.invoke([])[0],2)
        with patch.dict(os.environ,{'HERDR_PLUGIN_STATE_DIR':''}):
            self.assertEqual(self.invoke(['--pane'])[0],2)


if __name__=='__main__':
    unittest.main()
