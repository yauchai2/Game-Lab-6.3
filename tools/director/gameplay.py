"""Small reproducible Beta 14 / 15 journey comparison. No live player data."""
import argparse
import csv
import json
import os
from pathlib import Path
import statistics
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'citadel'
HANDS = {'knight': ('劍盾','長槍','飛盾'), 'warrior': ('巨斧','戰鎚','拳套'),
         'mage': ('法杖','法珠','魔導書'), 'ranger': ('長弓','短弓','十字弓'),
         'assassin': ('雙刃','飛鏢','月鐮')}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def collect(out, baseline):
    """Use the current runner against both builds. Keep the old planner in the control."""
    out.mkdir(parents=True, exist_ok=False)
    old = (baseline / 'citadel').resolve()
    require((old / 'quartermaster.js').exists(), 'expected extracted Beta 14 at --baseline')
    env = {k:v for k,v in os.environ.items() if k not in (
        'SRC','SETS','KITS','JOBS','CHAPTER','BASELINE','SLOW','URL','WK','WEBKIT','PW','NODE_OPTIONS')}
    for src, key, pilot, slow in [(old, 'oldjoin', 'auto14', 'slow14'), (APP, 'endjoin', 'actual15', 'actualslow')]:
        local = dict(env, SRC=str(src / 'index.html'))
        if src == old:
            local['BASELINE'] = '1'
        with (out/(pilot+'.jsonl')).open('w') as f:
            subprocess.run(['node','pilot-check.cjs'], cwd=APP, env=local, stdout=f, check=True)
        with (out/(slow+'.log')).open('w') as f:
            subprocess.run(['node','ten-minute-check.cjs'], cwd=APP, env=dict(local,SLOW='1'), stdout=f, check=True)
        def trials(tag, *args):
            subprocess.run([sys.executable,'-B',str(ROOT/'tools/director/trials.py'),str(out/tag),
                            '--count','1','--workers','2','--start','1000','--src',local['SRC'],*args],
                           cwd=ROOT, env=env, check=True)
        if src==old:
            trials('oldjoin-full', '--pick','historical')
        else:
            trials('paired-final','--pick','historical','--planner',str(old/'quartermaster.js'))
            for index in range(4):
                trials('endjoin-'+str(index),'--chapters','0','--levels','1','--pick',str(index))
            trials('endjoin-road','--chapters','4','--levels','2','--kit','4','--pick','live')
        for order in ['normal','rotate']:
            trials(key+'-'+order, '--chapters','0','--levels','1','--order',order,
                   '--pick','historical' if src==old else 'live')


def keyed(rows, count):
    output = {}
    for r in rows:
        k = r['role'],r['stance'],r['seed'],r['chapter'],r.get('l'),r.get('kit')
        require(k not in output and r['stage'] in ('victory','lose'), 'duplicate or incomplete journey '+str(k))
        output[k] = r
    require(len(output)==count, 'unexpected sample size '+str(len(output)))
    return output


def order_result(normal, rotated):
    """Do not credit the planner for an unchanged shelf or a failed choice."""
    require(normal.keys()==rotated.keys(), 'different journeys')
    same, extra = 0, []
    for k,r in normal.items():
        a,b = r['waves'][1],rotated[k]['waves'][1]
        require(len(set(a['shown']))==4 and len(a['quality'])==4 and
                all(a[f][1:]+a[f][:1]==b[f] for f in ('shown','quality')), 'wrong rotation '+str(k))
        require(a['bought'] in a['shown'] and b['bought'] in b['shown'], 'invalid choice '+str(k))
        same += a['bought']==b['bought']
        val = next((w['firstExtra'] for w in r['waves'][1:] if 'firstExtra' in w),None)
        if val is not None:
            extra.append(val)
    return same,extra


