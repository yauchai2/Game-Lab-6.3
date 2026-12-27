"""Sir Soleil • raised sword, rolled hem, domed slotted helm and two plumes."""
from sculpt import *

from flex import skin as joint_skin

def helmet(s):
    s.joint(0,D(522,616,8),rot(-.077,-.098,.179),label='Helm')
    levels=[(-207,0,0),(-206,119,106),(-202,172,161),(-195,198,190),(-181,211,205),
        (-156,215,209),(-46,218,215),(34,218,215),(79,212,208),(121,187,182),
        (157,139,137),(185,79,76),(195,32,32),(198,.1,.1)]
    fn=PchipInterpolator(np.array(levels)[:,0],np.array(levels)[:,1:],axis=0)
    # Front aperture is cut into the helmet shell. The depth is continuous
    # across the radius on the side walls, with inlaid charcoal at the floor.
    def seq(a,b,n):return np.linspace(a,b,s.n(n),endpoint=False)
    front=seq(-1.064,1.064,159)
    edge=seq(1.064,TAU-1.064,43)
    a=np.r_[front,edge][None,:]
    z=np.r_[np.linspace(-207,-169,18,endpoint=False),seq(-169,-143,9),seq(-143,-50,9),seq(-50,24,35),np.linspace(24,198,s.n(18))][:,None]
    w,d=fn(z[:,0]).T[:,:,None]
    def box(x,y,wide,high,radius):
        u=np.abs(x)-wide+radius;v=np.abs(y)-high+radius
        return np.minimum(np.maximum(u,v),0.)+np.hypot(np.maximum(u,0),np.maximum(v,0))-radius
    u=np.minimum(abs(a),TAU-abs(a))*218
    cut=np.minimum(box(u,z+13,201.6,21.8,8.6),box(u,z+96,32.3,86.6,7.9))
    inset=ease((5-cut)/9)
    xx=(d-13.1*inset)*cos(a)
    yy=(w-13.1*inset)*sin(a)
    zz=z-.00005*yy**2*ease((93-z)/46)
    col=blend(hexcol(ARMOR),hexcol('352822'),ease((.58-cut)/1.6)[...,None])
    s.sheet(col,mapped(xx,yy,zz))
    # Circular collar that rests flush with the crown.
    s.cyl('fce1c1',(0,0,171),(0,0,235),66,68,b=14,n=36)
    # Two stacked felt plumes curl back at different heights.
    s.world(28,'Upper plume')
    s.lock('e92426',[
        (510,421,-14,2,2),(519,372,-35,53,48),(537,299,-76,78,64),
        (575,242,-138,94,84),(642,213,-206,94,90),(711,210,-258,86,77),
        (772,230,-307,62,53),(811,266,-344,28,30),(822,285,-359,1,1)
    ],n=22,step=4)
    s.world(28,'Lower plume')
    s.lock('d51b1c',[
        (525,419,25,1,1),(580,369,-8,49,53),(646,324,-59,85,74),
        (713,327,-112,87,81),(773,373,-163,91,72),(838,401,-231,68,57),
        (885,381,-294,45,46),(912,342,-342,17,21),(914,327,-356,1,2)
    ],n=22,step=4)

def cape(s):
    s.world(29,'Windswept cape')
    rails=np.asarray([
        [[353,848,-71],[404,791,-103],[473,766,-152],[577,792,-132],[627,799,-98],[670,849,-91]],
        [[307,887,-107],[375,865,-153],[457,875,-202],[590,861,-172],[651,868,-114],[669,894,-108]],
        [[246,953,-126],[313,965,-212],[441,962,-204],[576,941,-186],[670,965,-176],[686,974,-132]],
        [[120,1027,-139],[196,1019,-211],[388,1043,-290],[564,1028,-244],[691,1032,-260],[699,1035,-187]],
        [[61,1095,-97],[138,1096,-192],[319,1163,-329],[535,1169,-261],[705,1117,-292],[741,1110,-229]],
        [[67,1149,-89],[127,1127,-242],[284,1231,-355],[480,1249,-314],[703,1181,-326],[747,1175,-263]],
        [[88,1187,-75],[140,1158,-262],[264,1275,-330],[475,1282,-350],[685,1263,-296],[752,1230,-263]]
    ],float)
    # Front and back meet along a rolled selvedge.
    s.fabric('ea1d21',rails,half=11)
    s.joint(1,label='Ruby muffler')
    s.world(1)
    s.ell('ce1521',D(505,822,0),(165,172,69),rot(-.23),n=32)
    s.ell('e91924',D(523,845,51),(135,154,53),rot(-.298),n=32)
    s.ell('e72429',D(534,817,68),(137,134,46),rot(-.19),n=32)

