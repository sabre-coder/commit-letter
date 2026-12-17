#!/usr/bin/env python3
"""Commit Letter. Build a private, editable handover from selected Git subjects.

MIT for this script. The optional print layout has separate terms in LICENSE.md.
"""
import argparse
from base64 import b64encode
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import unicodedata

ROOT = Path(__file__).resolve().parent
SLOT = '<template id="picked"></template>'
LIMIT = 150
MAX_SELECTED = 40


class Problem(Exception):
    """An error that may be safely shown in a terminal."""


def plain(value):
    # Control, bidi-format and surrogate characters don't belong in our terminal.
    return ' '.join(''.join(' ' if unicodedata.category(c) in {'Cc','Cf','Cs'}
                            else c for c in value).split())


def row(stamp, subject):
    when = datetime.fromtimestamp(int(stamp), timezone.utc).date().isoformat()
    label = plain(subject)
    if not label:
        return None
    if len(label) > 220:
        label = label[:219]+'…'
    return {'date':when, 'subject':label}


def read_rows(raw):
    if not raw:
        return []
    if len(raw) > 2_000_000 or not raw.endswith(b'\0'):
        raise Problem('Unexpected Git output. Try a shorter history in a trusted working copy.')
    fields = raw[:-1].split(b'\0')
    if len(fields) % 2 or len(fields) > 2*LIMIT:
        raise Problem('Git returned malformed records.')
    rows = []
    for i in range(0,len(fields),2):
        if not re.fullmatch(rb'[0-9]{1,12}',fields[i]):
            raise Problem('Invalid commit timestamp.')
        try:
            entry = row(fields[i], fields[i+1].decode('utf-8','replace'))
        except (OverflowError,OSError,ValueError):
            raise Problem('Commit time is outside the supported range.') from None
        if entry:
            rows.append(entry)
    return rows


def git_rows(directory, limit=30):
    """No author, body, patch, filenames, remote URL or source tree is requested."""
    if type(limit) is not int or not 1 <= limit <= LIMIT:
        raise Problem('Choose from 1 to 150 commits.')
    git = shutil.which('git')
    if not git or not os.path.isabs(git):
        raise Problem('Install Git and use an absolute entry for it on PATH.')
    directory = Path(directory).expanduser().resolve(strict=True)
    if not directory.is_dir() or not (directory/'.git').exists():
        raise Problem('Choose the root of a trusted working copy with its own .git entry.')
    # Never inherit alternate GIT_DIR, remote credentials or Herdr context.
    env = {k:os.environ[k] for k in ('PATH','SYSTEMROOT') if k in os.environ}
    env.update({'GIT_NO_LAZY_FETCH':'1','GIT_ALLOW_PROTOCOL':'',
                'GIT_TERMINAL_PROMPT':'0','GIT_CONFIG_NOSYSTEM':'1',
                'GIT_CONFIG_GLOBAL':os.devnull,'LC_ALL':'C'})
    args = [git, '-C', str(directory), '--no-pager', '--no-optional-locks',
            '--no-replace-objects', '-c', 'core.fsmonitor=false',
            '-c', 'log.showSignature=false', 'log', '-z', '--no-color',
            '--no-notes','--no-decorate','--no-show-signature','--no-patch',
            '--no-merges','--format=%ct%x00%s','--encoding=UTF-8',
            '--max-count='+str(limit),'HEAD','--']
    try:
        proc = subprocess.run(args, env=env, stdin=subprocess.DEVNULL,
                              stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                              timeout=12, check=False)
    except subprocess.TimeoutExpired:
        raise Problem('Git timed out. Try a shorter history.') from None
    if proc.returncode:
        raise Problem('No readable Git history. Check the folder, HEAD and Git installation.')
    return read_rows(proc.stdout)


def choose(spec, rows):
    """Return only the requested records, in the displayed order."""
    chosen=set()
    for token in spec.split(','):
        m=re.fullmatch(r'([1-9][0-9]{0,2})(?:-([1-9][0-9]{0,2}))?',token.strip())
        if not m:
            raise Problem('Select row numbers or ranges, such as 1,3-5.')
        first=int(m[1])
        last=int(m[2] or m[1])
        if not first <= last <= len(rows):
            raise Problem('Selection is outside the list or reversed.')
        chosen.update(range(first-1,last))
    if not 1 <= len(chosen) <= MAX_SELECTED:
        raise Problem('Make a shorter update. Pick 1 to 40 rows.')
    return [rows[n] for n in sorted(chosen)]


