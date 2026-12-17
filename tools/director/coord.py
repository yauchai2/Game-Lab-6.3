"""Read-only inventory of work areas. Never switch or edit a neighbouring worktree."""
from pathlib import Path
import argparse
import fnmatch
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
AREAS = json.loads(Path(__file__).with_name('areas.json').read_text())


def git(*args, cwd=ROOT):
    return subprocess.check_output(['git', '--no-optional-locks', '-C', str(cwd), *args],
                                   text=True, errors='surrogateescape')


def owner(name):
    for team, patterns in AREAS.items():
        if any(fnmatch.fnmatchcase(name, p) for p in patterns):
            return team
    return 'Director'


def pending(path):
    changes = git('status', '--porcelain=v1', '--no-renames', '-z', '--untracked-files=all', cwd=path)
    return {line[3:] for line in changes.split('\0') if line}


def committed(base, target='HEAD'):
    ancestor = git('merge-base', base, target).strip()
    return set(filter(None, git('diff', '--no-renames', '--name-only', '-z', ancestor, target).split('\0')))


def workspaces():
    for record in git('worktree', 'list', '--porcelain', '-z').split('\0\0'):
        info = dict(field.partition(' ')[::2] for field in record.split('\0') if field)
        if 'worktree' in info and 'bare' not in info:
            yield Path(info['worktree']), info.get('branch', 'detached').removeprefix('refs/heads/'), info['HEAD']


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--base', default='origin/develop')
    p.add_argument('--check', action='store_true', help='exit 1 on overlapping paths')
    p.add_argument('paths', nargs='*', help='prospective repository-relative files')
    args = p.parse_args()
    ours = pending(ROOT) | committed(args.base) | set(args.paths)
    for area in sorted(set(map(owner, ours))):
        group = sorted(name for name in ours if owner(name) == area)
        print(area, len(group), *group)
    collision = False
    for path, branch, sha in workspaces():
        if path.resolve() == ROOT:
            continue
        # Inspect unpublished commits as well as the index and new files.
        # A branch behind develop contributes only changes since its merge base.
        fields = pending(path) | committed(args.base, sha)
        overlaps = sorted(ours & fields)
        print(branch, sha[:10], len(fields), 'paths;', len(overlaps), 'overlaps', *overlaps)
        collision |= bool(overlaps)
    if args.check and collision:
        sys.exit(1)


if __name__ == '__main__':
    main()
