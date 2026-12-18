"""Independent, reproducible campaign validation with mandatory loot choices."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import argparse
import json
import os
import subprocess
import matrix

def tasks():
    # Independent ranges for each difficulty and route, paired levels. 30k + 10.2k.
    for start, count, kit, difficulty in [(1000,100,0,0),(2000,10,0,1),(2100,10,0,2),(2200,10,0,3),(2300,4,4,0)]:
        for chapter in range(5):
            for level in range(4):
                for n in range(0,count,10):
                    yield (start+chapter*count+n,min(count-n,10),kit,difficulty,chapter,level)

def run(folder, spec):
    offset,count,kit,difficulty,chapter,level=spec
    env={k:v for k,v in os.environ.items() if k not in ('URL','WK','PW','SRC','STYLE','ROLE','NODE_OPTIONS')}
    env.update(OFFSET=str(offset),SETS=str(count),KIT=str(kit),CHAPTER=str(chapter),
               LEVEL=str(level),TACTIC='1',MODE='1',FPS='60')
    file=folder/('case-'+'-'.join(map(str,spec))+'.jsonl')
    if not file.exists():
        result=subprocess.run(['node','balance-check.cjs','--all-picks','--difficulty='+str(difficulty)],
            cwd=matrix.ROOT/'citadel',env=env,check=True,timeout=1200,text=True,stdout=subprocess.PIPE)
        data=result.stdout
    else:
        data=file.read_text()
    rows=[json.loads(line) for line in data.splitlines()]
    expected={(role,stance,4327+i*101) for i in range(offset,offset+count)
              for role in matrix.ROLES for stance in range(3)}
    if len(rows)!=len(expected) or {(r['role'],r['stance'],r['seed']) for r in rows}!=expected:
        raise ValueError('missing/duplicate runs '+str(spec))
    for r in rows:
        if (r['chapter'],r['l'],r['kit'],r['difficulty'])!=(chapter,level,kit,difficulty) or r['stage'] not in ('victory','lose'):
            raise ValueError('invalid result '+str(spec))
        if kit==4 and r['size']!=12:
            raise ValueError('expedition length')
        del r['waves']
    if not file.exists():
        file.write_text(data)
    return rows

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--workers',type=int,choices=range(1,7),default=2)
    args=parser.parse_args()
    root=matrix.ROOT
    revision=subprocess.check_output(['git','rev-parse','HEAD'],text=True,cwd=root).strip()
    if subprocess.check_output(['git','status','--porcelain','--','citadel','UI','scene','grove','items.js'],cwd=root):
        raise SystemExit('Commit game changes before recording a holdout')
    folder=args.output
    folder.mkdir(parents=True,exist_ok=True)
    marker=folder/'revision'
    if marker.exists() and marker.read_text()!=revision:
        raise SystemExit('Use a new directory for this revision')
    marker.write_text(revision)
    rows=[]
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        for batch in pool.map(lambda spec:run(folder,spec),tasks()):
            rows.extend(batch)
            if len(rows)%1500==0:print(len(rows),flush=True)
    summary={'revision':revision,'fps':60}
    for k,d in [(0,0),(0,1),(0,2),(0,3),(4,0)]:
        summary[f'kit{k}-difficulty{d}']=matrix.summary([r for r in rows if (r['kit'],r['difficulty'])==(k,d)])
    (folder/'report.json').write_text(json.dumps(summary,indent=2)+'\n')