def render(rows):
    template=(ROOT/'Commit-Letter.html').read_text(encoding='utf8')
    if template.count(SLOT)!=1:
        raise Problem('The local editor template is incomplete.')
    data=b64encode(json.dumps(rows, ensure_ascii=False).encode('utf8')).decode('ascii')
    return template.replace(SLOT,'<template id="picked">'+data+'</template>')


def write_private(path,data):
    if path.suffix.lower()!='.html':
        raise Problem('Choose a new file ending in .html.')
    fd=os.open(path, os.O_WRONLY|os.O_CREAT|os.O_EXCL, 0o600)
    with os.fdopen(fd,'w',encoding='utf8',newline='\n') as file:
        file.write(data)


def suggestion(context):
    try:
        obj=json.loads(context)
    except (ValueError,RecursionError):
        return ''
    if not isinstance(obj,dict):
        return ''
    for key in ('focused_pane_cwd','workspace_cwd'):
        path=obj.get(key)
        if isinstance(path,str) and os.path.isabs(path) and plain(path)==path:
            return path
    return ''


def pane_paths():
    hint=suggestion(os.environ.get('HERDR_PLUGIN_CONTEXT_JSON',''))
    state=os.environ.get('HERDR_PLUGIN_STATE_DIR','')
    if not state or not os.path.isabs(state) or plain(state)!=state:
        raise Problem('Open the plugin through Herdr or use --repo and --out from a terminal.')
    print('Only use a trusted local Git checkout. No server or model is contacted.')
    folder=input('Repository folder'+(' ['+hint+']' if hint else '')+': ').strip() or hint
    if not folder or not Path(folder).expanduser().is_absolute():
        raise Problem('Use an absolute local folder path.')
    return Path(folder), Path(state)/('commit-letter-'+secrets.token_hex(6)+'.html')


def run(args):
    if args.pane:
        if args.repo or args.out or args.pick is not None:
            raise Problem('--pane is interactive. Use --repo for terminal mode.')
        repo,out=pane_paths()
    else:
        if not args.repo or not args.out:
            raise Problem('Use --repo PATH --out NEW.html or open the standalone HTML editor.')
        repo=Path(args.repo)
        out=Path(args.out).expanduser()
    if plain(str(out.absolute())) != str(out.absolute()):
        raise Problem('Use a simple output path without control characters or extra spaces.')
    if out.resolve().is_relative_to(repo.expanduser().resolve()):
        raise Problem('Keep the private draft outside the source repository.')
    rows=git_rows(repo,args.limit)
    if not rows:
        raise Problem('No readable non-merge subjects in the selected history.')
    if args.pick is None:
        print('\nRecent non-merge commits · UTC dates · newest Git results first')
        print('Private titles can appear in terminal scrollback. Review before sharing.\n')
        for n,entry in enumerate(rows,1):
            print(f"{n:3}  {entry['date']}  {entry['subject']}")
        spec=input('\nInclude numbers (1,3-5). Leave empty to cancel: ').strip()
        if not spec:
            print('Cancelled. No file created.')
            return 0
    else:
        spec=args.pick
    selected=choose(spec,rows)
    write_private(out,render(selected))
    print(f'\nPrivate draft · {len(selected)} selected')
    print(plain(str(out.absolute())))
    print('Open this local file in your browser. Keep it private, including after editing.')
    print('Only share a reviewed Markdown export or finished print. Remove old drafts yourself.')
    return 0


def main(argv=None):
    parser=argparse.ArgumentParser(description='Select recent local Git subjects for an offline client update.')
    parser.add_argument('--pane',action='store_true',help='Herdr pane with an interactive repository choice')
    parser.add_argument('--repo',help='trusted local Git directory')
    parser.add_argument('--out',help='new private .html draft outside your repository')
    parser.add_argument('--limit',default=30,type=int,help='recent non-merge commits to show, 1–150')
    parser.add_argument('--pick',help='include numbered rows without a prompt, e.g. 1,4-6')
    args=parser.parse_args(argv)
    try:
        result=run(args)
    except (EOFError,KeyboardInterrupt):
        print('\nCancelled.',file=sys.stderr)
        return 1
    except (Problem, OSError, RuntimeError) as exc:
        msg=exc if isinstance(exc,Problem) else 'Check paths and access. The output must be a new file.'
        print('Commit Letter · '+str(msg),file=sys.stderr)
        result=2
    if args.pane and sys.stdin.isatty():
        try:
            input('\nPress Enter to close. ')
        except (EOFError,KeyboardInterrupt):
            pass
    return result


if __name__=='__main__':
    sys.exit(main())
