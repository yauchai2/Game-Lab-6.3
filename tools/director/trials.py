"""Paired campaign samples and forced-pick comparisons for FARBOUND.
Use --src to load a separate, pristine pre-change snapshot with the same harness.
One sample is a full campaign. Never combine different revisions or AI policies.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import os
import subprocess
import hashlib
import itertools
import time
import matrix
import shutil
from tempfile import TemporaryDirectory

def run(args):
    dest = args.output.resolve()
    dest.mkdir(parents=True, exist_ok=True)
    src = args.src.resolve()
    files = sorted(p for p in src.parent.rglob('*.js') if 'node_modules' not in p.parts)
    digest = hashlib.sha256()
    for f in [src, *files, src.parents[1] / 'items.js']:
        digest.update(f.read_bytes())
    cfg = {**vars(args), 'src': digest.hexdigest(), 'runner': hashlib.sha256(
        (matrix.ROOT / 'citadel/balance-check.cjs').read_bytes()).hexdigest()}
    for k in ['workers', 'output']:
        del cfg[k]
    meta = dest / 'sample.json'
    if meta.exists() and json.loads(meta.read_text()) != cfg:
        raise ValueError('different inputs, choose a new directory')
    meta.write_text(json.dumps(cfg, indent=2))
    def batch(spec):
        ch, level, offset, count = spec
        env = {k:v for k,v in os.environ.items() if k not in (
            'URL','WK','PW','SRC','STYLE','ROLE','NODE_OPTIONS','PICK','ORDER')}
        env.update(SRC=str(src), OFFSET=str(offset), SETS=str(count), KIT=str(args.kit),
                   CHAPTER=str(ch), LEVEL=str(level), TACTIC='1', MODE='1',
                   FPS=str(args.fps), PICK=args.pick, ORDER=args.order)
        path = dest / f'c{ch}-l{level}-{offset}.jsonl'
        if not path.exists():
            result = subprocess.run(['node', 'balance-check.cjs', '--all-picks',
                                     '--difficulty='+str(args.difficulty)],
                cwd=matrix.ROOT/'citadel', env=env, check=True, timeout=1600,
                stdout=subprocess.PIPE, text=True)
            raw = result.stdout
        else:
            raw = path.read_text()
        rows = [json.loads(line) for line in raw.splitlines()]
        expected = {(role,stance,4327+i*101) for i in range(offset,offset+count)
                    for role in matrix.ROLES for stance in range(3)}
        actual = {(r['role'],r['stance'],r['seed']) for r in rows}
        if actual != expected or len(rows) != len(expected):
            raise ValueError('incomplete batch '+str(spec))
        for r in rows:
            if (r['chapter'],r['l'],r['kit'],r['difficulty']) != (ch,level,args.kit,args.difficulty) or r['stage'] not in ('victory','lose'):
                raise ValueError('incomplete run '+str([spec,r['seed'],r['role'],r['stance'],r['stage'],r['waves'][-1]]))
            r['lastZone'] = r.pop('waves')[-1]['wave']
        if not path.exists():
            path.with_suffix('.part').write_text(raw)
            path.with_suffix('.part').replace(path)
        return rows
    batches = [(ch,lv,args.start+ch*args.stride+i,min(10,args.count-i))
        for i in range(0,args.count,10) for ch,lv in itertools.product(args.chapters, args.levels)]
    rows=[]
    began=time.time()
    with ThreadPoolExecutor(max_workers=args.workers) as workers:
        for group in workers.map(batch, batches):
            rows.extend(group)
            if len(rows) % 1500 == 0:
                print(len(rows), 'runs', round(time.time()-began,1), 'seconds', flush=True)
    levels = {l: [r for r in rows if r['l']==l] for l in args.levels}
    report = dict(runs=len(rows), wins=sum(r['stage']=='victory' for r in rows),
        lastZoneLoss=sum(r['stage']=='lose' and r['lastZone']==r['size'] for r in rows),
        byLevel={matrix.LEVELS[l]:[sum(r['stage']=='victory' for r in sub),len(sub)] for l,sub in levels.items()})
    print(json.dumps(report))
    (dest/'report.json').write_text(json.dumps(report,indent=2))

if __name__ == '__main__':
    p=argparse.ArgumentParser()
    p.add_argument('output',type=Path)
    p.add_argument('--src',type=Path,default=matrix.ROOT/'citadel'/'index.html')
    p.add_argument('--workers',type=int,choices=range(1,7),default=3)
    p.add_argument('--chapters',type=int,nargs='+',default=list(range(5)))
    p.add_argument('--levels',type=int,nargs='+',default=list(range(4)))
    p.add_argument('--count',type=int,default=100)
    p.add_argument('--start',type=int,default=1000)
    p.add_argument('--stride',type=int,default=100)
    p.add_argument('--kit',type=int,default=0)
    p.add_argument('--fps',type=int,default=60)
    p.add_argument('--difficulty',type=int,default=1,choices=(1,),help=argparse.SUPPRESS)
    p.add_argument('--pick',default='historical',choices=['historical','live','0','1','2','3','recipe','survival','random','range','weapon'])
    p.add_argument('--order',default='normal',choices=['normal','rotate'])
    p.add_argument('--planner',type=Path,help='freeze an earlier quartermaster.js for paired comparisons')
    args=p.parse_args()
    planner=vars(args).pop('planner')
    if planner:
        # The production files stay untouched and the manifest describes
        # the exact mixture of the earlier planner and the game under test.
        with TemporaryDirectory() as path:
            src=args.src.resolve()
            base=Path(path)
            for name in ('scene','UI','items.js','grove'):
                (base/name).symlink_to(src.parents[1]/name)
            shutil.copytree(src.parent,base/'citadel',ignore=shutil.ignore_patterns('node_modules','*.cjs','.DS_Store'))
            args.src=base/'citadel'/src.name
            shutil.copyfile(planner,args.src.parent/'quartermaster.js')
            run(args)
    else:
        run(args)