def body(s):
    s.joint(1,D(518,1413-.837*s.px,0),rot(-.048,-.018,.13),label='Tunic')
    # Hem undulates very slightly across the body.
    def flare(v,a):
        v[:,:,2]+=(-6.1*cos(a)-8.5*sin(2*a)+8.7*sin(a))*ease((88-v[:,:,2])/184)
        return v
    s.bone=34
    s.profile(BLUE,[[-100,.03,.03],[-100,168,141],[-112,209,171],[-110,218,178],
        [-102,222,181],[-84,218,178],[6,188,154],[147,144,121],[233,127,99],
        [285,146,113],[312,120,96],[323,.01,.01]],n=40,step=2,warp=flare)
    s.bone=1
    s.roundstar('ffcc30',(137,-4,92),108,rot(.049,-.215,-.13),pad=.531,bend=.256,loft=.115)
    cape(s)
    for left in (True,False):
        b=7 if left else 15
        sh=D(679,949,-1) if left else D(370,869,147)
        elbow=D(758,1051,89) if left else D(303,805,207)
        hand=D(713,988,157) if left else D(238,736,279)
        s.joint(b+4,sh,rot(-.1),label='Pauldron')
        s.ell(ARMOR,(0,0,0),(84,77,82),n=22,m=14)
        for j,(p,q) in enumerate(((sh,elbow),(elbow,hand))):
            span=s.chain(b+j,p,q,.36,'Bracer')
        s.joint(b+2,elbow)
        joint_skin(s,b,ARMOR,53,49,51)
        s.joint(b+3,hand,label='Gauntlet')
        s.ell(ARMOR,(0,0,0),(66,59,64),rot(.35),n=24)
        if not left:s.ell(ARMOR,(-15,36,12),(31,33,44),rot(.36))
        f=4 if left else 12
        ankle=D(676,1364,-5) if left else D(381,1364,5)
        hip=D(600,1145,-2) if left else D(440,1146,13)
        knee=blend(hip,ankle,.493)+D(0,0,0)
        for j,(p,q) in enumerate(((hip,knee),(knee,ankle))):
            span=s.chain(f+1+j,p,q,.36,'Sabatons')
        joint_skin(s,f+1,ARMOR,64,61.9,60.8,leg=True,armour=True)
        side=1 if left else -1
        s.joint(f,ankle,rot(-side*.249,0,side*.472),label='Boot')
        s.profile(ARMOR,[
            [-50,.1,.1,24],[-50,45,55,24],[-49,65,80,23],[-46,74,90,24],[-35,77,95,24],[-15,76,94,24],
            [17,73,83,15],[39,68,71,9],[49,66,68,3],[56,63.9,66,0],[58,58.9,58.9,0],[58,4,3,0]
        ],step=2,n=26,k=.841,warp=lambda v,a: v+mapped(0,0,side*.228*v[:,:,1]*ease((24-v[:,:,2])/64)))

def blade(s):
    s.prop='sword'
    hand=s.frames[18][0]
    orient=weapon_axis(-155,-462,26)
    s.joint(3,hand,orient,label='Silver sword')
    s.cyl('f6e5d1',(-44,0,0),(76,0,0),27,34,b=8)
    s.cyl(ARMOR,(41,0,0),(85,0,0),55,55,b=16,n=30)
    s.cyl('f6b749',(69,0,0),(87,0,0),50,44,b=5,n=22)
    # Longitudinal bevels keep a distinct ridge down the blade.
    c=[]
    for length,w,v in [(71,39,20),(74,42,22),(198,53,29),(345,66,39),(365,67,37),(372,66,36),(387,61,33),(453,30,21),(482,12,9),(492,.6,.38)]:
        corners=np.array([[.99,.07],[.88,.18],[.039,.993],[0,1],[-.039,.993],[-.88,.18],[-.99,.07],[-1,0],[-.96,-.09],[-.8,-.23],[0,-1],[.8,-.23],[.96,-.09],[1,0]])
        c.append(mapped(length,corners[:,0]*w,corners[:,1]*v))
    s.sheet('e2d7d3',np.array(c))
    face=blend(hexcol('ebeefb'),hexcol('a5acc3'),ease(corners[:,0]/.07)[:,None])
    face=blend(face,hexcol('fff5dc'),ease((abs(corners[:,0])-.79)/.18)[:,None])
    ramp=np.tile(face,(len(c),1))
    s.shade(ramp)
    # Shield on the opposite hand with individually fitted boards.
    s.prop='shield'
    s.joint(2,D(784,990,236),rot(-.068,-.043,.653),label='Round shield')
    s.cyl('934921',(-53,0,0),(4,0,0),181,193,b=16,n=42)
    s.cyl('b76734',(-29,0,0),(27,0,0),198,198,b=14,n=58)
    s.cyl('8c3e20',(26,0,0),(30,0,0),176,174,b=2,n=46)
    s.ring('bf6837',(29,0,0),183,13,rot(0,P*.5,0),s.n(62),s.n(10))
    for i in range(5):
        def edge_x(u):return math.sqrt(max(1,173.4**2-u*u))
        u=np.linspace(-P*.5+.001,P*.5-.001,s.n(13))
        left=(i-2.5)*69.4+1.57
        right=left+66.26
        band=[]
        for shift,depth in [(left-1.45,22),(left-1,31.7),(left+1,34),(left+5,35),((left+right)/2,36),(right-5,35),(right-1,34),(right+1,32),(right+1.33,22)]:
            # Slight roll on every plank.
            r=edge_x(shift)
            line=mapped(depth,shift,r*sin(u))
            band.append(np.concatenate([line,line[::-1]*[.6,1,1]]))
        s.sheet(['b35c32','b95d31','b4592c','b85c30','b05a2d'][i],np.array(band))
    s.name_part('Shield studs')
    for a in np.arange(6)*P/3.+P/6.:
        s.ell('ffce60',(40,183*cos(a),183*sin(a)),(7.4,9.4,9.4),n=10,m=6)
    s.roundstar('ffca26',(51,0,8),127,rot(.041,0,-.153),bend=.018,loft=.124,pad=.532)
    s.prop=0

def make(quality=1):
    s=Sculpture('knight',342,1413,518,quality)
    body(s);blade(s);helmet(s)
    return s