def report(out):
    def lines(f):
        return (json.loads(x) for x in f.read_text().splitlines() if x)
    runner = json.loads((out/'oldjoin-full'/'sample.json').read_text())['runner']
    sources = {}
    def sample(name,n=15):
        spec=json.loads((out/name/'sample.json').read_text())
        require(spec['runner']==runner and spec['fps']==60 and spec['difficulty']==0,
                'different runner or timing '+name)
        group=name.split('-')[0]
        require(spec['src']==sources.setdefault(group,spec['src']), 'mixed sources '+name)
        require(spec['order']==('rotate' if name.endswith('-rotate') else 'normal'),'wrong order '+name)
        if group=='endjoin':
            selected=name.split('-')[-1]
            pick=selected if selected.isdigit() else 'live'
        else:
            pick='historical'
        require(spec['pick']==pick, 'different planner '+name)
        return keyed((r for f in sorted((out/name).glob('*.jsonl')) for r in lines(f)),n)
    def timing(name):
        times = {}
        for x in (out/name).read_text().splitlines():
            if '{"times"' in x:
                role,raw = x.split(' ',1)
                row = json.loads(raw)
                require(row['restarted'] and row['improved'] and role not in times, 'upgrade loop failed')
                times[role]=row['times']
        require(times.keys()==HANDS.keys(), 'missing timing')
        return times
    def save(name,rows):
        with (out/name).open('w', newline='',encoding='utf-8-sig') as f:
            csv.writer(f).writerows(rows)
    def matching(a,b):
        require(a.keys()==b.keys(), 'different seeds, roles or chapters')
    def wins(sample):
        return sum(r['stage']=='victory' for r in sample.values())
    before,after = sample('oldjoin-full',300),sample('paired-final',300)
    matching(before,after)
    expected={(role,n,ch,l) for role in HANDS for n in range(3) for ch in range(5) for l in range(4)}
    require({(k[0],k[1],k[3],k[4]) for k in before}==expected, 'invalid chapter or level')
    require(all(r['size']==after[k]['size'] for k,r in before.items()), 'changed route lengths')
    pilots = [keyed(lines(out/name),15) for name in ('auto14.jsonl','actual15.jsonl')]
    matching(*pilots)
    summary = [['指標','Beta 14','Beta 15','範圍']]
    main = []
    control = None
    for index,(pilot,prefix,slow,game) in enumerate(zip(pilots,('oldjoin','endjoin'),('slow14.log','actualslow.log'),(before,after))):
        require(not any(r['problems'] for r in pilot.values()), 'pilot fault')
        times = timing(slow)
        a,b = sample(prefix+'-normal'),sample(prefix+'-rotate')
        if control is not None:
            matching(a,control)
        control = a
        same,extra = order_result(a,b)
        require(len(extra)==15, 'missing first extra contact')
        if index:
            for j in range(4):
                forced=sample('endjoin-'+str(j))
                matching(a,forced)
                for r in forced.values():
                    first=r['waves'][1]
                    require(first['shown'][j]==first['bought'] and r['cleared']==4, 'forced path incomplete')
        main.append([len({r['camps'][1]['bought'] for r in pilot.values()}),
                     sum(r['bought'] for r in pilot.values()),
                     sum(r['camps'][2]['crafts']>0 for r in pilot.values()),
                     same,statistics.median(extra),max(extra),
                     *[str(min(t[k] for t in times.values()))+'–'+str(max(t[k] for t in times.values()))
                        for k in ['loot','return','nextTrip']],wins(game)])
    for label,scope,x,y in zip(['首選不同物品數','成功取物次數','第三區前完成合成','換位仍選同件','首次追擊命中中位秒數',
                                '首次追擊命中最慢秒數','首選出現秒數','首趟回城秒數','強化後再出發秒數','完成旅程局數'],
                               ['自動遊玩 15 局','自動遊玩 45 次','自動遊玩 15 局','輪換 15 對','選物測試 15 局','選物測試 15 局',
                                '慢速腳本 5 職業','慢速腳本 5 職業','慢速腳本 5 職業','固定舊策略 300 對'],*main):
        summary.append([label,x,y,scope])
    save('FARBOUND-gameplay.csv',summary)
    save('FARBOUND-first-act.csv', [['武器','種子','版本','首選','過區取物','進入第三區時合成次數','通關']]+
         [[HANDS[k[0]][k[1]],k[2],'Beta '+str(14+j),r['camps'][1]['bought'],r['bought'],r['camps'][2]['crafts'],
           int(r['stage']=='victory')] for k in sorted(pilots[0]) for j,p in enumerate(pilots) for r in [p[k]]])
    save('FARBOUND-paired.csv',[['武器','種子','章','操作水平 0–3','Beta 14 清區數','Beta 15 清區數','區域總數']]+
         [[HANDS[k[0]][k[1]],k[2],k[3]+1,k[4],before[k]['cleared'],after[k]['cleared'],after[k]['size']]
          for k in sorted(before)])
    print(*summary,sep='\n')
    print('Forced first choices 60/60, expedition victories',wins(sample('endjoin-road')),'/ 15')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    parser.add_argument('--baseline',type=Path,help='collect new samples against a clean exported Beta 14 tree')
    args=parser.parse_args()
    if args.baseline:
        collect(args.output.resolve(),args.baseline)
    report(args.output.resolve())
