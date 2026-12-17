"""Compare a validated candidate with one channel of a pinned Pages commit. No writes."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
from verify import ROOT, VERSION, verify_dist


def git(*args):
    return subprocess.check_output(['git','--no-optional-locks', *args], cwd=ROOT).decode().strip()


def compare(folder, target, base):
    prefix = {'preview':'farbound/', 'beta':'beta/', 'production':''}[target]
    commit = git('rev-parse','--verify',base+'^{commit}')
    old = {}
    for line in git('ls-tree','-r',commit).splitlines():
        meta, name = line.split('\t',1)
        old[name] = meta.split()[2]
    # Only allow the named channel's entry point, notices and immutable assets.
    changes = []
    for f in sorted(folder.rglob('*')):
        if not f.is_file() or f.name == '.nojekyll':
            continue
        rel = f.relative_to(folder).as_posix()
        name = prefix+rel
        oid = git('hash-object','--no-filters',str(f.resolve()))
        if old.get(name) == oid:
            continue
        if name in old and rel.startswith('assets/'):
            raise ValueError('immutable asset collision: '+name)
        changes.append(dict(path=name, previous=old.get(name), sha256=hashlib.sha256(f.read_bytes()).hexdigest()))
    return dict(version=VERSION, target=target, previous_pages=commit,
                source_checkout=git('rev-parse','HEAD'), changes=changes)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('folder',type=Path)
    p.add_argument('target',choices=('preview','beta','production'))
    p.add_argument('--base',default='refs/director/pages-base')
    args = p.parse_args()
    verify_dist(args.folder)
    print(json.dumps(compare(args.folder,args.target,args.base),indent=2))
