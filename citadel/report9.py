"""python3 report9.py path/to/raw path/to/output"""
import json,sys,csv,statistics as stats,math
from pathlib import Path
from collections import Counter,defaultdict
root,out=map(Path,sys.argv[1:])
out.mkdir(exist_ok=True,parents=True)
roles='knight warrior mage ranger assassin'.split()
levels='隨性 普通 熟練 高手'.split()
report=['# FARBOUND 9.0 測試版平衡紀錄','',
'每組使用相同種子、五職業、各三種武器。9.0 全章每組 100 個種子，每個職業的每種流派跨三武器共 60 局。驗證組另用 40 個新種子。職業差為最高與最低通關率之差，單位為百分點。',
'8.0 使用舊整備策略。9.0 加入流派、奇遇與配裝決策，跨版本比較涵蓋 AI 改動。9.0 第一、二輪及全章第五章使用同一策略，可直接比較。試驗組只用十個種子。',
'模擬以每秒 30 幀執行遊戲邏輯，略過繪圖、聲音和磁碟操作。各級有不同反應、選裝和等待時間。時間是勝局的模擬秒數中位數，不能代表真人學習或留存。逾時當作未通關。','',
'|版本|章|水平|局|通關 %|騎士|戰士|法師|遊俠|刺客|差距|秒|逾時|','|---|---|---|---|---|---|---|---|---|---|---|---|---|']
files=[]
def writer(name,fields):
 f=open(out/(name+'.csv'),'w',encoding='utf-8-sig',newline='')
 files.append(f)
 w=csv.writer(f);w.writerow(fields.split());return w
