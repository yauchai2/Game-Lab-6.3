"""Star knight • the two felt curls share a diagonal spine."""
from turntable import *
from apparel import seam

def head(s):
    s.joint(0,label='Visored helm')
    geometry=[[-111.5,.1,.1],[-111,68,68],[-109,97,92],[-107,114,110],
        [-104,124,118],[-99,127,123],[-88,128,124],[-60,129,126],[0,128,126],
        [30,126,124],[52,119,118],[76,103,102],[93,78,75],[104,50,49],[110,15,15],[110.8,.5,.5]]
    controls=np.asarray(geometry)
    fn=PchipInterpolator(controls[:,0],controls[:,1:],axis=0)
    def seq(a,b,n):return np.linspace(a,b,s.n(n),endpoint=False)
    a=np.r_[seq(-1.188,1.188,163),seq(1.188,TAU-1.188,54)][None,:]
    z=np.r_[seq(-111.5,-99,9),seq(-99,-84,16),seq(-84,-23,8),seq(-23,24,39),np.linspace(24,110.8,s.n(22))][:,None]
    w,d=fn(z[:,0]).T[:,:,None]
    def box(x,y,w,h,r):
        i=abs(x)-w+r;j=abs(y)-h+r
        return np.minimum(np.maximum(i,j),0)+np.hypot(i.clip(min=0),j.clip(min=0))-r
    u=np.minimum(abs(a),TAU-abs(a))*128
    l=box(u,z-.3,120.1,13.4,4.35)
    t=box(u,z+52,17.48,40.4,4.5)
    gap=np.minimum(l,t)
    inset=ease((3.59-gap)/6.5)
    # A softly pressed ridge down the midline of the faceplate. The
    # centre of the visor stays legible, even at a grazing angle.
    press=ease((z+108)/19)*ease((68-z)/52)
    ridge=8.6*np.exp(-(u/14.8)**2)
    xx=(d-1.62*inset)*cos(a)+press*(ridge-7.15*np.exp(-(u/55.)**2))
    yy=(w-1.62*inset)*sin(a)*(1-.069*press*(cos(a)>0)*sin(2*a)**2)
    zz=z-yy**2*.000335*ease((93-z)/47)*ease((z+108)/25)
    col=blend(hexcol('ffe6c6'),hexcol('2b211a'),ease((.65-gap)/1.17)[...,None])
    s.sheet(col,mapped(xx,yy,zz))
    s.cyl('fcdfbc',(0,0,88),(0,0,137),43,44,b=7,n=39)

    s.world(28,'Twin plumes')
    # One real swept cross-section leaves the same arc in front and side,
    # giving the raised plume a reading from any of the map directions.
    def curl(col,rails):
        x,v,u,y,w=curve(rails,s.steps(4)).T[:,:,None]
        a=s.angles(32)[None,:]
        z=sin(a)*.5+.5
        mid=blend(x,u,z)
        diff=cos(a)*w
        s.sheet(col,mapped((305-mid)*1.032+diff,mid+diff,-blend(v,y,z)))
    curl('ec2426',[(290,225,309,225,4),(275,208,328,214,30),(268,162,355,195,39),(277,113,376,167,40),
        (310,69,404,133,38),(355,43,438,129,34),(410,41,463,143,32),
        (462,62,481,156,24),(492,97,493,153,14),(500,123,498,141,6),(499,135,499,135.3,.2)])
    curl('e31c1d',[(305,228,323,233,5),(322,189,348,226,26),(358,145,387,231,31),
        (395,126,421,250,39),(434,128,465,258,42),(470,154,507,248,36),
        (499,172,536,222,25),(519,173,549,193,15),(532,165,551,173,8.5),(540,161,546,163,4.1),(544,161,544.2,161.3,.08)])

def dress(s):
    s.joint(1,label='Star tabard')
    s.bone=34
    def flap(v,a):
        v[:,:,2]+=8*sin(a)**2*ease((-v[:,:,2]-5)/37)
        return v
    s.levels('4189d2',[(453,1,1),(472,64,68),(488,93,83),(511,96,88),(531,94,92),(580,102,97),(639,119,107),(708,137,123),(722,138,124),(727,136,119),(728,98,83),(727,.1,.1)],n=49,k=.952,warp=flap)
    s.world(1,'Star emblem')
    s.roundstar('ffca28',D(305,604,105),70,rot(0,-.159,0),pad=.52,loft=.14,bend=.281)
    # A bell-shaped cape. The curved hem extends well clear of the ankles.
    s.world(29,'Velvet cape')
    s.fabric('ec2227',[
        [(241,476,-28),(260,465,-59),(305,459,-83),(350,465,-59),(369,476,-28)],
        [(212,512,-34),(251,501,-80),(305,498,-94),(359,501,-80),(398,512,-34)],
        [(179,581,-43),(226,579,-91),(305,582,-118),(384,579,-91),(431,581,-43)],
        [(146,670,-51),(214,681,-138),(305,678,-152),(396,681,-138),(464,670,-51)],
        [(128,719,-52),(201,732,-143),(305,733,-173),(409,732,-143),(482,719,-52)],
        [(124,742,-61),(196,771,-105),(305,780,-167),(414,771,-105),(486,742,-61)]],half=9,steps=4,n=8)
    s.world(1,'Ruby collar')
    s.ell('d81420',D(305,479,0),(97,94,25),n=34)
    s.ell('e81c22',D(305,490,-5),(95,97,27),n=31)
    a=s.angles(63)[:,None]
    phi=s.angles(21)[None,:]
    def cowl(clr,rx,ry,y,fall,amp):
        z=y+fall*(cos(a)**2-.5)+2.2*sin(2*a)
        w=(19+amp*cos(a))*cos(phi)
        s.sheet(clr,mapped((rx+w+6*(1-cos(a)))*cos(a),(ry+w)*sin(a)+305,-z+18*sin(phi)),closed=True)
    cowl('d8191d',80,80,481,19,1)
    cowl('e71f21',82,82,495,24,.1)
    for side in (1,-1):
        b=7 if side>0 else 15
        s.joint(b+4,label='Pauldron')
        s.ell(ARMOR,(0,0,0),(47,37,46),n=26)
        joint_skin(s,b,ARMOR,32,31,31)
        s.joint(b+3,label='Gauntlet')
        s.ell(ARMOR,(0,0,0),(39,37,39),n=22)
        joint_skin(s,b-2,ARMOR,39,40,39,leg=True,armour=True)
        s.joint(b-3,label='Boot')
        s.profile(ARMOR,[[-31,.5,.5,16],[-30,41,49,16],[-28,51,62,16],[-23,54,69,16],[-12,54,70,17],[3,52,67,17],[15,48,59,14],[23,44,51,9],[28,41,43,1],[30,37,40,0],[30,1,1,0]],k=.861,n=29)

def pose(out,src):
    out.frames[0]=[D(522,630,8),rot(-.072,-.037,.12),1]
    out.frames[1]=[D(515,1135),rot(-.049,-.021,.129),1]
    for b in (4,12):
        out.frames[b][1]=rot(0,0,(1 if b==4 else -1)*.32)
