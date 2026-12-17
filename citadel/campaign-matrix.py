"""Run seeded browser batches in a new directory, or validate existing JSONL files."""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
import csv
import json
import os
from pathlib import Path
import statistics
import subprocess

here = Path(__file__).resolve().parent
kits = ['基礎', '強化 +2', '強化 +5', '新存檔', '遠征']
levels = ['隨性', '普通', '熟練', '高手']
roles = ['knight', 'warrior', 'mage', 'ranger', 'assassin']
sizes = [4, 6, 8, 8, 10]


def batch(key):
    k, c, l = key
    target = args.dir / f'{k}-{c}-{l}'
    env = dict(os.environ, KIT=str(k), CHAPTER=str(c), LEVEL=str(l),
               SETS=str(args.sets), OFFSET='0', FPS='30')
    with target.open('x') as output, target.with_suffix('.log').open('x') as log:
        subprocess.run(['node', 'balance-check.cjs'], cwd=here, env=env,
                       stdout=output, stderr=log, check=True)
    print(target, flush=True)


def read_group(file):
    k, c, l = map(int, file.name.split('-'))
    start = 84327 if k == 3 else 4327
    size = 12 if k == 4 else sizes[c]
    remaining = {(role, stance, start+101*i) for role in roles
                 for stance in range(3) for i in range(args.sets)}
    rows = []
    with file.open() as stream:
        for line in stream:
            r = json.loads(line)
            remaining.remove((r['role'], r['stance'], r['seed']))
            assert (r['kit'], r['chapter'], r['l'], r['size']) == (k, c, l, size), file
            assert r['stage'] in ['lose', 'victory'] or r['t'] == 1200
            assert (r['stage'] == 'victory') == (r['cleared'] == size)
            assert r['wallet'] >= 0 and 0 <= r['cleared'] <= size
            rows.append(r)
    if remaining:
        raise ValueError((file, len(remaining)))
    return k, c, l, rows


def summarize(files):
    count = timeouts = 0
    with (args.dir / args.output).open('x', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['配置','章','水平','職業','流派索引','局數','通關','通關率 %','逾時','平均通關秒數','救援次數','通關最低金幣']+
                        [f'第 {i} 區失敗' for i in range(1, 13)])
        for file in files:
            k, c, l, rows = read_group(file)
            groups = defaultdict(list)
            for r in rows:
                groups['全部', '-'].append(r)
                groups[r['role'], '-'].append(r)
                groups[r['role'], r['stance']].append(r)
            count += len(rows)
            timeouts += sum(r['stage'] not in ['victory', 'lose'] for r in rows)
            for (role, stance), group in groups.items():
                wins = [r for r in group if r['stage'] == 'victory']
                losses = Counter(r['cleared']+1 for r in group if r['stage'] == 'lose')
                writer.writerow([kits[k], c+1, levels[l], role, stance, len(group), len(wins),
                                 round(100*len(wins)/len(group), 2),
                                 len(group)-len(wins)-sum(losses.values()),
                                 round(statistics.mean(r['t'] for r in wins), 1) if wins else '',
                                 sum(r['rescue'] for r in group),
                                 min((r['wallet'] for r in wins), default='')]+
                                [losses[i] for i in range(1,13)])
    print(count, 'runs verified,', timeouts, 'timeouts')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dir', type=Path)
    parser.add_argument('--sets', type=int, default=100)
    parser.add_argument('--workers', type=int, default=4)
    parser.add_argument('--output', default='results.csv')
    parser.add_argument('--read', action='store_true')
    parser.add_argument('--kits', nargs='+', type=int, default=[3, 0, 4, 1, 2])
    parser.add_argument('--chapters', nargs='+', type=int, default=list(range(5)))
    args = parser.parse_args()
    keys = [(k,c,l) for k in args.kits for c in args.chapters if k != 3 or c == 0 for l in range(4)]
    if not args.read:
        args.dir.mkdir(parents=True)
        with ThreadPoolExecutor(args.workers) as pool:
            list(pool.map(batch, keys))
    summarize([args.dir / f'{k}-{c}-{l}' for k,c,l in keys])
