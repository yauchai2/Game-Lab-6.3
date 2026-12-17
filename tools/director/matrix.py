"""Reproducible FARBOUND campaign checks. Production saves are never loaded."""
from concurrent.futures import ThreadPoolExecutor
import argparse
import json
from pathlib import Path
import subprocess
import os
import statistics

ROOT = Path(__file__).resolve().parents[2]
ROLES = {'knight', 'ranger', 'mage', 'assassin', 'warrior'}
LEVELS = ('casual', 'regular', 'practised', 'expert')
PRESETS = {'smoke': 1, 'beta': 5, 'release': 100}


def batch(folder, chapter, level, sets):
    # A new browser per batch isolates storage and all sources of input.
    env = {k: v for k, v in os.environ.items()
           if k not in ('PW','WK','URL','SRC','ROLE','STYLE','NODE_OPTIONS')}
    env.update(CHAPTER=str(chapter), LEVEL=str(level), TACTIC='1', MODE='1',
               KIT='0', FPS='30', SETS=str(sets), OFFSET=str(chapter * sets))
    proc = subprocess.run(['node', 'balance-check.cjs'], env=env, cwd=ROOT / 'citadel',
                          text=True, stdout=subprocess.PIPE, timeout=120+sets*75, check=True)
    output = folder / f'c{chapter}-l{level}.jsonl'
    output.write_text(proc.stdout)
    rows = [json.loads(line) for line in proc.stdout.splitlines()]
    expected = {(name, stance, 4327+101*n) for name in ROLES for stance in range(3)
                for n in range(chapter*sets, (chapter+1)*sets)}
    actual = {(r['role'], r['stance'], r['seed']) for r in rows}
    if actual != expected or len(rows) != len(expected):
        raise ValueError(f'{output.name}: missing or duplicate runs')
    for r in rows:
        if (r['chapter'], r['l']) != (chapter, level) or r['stage'] not in ('victory','lose'):
            raise ValueError(f'{output.name}: wrong batch or incomplete run {r["seed"]}')
    return rows


def summary(rows):
    def stats(sample):
        return dict(n=len(sample), wins=sum(r['stage']=='victory' for r in sample),
                    median_seconds=statistics.median(r['t'] for r in sample))
    return dict(total=stats(rows),
                by_level={name:stats([r for r in rows if r['l']==i]) for i,name in enumerate(LEVELS)},
                by_role={name:stats([r for r in rows if r['role']==name]) for name in sorted(ROLES)},
                by_chapter={str(c+1):stats([r for r in rows if r['chapter']==c]) for c in range(5)})


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('preset', choices=PRESETS)
    p.add_argument('output', type=Path)
    p.add_argument('--workers', type=int, choices=[1,2,3,4], default=1)
    args = p.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    sha = subprocess.check_output(['git','rev-parse','HEAD'], cwd=ROOT, text=True).strip()
    dirty = bool(subprocess.check_output(['git','status','--porcelain','--','citadel','UI','scene','grove','items.js'], cwd=ROOT))
    tasks = [(c,l) for c in range(5) for l in range(4)]
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        batches = pool.map(lambda pair: batch(args.output, *pair, PRESETS[args.preset]), tasks)
        rows = [row for group in batches for row in group]
    data = dict(revision=sha, game_dirty=dirty, preset=args.preset, fps=30, **summary(rows))
    (args.output / 'report.json').write_text(json.dumps(data, indent=2)+'\n')
    print(json.dumps(data, indent=2))
