"""An original rondo for the Windford town hub. Same CC0 ensemble as arrange.py.
Pass the VSCO 2 CE sample folder and a scratch folder as arguments.
"""
import base64
from arrange import parse, export, Orchestra, here, out
# The 3/4 bell call returns on different instruments. The quiet part is
# scored more lightly to leave room for the fountain and the birds.
A="""D A4:2 F#4 A4 D5:2
G B4:2 G4:2 A4 B4
Em E5:2 D5 B4 G4 F#4
A E4:4 - A4
D F#4 D4 A4:2 D5 E5
Bm F#5:2 E5 D5 B4:2
G G4:2 A4 B4 D5:2
A C#5:3 B4 A4:2"""
B="""Bm D5:3 B4 D5 F#5
F#m E5 C#5 A4:3 F#4
G B4 D5 G5:2 F#5 E5
D F#5:3 E5 D5 A4
G B4 G4 D5:2 E5:2
Em B4:2 G4:2 - E4
A A4:2 C#5 B4 A4:2
A E5:3 C#5 A4 G4"""
C="""G B4 D5:2 B4 A4 G4
D F#4:2 A4 D5 E5:2
Em G4 B4 E5:2 D5 B4
F# C#5:3 A#4 F#4:2
Bm B4:2 F#4 D4:2 F#4
Em G4:2 B4 G4:2 E4
G D4:2 D5:2 B4 G4
A A4:4 -:2"""
def town():
    score=Orchestra(40,167,unit=6,seed=25340)
    for i,line in enumerate([A,B,A,C,A]):
        for j,((root,third,fifth),bar) in enumerate(parse(line,6)):
            t=(i*8+j)*6
            lead=['clar','fl','vp','horn','vn'][i]
            if i==0 and j>=4:lead='fl'
            if i==3 and j>=4:lead='mari'
            score.tune(lead,t,bar,.676 if i!=2 else .75,-12 if lead=='horn' else 0)
            if i==4 or i==2 and j>=4:score.tune('fl' if i==4 else 'clar',t+.038,bar,.218)
            if i in [1,4]:
                score.put('cello',root+12,t,5.783,.306)
                score.put('vn',third+24,t+2,3.971,.209,-.68)
            score.put('cp',root,t,2.18,.69)
            if i!=3:
                score.put('cp',fifth,t+4,1.42,.376)
                score.rhythm('wood',t,(2,.099),(4,.092))
                if i in (1,4):
                    score.rhythm('tenor',t,(0,.136),(5,.068))
                    score.rhythm('shaker',t,(1,.101),(3,.088),(5,.121))
            for k in [2,4]:
                inst='harp' if i in (2,3) else 'vp'
                score.put(inst,third+24,t+k,1.789,.293,-.41)
                score.put(inst,fifth+24,t+k+.032,1.713,.304,.35)
            if i!=3 and (j%4==0 or i==2):
                score.put('bell',root+36,t,2.516,.129)
                score.put('bell',fifth+36,t+2.05,2.707,.114)
            if j in (3,7):
                for k,v in enumerate((root+12,third+24,fifth+24,root+36)):
                    score.put('harp',v,t+3+.667*k,2.122,.282,-.435+.192*k)
            elif i!=3 and j%2:
                score.put('mari',fifth+24,t+3.03,1.726,.232)
                score.put('mari',third+24,t+5.01,1.3,.19)
    export('town',score.y,.127,'144k',True,.198)
    track=base64.b64encode((out/'town.mp3').read_bytes()).decode()
    (here/'town-music.js').write_text('// Five bells by the fountain · see bells.py and sample credits\nwindow.realmMusic.town="'+track+'";\n')
if __name__=='__main__':town()
