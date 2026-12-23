"""Fast checks for the tracked build graph and a newly built web directory."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'citadel'
VERSION = (ROOT / 'VERSION').read_text().strip()


def require(ok, why):
    if not ok:
        raise ValueError(why)


def source():
    require(re.fullmatch(r'\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?', VERSION), 'invalid VERSION')
    package = json.loads((APP / 'package.json').read_text())
    lock = json.loads((APP / 'package-lock.json').read_text())
    require(VERSION == package['version'] == lock['version'] == lock['packages']['']['version'],
            'VERSION, package.json and package-lock.json must agree')
    tracked = set(subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0'))
    refs = re.findall(r'(?:script src|rel="stylesheet" href)="([^"]+)"', (APP / 'index.html').read_text())
    require(len(refs) > 0 and len(refs) == len(set(refs)), 'missing or duplicate script or stylesheet')
    # These dependencies are inserted at packaging time, outside index.html.
    refs.extend(['title/screen.css','title/screen.js','title/chase.js','title/chase-shapes.json'])
    for name in refs:
        f = (APP / name).resolve()
        require(f.is_file() and f.relative_to(ROOT).as_posix() in tracked, 'untracked dependency '+name)
        if f.suffix == '.js':
            subprocess.run(['node', '--check', str(f)], check=True)
    print('FARBOUND', VERSION, len(refs), 'dependencies verified')


def verify_dist(folder):
    root = Path(folder)
    paths = sorted(root.rglob('*'))
    for f in paths:
        require(not f.is_symlink(), 'symbolic link in build')
        if f.is_dir():
            continue
        rel = f.relative_to(root).as_posix()
        if rel in {'index.html', 'join.html', 'licenses.txt', '.nojekyll'}:
            continue
        m = re.fullmatch(r'assets/[A-Za-z0-9_-]+\.([0-9a-f]{16})\.(?:js|bin|png|jpg|mp3|mp4|webp|woff2)', rel)
        require(m and hashlib.sha256(f.read_bytes()).hexdigest()[:16] == m[1], 'unexpected or corrupt asset '+rel)
    page = (root / 'index.html').read_text()
    require('application-version" content="'+VERSION+'"' in page, 'version mismatch')
    require((root / 'licenses.txt').stat().st_size > 0, 'missing licenses')
    if 'name="farbound-guest"' in page or (root / 'join.html').exists():
        guest = (root / 'join.html').read_text()
        require('name="farbound-guest" content="join.html"' in page, 'unreachable guest client')
        require('application-version" content="'+VERSION+'"' in guest and 'data-guest' in guest,
                'guest client mismatch')
        require(not re.search(r'localStorage|sessionStorage|indexedDB|<script src=', guest),
                'guest client must run independently of saved progress')
    assets = set(re.findall(r'assets/[A-Za-z0-9_-]+\.[0-9a-f]{16}\.[a-z0-9]+', page))
    require(assets and all((root / path).is_file() for path in assets), 'missing referenced assets')
    print('Web build checked:', len(assets), 'asset references')


if __name__ == '__main__':
    if len(sys.argv) == 2:
        verify_dist(sys.argv[1])
    else:
        source()
