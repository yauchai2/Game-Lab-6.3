"""Flowerbrook. A miniature chamber score and sound bank for the offline game.

python3 compose.py <VSCO directory> <temporary mix directory>
The pinned source paths in samples.json must exist under VSCO directory.
The pre-rendered music.js is included. This tool is only for recomposition.
"""
from pathlib import Path
import math,sys,subprocess,json,random,base64,warnings
import numpy as np
from scipy import signal
from scipy.io import wavfile
from functools import lru_cache

HERE=Path(__file__).resolve().parent
sources=Path(sys.argv[1])
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
samples=json.loads((HERE/'samples.json').read_text())
SR=44100
def midi(n):return 'C C# D D# E F F# G G# A A# B'.split().index(n[:-1])+(int(n[-1])+1)*12
def rms(x):return math.sqrt(float(np.mean(x*x)))
def filt(x,hz,kind='lowpass',order=2):
    return signal.sosfilt(signal.butter(order,hz,btype=kind,fs=SR,output='sos'),x,axis=0).astype('f')
pool={}
for name,rel in samples.items():
    f=sources/rel
    if not f.exists():f=sources/(name+'.wav')
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        sr,x=wavfile.read(f)
    x=x.astype('f')
    if x.ndim>1:x=np.mean(x,axis=1)
    x/=max(1,float(np.abs(x).max()))
    if sr!=SR:x=signal.resample_poly(x,SR,sr)
    parts=name.split('_');inst=parts[0]
    base=midi(parts[1])+(0 if inst=='harp' else 12) if len(parts)>1 else 0
    x=filt(x,31 if inst in ['drum','kick'] else 47,'highpass')
    threshold=.033 if inst in ['vn','fl','cello','clar','horn'] else .021
    first=np.nonzero(abs(x)>threshold)[0][0]
    x=x[max(0,first-310):]
    # Normalize articulation by the loudest short-term energy, retaining each transient.
    n=len(x)//3072;win=x[:3072*n].reshape(n,3072)
    x=x*(.15/np.sqrt((win*win).mean(axis=1).max()))
    pool.setdefault(inst,[]).append((base,x))
@lru_cache(maxsize=512)
def sound(inst,key,steps):
    base,x=min(pool[inst],key=lambda p:abs(p[0]-key))
    rate=2**((key-base)/12)
    attack=.004
    long=inst in ['vn','fl','cello','clar','horn']
    if long:attack=.027
    release=.135 if long else .17
    if inst in ['harp','bell','mari','cp','vp']:release=.48
    if inst in ['cym','shimmer','drum','kick']:release=1.
    duration=steps*.01
    length=min(round(SR*(duration+release)),int((len(x)-1)/rate))
    a=np.arange(length,dtype='f')
    y=np.interp(a*rate,np.arange(min(len(x),int(a[-1]*rate)+3)),x[:int(a[-1]*rate)+3]).astype('f')
    y*=np.sin(np.minimum(1,a/(SR*attack))*math.pi/2)**2
    y*=np.minimum(1,(length-1-a)/(SR*min(release,length/SR*.56)))**1.6
    if long:y*=.92+.08*np.sin(a/SR*5.)
    if inst in ['fl','clar','bell','vn']:y=filt(y,8000)
    return y
def hall(mix,seed=10,wet=.23,loop=True):
    rng=np.random.default_rng(seed)
    size=len(mix)
    for side in [0,1]:
        t=np.arange(round(SR*1.72))/SR
        tail=rng.standard_normal(len(t))*np.exp(-t*3.6)*np.clip((t-.015)*35,0,1)
        tail=filt(filt(tail,6400),215,'highpass')
        ir=tail/np.sqrt(np.sum(tail*tail))
        for d,level in [(.031,.42),(.062,.29),(.103,.18),(.161,.13)]:
            ir[int((d+rng.uniform(-.004,.004))*SR)]+=level
        y=signal.oaconvolve(mix[:,side]*.68+mix[:,1-side]*.32,ir)
        if loop:
            for k in range(size,len(y),size):y[:len(y[k:k+size])]+=y[k:k+size]
        mix[:,side]+=y[:size]*wet
    return mix