detail=writer('builds','batch chapter level role axis index games won win_pct')
zones=writer('zones','batch chapter level zone entered defeated timed_out')
draft=writer('draft','chapter level item offers chosen pct present_at_entry')
opening=writer('opening','level total hit_by_30 median_first_hit median_third_fight saw_cut equipped_cut crafted encounters finished_by_600')
cause=writer('death','chapter level enemy area ram count')
paired=writer('paired','level baseline seeds delta_pp lower95 upper95')
def won(r):return r['stage']=='victory'
def rate(a):return 100*sum(map(won,a))/len(a)
total=0
pairs={}
for name,label in zip('old polish polish2 baseline pilot first second full holdout final unseen curves release'.split(),'8.0原版 8.0修訂一 8.0修訂二 8.0基線 9.0試驗 9.0首輪 9.0二輪 9.0三輪 9.0三輪驗證 9.0四輪 9.0第五章驗證 9.0中段修訂 9.0發布版'.split()):
 for c in range(5) if name in ('full','final','release') else [1,2,3] if name=='curves' else [4]:
  for l in range(2 if name=='curves' else 4):
   rows=[json.loads(x) for x in (root/name/f'0-{c}-{l}').read_text().splitlines()]
   count={'unseen':40,'holdout':40,'pilot':10}.get(name,100)
   ids={(x['role'],x['stance'],x['seed']) for x in rows}
   assert len(ids)==len(rows)==15*count and all(x['chapter']==c and x['l']==l for x in rows),(name,c,l,len(rows))
   offset={'holdout':100,'unseen':140}.get(name,0)
   assert ids=={(r,w,4327+101*i) for r in roles for w in range(3) for i in range(offset,offset+count)}
   if name in ('final','unseen','release'):
    assert all(x['school']==((x['seed']-4327)//101)%5 and x['stage'] in ('victory','lose') for x in rows)
   if name not in ('old','final','release'):total+=len(rows)
   rates=[]
   for role in roles:
    g=[x for x in rows if x['role']==role]
    assert len(g)==count*3
    rates.append(rate(g))
    for axis in ('stance','school'):
     for n in range(3 if axis=='stance' else 5):
      a=[x for x in g if x.get(axis)==n]
      if a:detail.writerow([name,c+1,l,role,axis,n,len(a),sum(map(won,a)),round(rate(a),2)])
   times=[r['t'] for r in rows if won(r)]
   timeout=sum(r['stage'] not in ('victory','lose') for r in rows)
   line=[label,c+1,levels[l],len(rows),*[f'{a:.1f}' for a in [rate(rows),*rates,max(rates)-min(rates)]],stats.median(times) if times else '-',timeout]
   report.append('|'+'|'.join(map(str,line))+'|')
   for z in range(1,rows[0]['size']+1):
    reached=[r for r in rows if len(r['waves'])>=z]
    zones.writerow([name,c+1,l,z,len(reached),*[sum(len(r['waves'])==z and r['stage']==p for r in reached) for p in ['lose','fight']]])
   if c==4 and name in ('first','second','final'):
    pairs[name,l]=dict(zip([(r['role'],r['stance'],r['seed']) for r in rows],map(won,rows)))
   if name!='release':continue
   if c==0:
    def ever(test):
     return sum(any(test(w) for w in r['waves']) for r in rows)
    opening.writerow([l,len(rows),sum(0<x['first']<=30 for x in rows),stats.median(r['first'] for r in rows),
                      stats.median(r['waves'][2]['at'] for r in rows if len(r['waves'])>=3),
                      ever(lambda w:any(i and i.startswith('T') for i in w['shown'])),ever(lambda w:w['cuts']),
                      ever(lambda w:w['crafts']),ever(lambda w:w.get('event') is not None),
                      sum(won(r) and r['t']<=600 for r in rows)])
   shown,chosen,bag=Counter(),Counter(),Counter()
   deaths=Counter()
   for r in rows:
    if r['stage']=='lose':
     d=r.get('death') or {}
     deaths[d.get('kind','unknown'),d.get('area'),d.get('ram')]+=1
    for w in r['waves']:
     shown.update(set(w['shown']));bag.update(set(w['bag']))
     if w['bought'] in w['shown']:chosen[w['bought']]+=1
   for i,n in shown.items():draft.writerow([c+1,l,i,n,chosen[i],round(100*chosen[i]/n,2),bag[i]])
   for key,n in deaths.items():cause.writerow([c+1,l,*key,n])
for l in range(4):
 for b in ('first','second'):
  delta=defaultdict(float)
  for k,v in pairs['final',l].items():delta[k[2]]+=(v-pairs[b,l][k])*100/15
  avg=stats.mean(delta.values());margin=1.984*stats.stdev(delta.values())/math.sqrt(len(delta))
  paired.writerow([l,b,len(delta),*[round(x,2) for x in (avg,avg-margin,avg+margin)]])
report+=['',f'今次主測試共 {total+31200:,} 局，另列 8.0 已發布版歷史 6,000 局。','',
'第四輪沿用第三輪未更動的職業和章節，第一至四章換入重測的法師，首章換入重測的遊俠，第五章換入整章重測。另有第五章法師 1,200 局相容性修訂測試，共計新增 13,200 局，第四輪混合表不重複計算。其後第二至四章先重測隨性和普通組共 9,000 局，再以四個水平重測 18,000 局。發布版保留第四輪首、末章不變。遠征另作冒煙測試，不計入主測試。部分程序輸出完成後關閉逾時，已核對輸出完整度。','','CSV 的水平由 0 至 3，職業順序同上，武器和流派從 0 開始，流派順序見遊戲選單。paired 以種子為單位計算第五章配對差和近似 95% 區間，調參組重用種子，另看新種子結果。draft 記錄初次展示的物品及最終選擇吻合次數，改選後才出現者不計。入場持有包含初始裝備與重複攜帶。zones 記錄各區到達和戰敗數。']
(out/'Balance.md').write_text('\n'.join(report)+'\n')

import re
def table(name):
 with open(out/(name+'.csv'),encoding='utf-8-sig') as f:
  return list(csv.reader(f))[1:]
here=Path(__file__).parent
if (here/'balance9.html').exists():
 for f in files:f.close()
 data={'builds':table('builds'),'zones':table('zones'),
       'school':re.findall(r"^ \['([^']+)'",(here/'schools.js').read_text(),re.M)[:25],
       'stance':re.findall(r"^   \['[a-z]+','([^']+)'",(here/'guild.js').read_text(),re.M)[:15]}
 assert len(data['school'])==25 and len(data['stance'])==15
 (out/'Balance.html').write_text((here/'balance9.html').read_text().replace('__REPORT__',json.dumps(data,ensure_ascii=False)))
