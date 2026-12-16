"""Music for the island, violet forest, snow line and sky sanctuary.
Run with the same VSCO 2 CE samples as grove/score/compose.py.
The four scores can be rendered in any order. Only 'pack' writes the bank.
"""
import sys, json, base64, random
from pathlib import Path
sys.dont_write_bytecode=True
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'grove'/'score'))
from compose import Orchestra, export, midi, out, SR, sound

# Each part is eight bars. Melodies are in concert pitch. A plus sign
# on a bass means a major seventh, a minus sign a minor seventh.
charts={
 1:('紙船出港',6,[156,222,237],[
"""G D5:2 B4 G4:2 A4
C C5 E5:2 D5:2 G4
Am A4 C5:2 E5 D5 C5
D B4:2 A4 A4:2 -
G D5:2 B4 G4 A4 B4
F C5:3 A4:2 C5
C G5 E5 D5 C5 G4 A4
D B4:2 A4 D5:2 -""",
"""Em B4 E5 B4 G4:2 E4
Bm F#4:3 D4:2 F#4
C G4 B4 C5 E5:2 D5
G B4:3 -:2 A4
Am C5:2 E5 G5:2 E5
Em B4 E5:2 E5:2 B4
F A4:2 C5 F5 E5 C5
D D5:4 -:2""",
"""Gm D5 G4 Bb4 D5:2 F5
Eb Eb5:2 Bb4 G4:2 F4
Cm G4 Eb4 C4 G4:2 C5
D A4:2 G4 F#4:2 A4
Gm D5:2 Bb4 D5 G5 F5
F A4 C5:2 F5:2 G5
Eb Eb5 D5 Bb4 G4 Bb4 C5
D A4:2 F#4 D4:3"""]),
 2:('月下的孢子雨',6,[134,202,218],[
"""Dm - A4 D5 E5:2 F5
G B4:3 A4 G4 D4
F F4:2 A4 C5:2 A4
C G4:4 E4:2
Dm A4 D5 E5 F5:2 A5
Am G5:2 E5 C5:2 -
G B4 G4 D5:2 A4 B4
A C#5:3 E5:2 -""",
"""Bb D5 F5:2 D5 A4 Bb4
C E5:4 D5:2
Am C5:2 E5 G5 E5 C5
Dm A4:3 F4:2 -
Gm G4:2 Bb4 F5:2 D5
F C5 F4 A4 C5:2 C5
G B4:2 D5 G5:2 F5
A E5:2 C#5 A4:3""",
"""Dm A4 A4 D5 F5 E5 D5
Eb Bb4:2 G4 Eb5:2 D5
Gm F5 D5 Bb4 G4:2 D5
A E5:2 A4 C#5 A4 E4
Dm D4 F4 A4 D5 F5 A5
Bb F5:2 D5 Bb4:2 F4
Em E4 G4 B4 E5:2 D5
A C#5:4 A4:2"""]),
 3:('雪後第一班車',8,[168,226,247],[
"""Em B4:3 G4 F#4:2 E4:2
C E5:2 D5 B4 G4:3 -
G D5:3 B4 A4:2 G4:2
D A4 B4 F#4 D4 F#4:4
Am C5:2 E5 B4 C5:2 A4:2
Em B4 G4 E4:2 G4:2 B4:2
C E5:2 G5:2 E5 D5 B4 A4
B F#4:3 D#4 B4:3 -""",
"""G G4:2 B4 D5 G5:3 F#5
D E5 D5 A4:2 A4:3 B4
Em E5:2 F#5 G5 D5:2 B4:2
Bm F#5:3 D5 B4:4
C C5 B4 G4 A4 C5:2 E5:2
G D5:3 B4 G4:2 D4:2
Am E4 G4 A4 C5 E5:2 C5:2
B B4:3 A4 F#4:3 D#4""",
"""Em B4 G4 E4 F#4 B4:2 E5:2
F C5:2 A4:2 F4 E4 C5 A4
C E5:3 D5 G4 E4 G4 B4
B F#4 D#4 B3:2 F#4:2 A4:2
Em B4:2 E5 F#5 G5:2 E5:2
D F#5 D5 A4 D5 F#5:3 -
C E5 G5 E5 C5 B4 C5 D5 C5
B B4:3 F#4 D#4:2 B3:2"""]),
 4:('天空的齒輪',8,[180,233,249],[
"""F C5:2 A4 C5 F5:3 E5
G D5:2 B4:2 G4:3 D4
Am E4:2 G4 A4 E5:2 D5 C5
C G4:4 -:2 G4 A4
F C5:3 A4 F4:2 G4 A4
G B4:2 D5 B4 G5:2 F5 D5
C E5:2 C5 B4 G4:2 E4 G4
C C5:5 -:3""",
"""Bb F5:2 D5 Bb4 F4:2 Bb4:2
C E5 D5 C5 G4 E4:2 G4:2
F A4:3 C5 F5 E5 C5 A4
Dm D5:4 -:2 C5 D5
Eb G5:2 F5 Eb5 D5:2 Bb4:2
Bb F5 D5 F5 D5 Bb4:2 F4:2
G G4 B4 D5 F5 G5:2 D5:2
C E5:3 G4 C5:3 -""",
"""F C5 F4 A4 C5 F5:2 C5:2
Eb Bb4:2 G4 Eb4 G4 Bb4 D5 Eb5
Bb F5:2 D5:2 Bb4 F4 Bb4 D5
C E5:3 G5 C5:2 G4:2
Dm A4 D5 A4 F4 A4:2 D5:2
Am E5:2 A4:2 E4 G4 A4 C5
G D5 B4 G4:2 B4 D5 F5 D5
C G4 C5 E5 G5 E5:3 -"""])
}
def chord(tag):
    root=midi(tag.rstrip('m')+'2')
    if root>40:root-=12
    return root,root+(3 if tag.endswith('m') else 4),root+7