def export(name,mix,gain=.139,rate='160k',loop=True,room=.2):
    if room:mix=hall(mix,wet=room,loop=loop)
    if not loop:
        mix[-int(SR*.3):]*=np.linspace(1,0,int(SR*.3))[:,None]
    mix*=gain/rms(mix)
    mix=.91*np.tanh(mix/.93)
    print(name,round(len(mix)/SR,3),'s / rms',round(20*math.log10(rms(mix)),2),'dB',flush=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a',rate,'-map_metadata','-1',str(out/(name+'.mp3'))],input=mix.astype('<f').tobytes(),check=True)
pan={'cp':.28,'vi':-.37,'vn':-.3,'vp':-.17,'mari':.37,'cs':.29,'cello':.31,'horn':.12,'fl':-.08,'clar':.19,'bell':-.39,'harp':-.32,'shaker':.38,'hat':-.47,'snare':.13,'tenor':.27,'conga':-.45,'cym':-.14}
class Orchestra:
    def __init__(self,bars,tempo,unit=6,seed=314,loop=True):
        self.unit=unit;self.loop=loop
        self.beat=60/tempo
        self.rng=random.Random(seed)
        self.y=np.zeros((round(SR*bars*unit*self.beat),2),dtype='f')
    def put(self,inst,n,t,d,v,p=None):
        if type(n)==str:n=midi(n)
        y=sound(inst,n,round(d*self.beat*100))
        s=(t*self.beat+self.rng.uniform(-.009,.009))
        if inst in ['vn','cello','fl','horn','clar']:s-=.033
        pos=round(s*SR)
        if self.loop:pos%=len(self.y)
        else:pos=max(0,pos)
        if pos>=len(self.y):return
        if p==None:p=pan.get(inst,0)+self.rng.uniform(-.07,.07)
        m=(np.array([math.sqrt(1-p),math.sqrt(1+p)],'f')*(v*self.rng.uniform(.9,1.045)))[None,:]
        n=min(len(self.y)-pos,len(y))
        self.y[pos:pos+n]+=y[:n,None]*m
        if self.loop and n<len(y):self.y[:len(y)-n]+=y[n:,None]*m
    def tune(self,part,t,bar,v=1,shift=0):
        tt=t
        for mark in bar.split():
            sym,_,dur=mark.partition(':');d=float(dur or 1)
            if sym!='-':
                self.put(part,midi(sym)+shift,tt,d*(.95 if d>=2 else .81),v*(1 if (tt-t) in (0,3,4) else .89))
            tt+=d
        assert tt==t+self.unit,bar
    def rhythm(self,inst,t,*hits):
        for pos,v in hits:self.put(inst,0,t+pos,2.9 if inst in ['drum','cym'] else 1.22,v)
    def finish(self,name,room=.225):
        export(name,self.y,loop=self.loop,room=room)

# Eight-bar antecedent and answer. Reharmonized at the bridge and in the march.
brook=[
 ('D','A4 D5:2 F#5:2 E5'), ('A','C#5:2 A4 E5:2 -'),
 ('Bm','F#5 D5 B4 C#5:2 D5'),('G','B4:3 - A4 B4'),
 ('D','A4 D5:2 F#5 A5:2'),('Em','G5:2 E5 B4:2 G4'),
 ('G','A4 B4 D5 G5:2 F#5'),('A','E5:4 - A4'),
 ('D','D5:2 E5 F#5:2 A5'),('F#m','C#6:2 B5 A5:2 -'),
 ('G','B5 G5 D5 B4:2 D5'),('D','F#5:3 - E5 D5'),
 ('Em','G5:2 F#5 E5 B4 G4'),('A','A4:2 B4 C#5 E5 A5'),
 ('D','F#5 E5 D5 A4:2 C#5'),('D','D5:4 -:2')]
bridge=[
 ('Bm','F#4:2 A4 B4:3'),('F#m','C#5:2 E5 F#5:3'),
 ('G','G5 F#5 E5 D5:2 B4'),('D','A4:4 -:2'),
 ('Em','G4:2 B4 E5 G5:2'),('Bm','F#5:2 E5 D5:2 B4'),
 ('C','E5:2 D5 C5 G4:2'),('A','A4:3 C#5:2 E5')]
outro=[
 ('G','D5 B4 G4 A4 B4 D5'),('A','E5:2 A5 A5:2 -'),
 ('Bm','B5 A5 F#5 D5:2 F#5'),('D','A5:3 - D5 E5'),
 ('G','G5:2 E5 D5 B4 G4'),('A','A4:2 B4 C#5:2 E5'),
 ('D','F#5 D5 A4 D5:2 F#5'),('A','E5:4 -:2')]
roots={'D':38,'A':33,'G':31,'Em':40,'Bm':35,'F#m':30,'C':36,'D#':39,'Dm':38,'Bb':34,'Gm':31,'F':29,'Am':33,'E':40,'F#':30}
def chord(name):
    root=roots[name]
    return root,root+(3 if name.endswith('m') else 4),root+7
def camp():
    o=Orchestra(48,177)
    for i,(name,bar) in enumerate(brook+bridge+outro+brook[:8]+outro):
        t=i*6;a,b,c=chord(name)
        part='clar' if i in range(16,24) or 4<=i%16<8 else 'fl'
        if 32<=i<40:part='harp'
        o.tune(part,t,bar,.88 if part=='harp' else .64,-12 if part=='clar' and i>=16 else 0)
        for v,n in enumerate(([a+12,c+12,b+24,a+24,b+24,c+12] if i%2==0 else [a+12,b+12,c+12,b+24,c+12,b+12])):
            if 32<=i<40 and v%3!=0:continue
            o.put('harp',n,t+v,2,[.55,.43,.51,.52,.45,.4][v])
        for j,n in enumerate([a,c]):
            o.put('cp',n,t+3*j,2.9,.7 if j==0 else .48)
            if i<8 or i>=40 or 16<=i<22:
                o.put('vp',b+24,t+3*j+1,1.3,.41)
                o.put('vp',c+24,t+3*j+2,1.3,.37)
        if 8<=i<16 or 24<=i<32 or i>=40:
            o.put('vn',b+24,t,5.78,.24,-.38)
            o.put('vn',c+24,t+.04,5.6,.17,.41)
            o.put('cello',a+12,t,2.4,.27)
        if i%4==3:
            for k,n in enumerate([a+24,c+24,b+36]):o.put('bell',n,t+4+k*.5,1.3,.135)
        if i%8==0:o.put('bell',a+36,t,2.7,.16)
        if 8<=i<32 or i>=40:o.rhythm('shaker',t,(1,.125),(2,.17),(4,.14),(5,.128))
        if i%8 in [3,7]:o.rhythm('wood',t,(4,.073),(4.5,.046))
    o.finish('camp',.27)
if __name__=='__main__' and (len(sys.argv)==3 or 'camp' in sys.argv[3:]):camp()
# Eighth-note string ostinato. Accented 3+3+2 with airy rests in the top line.
ridge=[
 ('Bm','B4:2 F#4 B4 D5:2 E5 F#5'),('G','G5:3 F#5 D5:2 B4:2'),
 ('D','A4 D5:2 F#5:2 E5 D5 A4'),('A','C#5:2 E5 A4:2 A4 B4 C#5'),
 ('Bm','D5:2 F#5 B5 A5:2 F#5:2'),('G','G5 F#5 E5 D5 B4:2 D5 E5'),
 ('Em','G5:2 B5:2 E5:2 F#5 G5'),('F#','F#5:4 C#5:2 A#4:2'),
 ('D','A4 D5:2 F#5:2 E5 F#5 A5'),('A','C#6:2 B5 A5 E5:2 A4 B4'),
 ('G','D5:2 G5 B5 A5:2 G5:2'),('Bm','F#5:3 D5 B4:4'),
 ('Em','E5 B4 E5 G5:2 B5:2 A5'),('D','F#5 D5 A4 D5 F#5:2 A5:2'),
 ('A','E5:2 A5:2 C#6 B5 A5 E5'),('F#','F#5:5 - C#5 A#4')]
wind=[
 ('Bm','B4:3 D5 F#5:2 A5:2'),('F#m','G5:2 F#5 E5 C#5:2 A4:2'),
 ('G','B4:2 D5 E5 D5:2 G4 A4'),('D','F#4:4 -:2 F#4 A4'),
 ('Em','G4:2 B4 E5 G5:2 F#5:2'),('Bm','D5:2 B4 D5 A4:2 F#4:2'),
 ('G','G4:2 D5:2 B4 C#5 D5 E5'),('A','E5:3 A5 E5:2 C#5:2')]
flame=[
 ('Dm','D5:3 A4 D5:2 E5 F5'),('Bb','F5 D5 A#4 F4 A#4:2 D5:2'),
 ('Gm','G5:2 D5 G5 A5:2 A#5:2'),('A','A5:3 E5 C#5:4'),
 ('Dm','D5 F5:2 A5:2 G5 F5 D5'),('C','E5:3 G5 C6:2 B5:2'),
 ('Bb','A#5:2 F5 D5 A#4 D5 F5 G5'),('A','E5:4 C#5:2 E5:2'),
 ('Gm','D5:2 G5:2 A5 A#5 G5 D5'),('Dm','F5:2 E5 D5 A4:2 D5 F5'),
 ('Bb','A#5:3 A5 F5:2 D5:2'),('C','G5:3 F5 E5:2 C5:2'),
 ('Dm','D5:2 A5 F5 D5:2 A4:2'),('Gm','G4 A#4 D5 G5 A#5:2 G5:2'),
 ('A','A5:2 G5 F5 E5:2 C#5:2'),('A','E5:2 A4:2 C#5 D5 E5 A5')]
firebridge=[
 ('Bb','A#4:2 F5:2 A#5:4'),('C','C6:2 B5 A5 G5:2 E5:2'),
 ('F','F5 A5:2 C6:2 A5 G5 F5'),('Dm','A5:2 D5:2 F5:2 E5:2'),
 ('Gm','D5:2 G5 D5 A#4:2 G4:2'),('Bb','F4 A#4 D5 F5 G5:2 F5:2'),
 ('E','E5:3 B4 G#4:2 B4:2'),('A','C#5:3 E5 A5:2 E5:2')]
def combat(boss=False):
    seq=(flame+firebridge+flame[8:]+flame[:8]+firebridge if boss else ridge+wind+ridge[8:]+ridge[:8]+wind)
    o=Orchestra(len(seq),295 if boss else 271,8,seed=517 if boss else 156)
    for i,(name,bar) in enumerate(seq):
        t=i*8;a,b,c=chord(name)
        verse=i//8
        quiet=verse==2
        if boss:
            inst='clar' if quiet else 'horn' if verse in (0,4) else 'vn'
        else:inst='clar' if quiet else 'fl' if verse in (1,4) else 'vn'
        o.tune(inst,t,bar,.69 if inst=='vn' else .78,-12 if inst in ('clar','horn') else 0)
        if verse not in [0,2]:
            o.tune('vi' if boss else 'mari',t,bar,.29 if boss else .27,-12 if boss and i%4!=1 else 0)
        if verse==4 or i%8==7:
            o.tune('fl' if boss else 'vp',t,bar,.27)
        # Countermelody on rising string thirds. Brass responses leave room for strikes.
        if i%2==0:
            o.put('vn',b+24,t+.08,3.1,.24,-.54)
            o.put('vn',c+24,t+3.1,4.68,.19,.52)
        if not quiet:
            o.put('horn',b+12,t+.07,3.9,.3)
            for j,v in [(3,.36),(6,.39)]:
                o.put('st',c+12,t+j,.94,v)
                o.put('vi',b+24,t+j,.85,.47)
            if boss:
                o.put('horn',a+12,t+.06,5.94,.51)
                for j,v in [(0,.32),(3,.33),(6,.4)]:o.put('st',a,t+j,1.1,v,-.28)
        else:
            for j,n in enumerate([a+12,c+12,b+24,c+24,a+24,b+24,c+12,b+12]):o.put('harp',n,t+j,1.57,.51)
        o.put('cello',a,t+.05,7.65,.45 if boss else .32)
        # Alternating bowed octaves and pizzicato bounce.
        for j,n in enumerate([a,c,a+12,c,a,c,b+12,c]):
            main=j in (0,3,6)
            if quiet and not main:continue
            o.put('cp' if quiet else 'cs',n,t+j,.96,.71 if main else .43)
            if j in (0,2,5,7):
                k=c+24 if j==5 else b+24 if j==2 else a+24
                o.put('vi' if boss else 'vp',k,t+j,.93,.52 if j==0 else .34)
        if not quiet:
            o.rhythm('kick',t,(0,.64),(3,.37),(4,.5),(6,.36 if boss else .23))
            o.rhythm('snare',t,(2,.28 if boss else .23),(6,.34))
            o.rhythm('drum',t,(0,.41 if boss else .2))
            o.rhythm('tenor' if boss else 'conga',t,(1,.19),(4.5,.28),(5,.18),(7,.24))
        for j in range(8):
            if j%2 or not quiet:o.rhythm('shaker' if j%2 else 'hat',t,(j,.108 if j%2 else .069))
        if i%8 in (3,7):
            for j,d in enumerate([6,6.5,7,7.5]):
                o.rhythm('snare' if boss else 'rim',t,(d,.102+j*.055))
                if boss:o.rhythm('tenor',t,(d,.14+j*.067))
        if i%8==0:
            o.rhythm('cym',t,(0,.24 if boss else .16))
            o.rhythm('drum',t,(0,.43 if boss else .33))
        if i%4==1:
            for j,n in enumerate([a+36,b+36,c+36]):o.put('bell',n,t+6+j*.5,1.9,.125)
    o.finish('boss' if boss else 'battle',.202)
def cadence():
    o=Orchestra(4,244,8,loop=False)
    for t,name,bar in [(0,'G','D5 G5:2 B5:2 A5 G5 D5'),(8,'A','E5:2 A5:2 C#6:2 B5 A5'),(16,'D','D6:7 -')]:
        a,b,c=chord(name)
        for k in ('fl','vn','horn'):o.tune(k,t,bar,.65,-12 if k=='horn' else 0)
        o.rhythm('drum',t,(0,.43))
        for n in [a,b,c]:
            o.put('st',n+12,t,2,.48);o.put('cello',n,t,6.73,.4)
        for j,n in enumerate([a,c,b+12,c+12]):
            o.put('harp',n+24,t+j*.5,3,.6)
    o.rhythm('shimmer',16,(0,.34));o.rhythm('cym',16,(0,.32));o.finish('clear')
if __name__=='__main__':
    if len(sys.argv)==3 or 'battle' in sys.argv[3:]:combat()
    if len(sys.argv)==3 or 'boss' in sys.argv[3:]:combat(True)
    if len(sys.argv)==3 or 'clear' in sys.argv[3:]:cadence()
def grove():
    # Stream, leaves and a few distant call-and-response birds. No field recordings.
    seconds=36.;N=round(SR*seconds)
    rng=np.random.default_rng(239)
    y=np.zeros((N,2),'f');t=np.arange(N)/SR
    for k in [0,1]:
        for lo,hi,vol,period in [(115,695,.6,7),(900,6250,.4,11),(3100,10700,.16,23),(200,2000,.3,8)]:
            v=filt(rng.standard_normal(N+SR),(lo,hi),'bandpass')[SR:]
            amp=np.sin(t*(period+k)*math.tau/seconds+.95+lo)*.08+np.sin(t*math.tau*3/seconds+k)*.14
            y[:,k]+=vol*(1.+amp)*v/rms(v)
    # Point-like drops with upward glissandi.
    for j in range(1660):
        start=rng.uniform(.15,seconds-.22)
        a=rng.uniform(.012,.074)
        u=np.arange(round(a*SR))/SR
        f=rng.uniform(480,2850)
        s=np.sin(math.tau*f*(u+u*u*.096/a))*np.sin(math.pi*u/a)**2
        amplitude=rng.uniform(.08,.55)
        pan=rng.uniform(-1,1)
        y[round(start*SR):round(start*SR)+len(u)]+=amplitude*s[:,None]*np.array([1-pan,1+pan])[None,:]
    for start,pitch,k in [(1.1,2260,0),(6.74,3200,1),(7.8,2940,1),(13.8,2540,0),(19.2,2360,0),(23.6,2910,1),(32.2,2170,0)]:
        for j,(q,span,d,g) in enumerate([(0,1,.18,1.31),(.24,1.26,.14,.84),(.41,1.1,.21,1.25),(.76,.85,.1,.77)]):
            u=np.arange(round(SR*d))/SR
            sweep=pitch*span*(1+(g-1)*(u/d)**2+.023*np.sin(108*u)+.07*np.sin(u*math.pi/d))
            s=np.sin(math.tau*np.cumsum(sweep)/SR)*np.sin(math.pi*u/d)**1.9
            pos=int((start+q)*SR)
            y[pos:pos+len(s),k]+=s*(.77-j*.07)
            y[pos+301:pos+len(s)+301,1-k]+=s*.34
    n=round(.042*SR)
    # Taper independently generated high frequency noise across the loop seam.
    for channel in [0,1]:
        v=y[:,channel]
        v[:n]=v[:n]*np.sin(np.linspace(0,math.pi/2,n))+v[-n:]*np.cos(np.linspace(0,math.pi/2,n))
    export('brook',y[:-n],.105,'112k',room=.19)
def transients():
    # Normalise one-shots separately from the music. The Web Audio mixer
    # changes pitch, pan and loudness to match the on-screen event.
    for label,inst,key,d in [
       ('wood','wood',0,.18),('sand','hat',0,.195),('low','kick',0,.53),('snap','rim',0,.17),
       ('bongo','conga',0,.36),('metal','anvil',0,.72),('tinkle','bell',86,.8),('harp','harp',74,.85),
       ('plunk','vp',69,.43),('magic','shimmer',0,1.17),('bump','log',0,.27),('clap','snare',0,.26),
       ('chime','mari',74,.31),('thump','drum',0,.82),('pluck','cp',47,.39)]:
        x=sound(inst,key,round(d*100))
        x=x[:round((d+.075)*SR)].copy()
        n=min(len(x),round(.093*SR));x[-n:]*=np.linspace(1,0,n)**1.75
        x*=.93/np.max(abs(x))
        subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','96k','-map_metadata','-1',str(out/(label+'.mp3'))],input=x.astype('<f').tobytes(),check=True)
def pack():
    names='wood sand low snap bongo metal tinkle harp plunk magic bump clap chime thump pluck camp battle boss clear brook'.split()
    import hashlib
    data={n:base64.b64encode((out/(n+'.mp3')).read_bytes()).decode() for n in names}
    (HERE/'music.js').write_text('// Flowerbrook · original arrangements of CC0 samples · see score/README.md\nwindow.soundBank='+json.dumps(data,separators=(',',':'))+'\n')
    print('Packed',len(data),'tracks and hits.')
if __name__=='__main__':
    if len(sys.argv)==3 or 'brook' in sys.argv[3:]:grove()
    if len(sys.argv)==3 or 'fx' in sys.argv[3:]:transients()
    if len(sys.argv)==3 or 'pack' in sys.argv[3:]:pack()
