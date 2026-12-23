"""Read-only incremental plan for the FARBOUND website, not the old redirect repo."""
import argparse
from contextlib import redirect_stdout
import hashlib
import json
from pathlib import Path
import subprocess
import sys

from verify import ROOT, VERSION, verify_dist

WEBSITE = 'yauchai2/yauchai2.github.io'
CHANNELS = {
    'beta': ('farbound/beta/', 'beta'),
    'preview': ('farbound/dev/', 'dev'),
    'production': ('farbound/', 'play'),
}


def git(*args, repo=ROOT):
    return subprocess.check_output(['git', '--no-optional-locks', *args], cwd=repo).decode().strip()


def compare(folder, target, base, site=ROOT):
    with redirect_stdout(sys.stderr):
        verify_dist(folder)
    prefix, channel = CHANNELS[target]
    page = (folder / 'index.html').read_text()
    if f'name="farbound-channel" content="{channel}"' not in page:
        raise ValueError('wrong save channel for '+target)
    commit = git('rev-parse', '--verify', '--end-of-options', base+'^{commit}', repo=site)
    old = {}
    for line in git('ls-tree', '-r', commit, '--', 'farbound/', repo=site).splitlines():
        meta, name = line.split('\t', 1)
        old[name] = meta.split()[2]
    if not {'farbound/index.html', 'farbound/beta/index.html'} <= old.keys():
        raise ValueError('expected the current website tree, not a Game-Lab Pages redirect')
    # Check assets first. Switch the two entry pages last. Keep old hashes in
    # place for already-open games, older clients and a possible rollback.
    changes = []
    for f in sorted(folder.rglob('*')):
        if not f.is_file() or f.name == '.nojekyll':
            continue
        rel = f.relative_to(folder).as_posix()
        name = prefix+rel
        oid = git('hash-object', '--no-filters', str(f.resolve()), repo=site)
        if old.get(name) == oid:
            continue
        if name in old and rel.startswith('assets/'):
            raise ValueError('immutable asset collision: '+name)
        changes.append(dict(path=name, previous=old.get(name), blob=oid, bytes=f.stat().st_size,
                            sha256=hashlib.sha256(f.read_bytes()).hexdigest()))
    changes.sort(key=lambda item: (item['path'].endswith('/index.html'), item['path'].endswith('/join.html')))
    return dict(version=VERSION, website=WEBSITE, target=target, prefix=prefix, previous_pages=commit,
                source_checkout=git('rev-parse', 'HEAD'), changes=changes)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder', type=Path)
    p.add_argument('target', choices=CHANNELS)
    p.add_argument('--site', type=Path, default=ROOT, help='Local Git checkout or bare mirror of '+WEBSITE)
    p.add_argument('--base', default='refs/director/site-base', help='Pinned website commit or ref')
    args = p.parse_args()
    print(json.dumps(compare(args.folder, args.target, args.base, args.site), indent=2))