def parse(section,u):
    rows=[]
    for mark in section.replace('Eb','D#').replace('Bb','A#').splitlines():
        tag,bar=mark.split(' ',1)
        assert sum(float(s.partition(':')[2] or 1) for s in bar.split())==u,bar
        rows.append((chord(tag),bar))
    assert len(rows)==8
    return rows
def perform(o,c,act,score):
    # Different endings let the final cadence lead into the first downbeat.
    u=o.unit
    score=[parse(section,u) for section in score]
    order=[[0,1,0,1],[1,0,2,0],[2,0,2,1]][act]
    if c==2 and not act:order=[0,1,0]
    rng=random.Random(c*137+act*407)
    for k,j in enumerate(order):
        for bar,((r,b,d),tune) in enumerate(score[j]):
            t=(k*8+bar)*u
            last=bar==7
            # Leave space around the tune. The reply in bars 5-8 is
            # voiced on an instrument with a contrasting attack.
            if not act:
                pair=[None,('mari','fl'),('clar','harp'),('vn','clar'),('horn','fl')][c]
                part=pair[(bar//4+k)%2] if k!=2 else ('harp' if c%2 else 'vp')
            elif act==1:
                part=['vi','fl','vn','clar'][k]
                if c==1 and k==0:part='mari'
            else:part=['horn','vn','fl','horn'][k]
            trans=-12 if part=='horn' or part=='clar' and c==2 and bar<4 else 0
            o.tune(part,t,tune,.77 if part=='horn' else .69,trans)
            if k==3 and act or k==2 and not act and bar>=4:
                o.tune('vn' if part!='vn' else 'vi',t,tune,.247)
            if act==2 and bar%4 in (0,3):
                o.tune('st',t,tune,.35,-12)
            if not act:
                wander(o,t,c,r,b,d,k,bar)
            else:
                chase(o,t,c,r,b,d,k,bar,act==2)
            if bar%4==3:
                for ix,key in enumerate([d+24,r+36,b+36] if c!=2 else [b+36,d+36,r+48]):
                    o.put('bell' if c!=1 else 'mari',key,t+u-2+.5*ix,1.58,.162)
            if not act and bar==0 and k in (0,2):
                o.put('bell',d+36,t,3.66,.124)
            if last and k==len(order)-1:
                o.put('harp',d+24,t+u-1.5,2.4,.31)
                o.put('harp',r+36,t+u-1,2.2,.31)
                o.put('harp',b+36,t+u-.5,1.6,.282)
def wander(o,t,c,r,b,d,k,bar):
    u=o.unit
    if c==1:
        # Loping delay into the offbeat, short violin upbeats and conga.
        for j,n in enumerate([r,d,r+12,d,b+12,d]):
            if j in (0,3):o.put('cp',n,t+j,2.1,.68 if not j else .48)
            else:o.put('vp',n+24,t+j+.063,1.3,.394)
        for m,v in [(1,.29),(4,.217)]:
            o.put('harp',b+24,t+m,1.8,v);o.put('harp',d+24,t+m+.1,1.77,v)
        o.rhythm('shaker',t,(1,.15),(2,.237),(4,.149),(5,.19))
        if k!=2:
            o.rhythm('conga',t,(0,.26),(2,.218),(3.5,.143),(5,.262))
            o.rhythm('wood',t,(4,.146))
    elif c==2:
        o.put('cello' if k==1 else 'cp',r+12,t,4.3,.453)
        o.put('mari',d+12,t+3,2.18,.32)
        for j,n in enumerate([r+12,d+12,b+24,d+24,r+36,b+24]):
            if k==0 and bar<4 and j in (2,5):continue
            o.put('harp',n,t+j,2.42,.397,-.36+j*.142)
        if k!=0:
            o.put('fl',b+24,t+.033,2.8,.21,.36)
            if bar%2:o.put('fl',r+24,t+3.025,2.1,.164,.27)
            for j in [1,3,4.5]:o.rhythm('log',t,(j,.12 if j>1 else .16))
    elif c==3:
        o.put('cello',r+12,t,4.34,.38);o.put('cp',d,t+4,2.41,.44)
        seq=[r+12,d+12,b+24,d+24,b+24,d+12,r+24,b+24]
        for j,n in enumerate(seq):
            if k==2 and j%2:continue
            o.put('harp',n,t+j,2.23,.35+.17*(j%4==0))
        if bar%2==0 or k in (1,3):
            for j in [2,5.5,6]:o.put('bell',d+36 if j>4 else b+36,t+j,2.33,.154)
        if k and k!=2:o.rhythm('shaker',t,(1,.084),(3,.11),(5,.078),(7,.124))
    else:
        o.put('horn' if k==1 else 'cello',r+12,t,6.64,.359)
        o.put('cp',r,t,2.21,.614);o.put('cp',d,t+4,2.214,.426)
        for j in [0,1,2,4,6,7]:
            n=[r+24,b+24,d+24,b+24][j%4]
            o.put('vp' if k%2 else 'harp',n,t+j,1.38,.37)
        if k!=2:o.rhythm('tenor',t,(0,.154),(4,.193),(7,.116))
        if bar%2:o.rhythm('shaker',t,(2,.13),(3,.09),(5,.073),(6,.128),(7,.13))
    if k!=2 and (c==3 or k or bar>=4):
        o.put('vn',b+24,t+.08,u-.41,.196,-.58)
        o.put('vn',d+24,t+u/2,u/2-.128,.185,.55)
        if k==3:o.put('clar',r+24,t+u/2,u/2-.15,.213)
def chase(o,t,c,r,b,d,k,bar,big):
    u=o.unit;breakdown=k==1 and bar<4
    phrase=[0,3] if u==6 else [0,3,6] if c==4 else [0,2,4,7]
    for j,n in enumerate([r,d,r+12,r,d,b+12,d,r+12][:u]):
        weight=j in phrase
        if not breakdown or weight:
            o.put('cs' if big else 'cp',n,t+j,.941,.699 if weight else .425)
        if weight:
            o.put('vi',b+24 if j else d+24,t+j,.848,.443)
            if big or c==4:o.put('st',r+12,t+j,1.2,.392)
        if j%2!=0 and c in (1,2):
            o.put('mari' if c==1 else 'harp',b+24 if j!=3 else d+24,t+j,1.276,.37)
    if not breakdown:
        o.put('vn',b+24,t+.043,u/2,.239,-.47)
        o.put('cello' if c!=4 else 'horn',d+12,t+u/2,u/2-.164,.32)
        if big:o.put('horn',b+12,t+.043,u-.83,.31)
    if not breakdown or bar%2:
        o.rhythm('kick',t,*[(j,.55 if not j else .338) for j in phrase])
        o.rhythm('snare' if big else 'rim',t,(u/2,.335),(u-1,.223))
        o.rhythm('conga' if c in (1,2) else 'tenor',t,(1,.184),(u/2+.5,.211),(u-2,.238))
        for j in range(u):o.rhythm('hat' if (j%2==0) else 'shaker',t,(j,.085 if not j%2 else .168))
    if c==2:o.rhythm('log',t,(2,.142),(3,.16),(5,.206))
    if c==3 and big:o.rhythm('anvil',t,(0,.112),(4,.081))
    if bar%4==3:
        for j in range(4):o.rhythm('snare' if big else 'tenor',t,(u-2+j*.5,.116+.035*j))
    if bar in (0,4):
        o.rhythm('drum',t,(0,.57 if big else .363))
        o.rhythm('cym',t,(0,.188 if big else .129))
    if big and c==4:o.rhythm('drum',t,(6,.29))
def key(c,act):return 'realm'+str(c)+'_'+['camp','battle','boss'][act]
def render(c,act):
    name,u,tempos,score=charts[c]
    bars=24 if c==2 and not act else 32
    o=Orchestra(bars,tempos[act],unit=u,seed=2849+c*344+act*13)
    perform(o,c,act,score)
    export(key(c,act),o.y,.136,'144k',True,[.21,.32,.285,.27][c-1])
def pack():
    ids=[key(c,act) for c in charts for act in range(3)]
    clips={n:base64.b64encode((out/(n+'.mp3')).read_bytes()).decode() for n in ids}
    (here/'realm-music.js').write_text('// Original Five Realms variations · see arrange.py and VSCO 2 CE credits\nwindow.realmMusic='+json.dumps(clips,separators=(',',':'))+';\n')
if __name__=='__main__':
    flags=sys.argv[3:]
    for c in charts:
        for act in range(3):
            if str(c) in flags or key(c,act) in flags or not flags:render(c,act)
    if not flags or 'pack' in flags:pack()
