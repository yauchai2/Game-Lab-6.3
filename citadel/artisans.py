"""Original character parts, round bevels, bent surfaces and assembly mounts.
Runs with Python + numpy. With scipy, bake local vertex contact shade as well.
Assets are chunks in bone-local coordinates. No source artwork is overwritten.
"""
from pathlib import Path
import base64,sys,json,math
import numpy as np
try:
    from scipy.spatial import cKDTree
except ImportError:
    cKDTree=None

ROOT=Path(__file__).resolve().parent
P=np.pi
def unit(a):
    return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-10)
def rot(x=0,y=0,z=0):
    c,s=np.cos((x,y,z)),np.sin((x,y,z))
    return np.array([[c[2],-s[2],0],[s[2],c[2],0],[0,0,1]])@np.array([[c[1],0,s[1]],[0,1,0],[-s[1],0,c[1]]])@np.array([[1,0,0],[0,c[0],-s[0]],[0,s[0],c[0]]])
def hexcol(s):
    return np.array(list(bytes.fromhex(s.replace('#',''))))/255 if isinstance(s,str) else np.array(s)
def powr(x,k):
    return np.sign(x)*np.abs(x)**k
def spline(keys,steps):
    keys=np.array(keys,dtype=float)
    if steps<2:return keys
    t=np.arange(steps)[:,None]/steps
    v=np.array([keys[0]]+list(keys)+[keys[-1]])
    parts=[]
    for a,b,c,d in zip(v,v[1:],v[2:],v[3:]):
        parts.append(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))))
    return np.vstack(parts+[keys[-1:]])

class Maker:
    def __init__(self,name):
        self.name=name
        self.data=[]
        self.bone=0
        self.mat=np.eye(3)
        self.origin=np.zeros(3)
    def pin(self,bone,center=(0,0,0),r=None):
        self.bone=bone
        self.mat=np.eye(3) if r is None else r
        self.origin=np.asarray(center)
    def sheet(self,col,surface,closed=False):
        """Surface indices are [length, azimuth, xyz]. Smooth circular seams."""
        a=surface@self.mat.T+self.origin
        rows,n,_=a.shape
        u=np.roll(a,-1,axis=1)-np.roll(a,1,axis=1)
        v=np.roll(a,-1,axis=0)-np.roll(a,1,axis=0) if closed else np.gradient(a,axis=0)
        norm=unit(np.cross(u,v))
        px=a.reshape(-1,3)
        if (norm*(a-a.mean((0,1)))).sum()<0:norm=-norm
        idx=np.arange(rows*n).reshape(rows,n)
        corners=np.stack([idx,np.roll(idx,-1,axis=1),np.roll(np.roll(idx,-1,axis=0),-1,axis=1),np.roll(idx,-1,axis=0)],axis=2)
        if not closed:corners=corners[:-1]
        tri=corners.reshape(-1,4)[:,[0,1,2,0,2,3]].reshape(-1,3)
        f=px[tri[len(tri)//2]]
        if np.dot(np.cross(f[1]-f[0],f[2]-f[0]),norm.reshape(-1,3)[tri[len(tri)//2,0]])<0:tri=tri[:,::-1]
        self.data.append((self.bone,px,norm.reshape(-1,3),np.tile(hexcol(col),(len(px),1)),tri))
    def ball(self,col,xyz,r,rotor=None,smooth=1,n=16,m=10):
        if np.isscalar(r):r=(r,r,r)
        a=(np.arange(n)*2*P/n)[None,:]
        t=(np.linspace(-1.57077,1.57077,m+1))[:,None]
        b=np.stack([np.cos(t)*np.cos(a),np.cos(t)*np.sin(a),np.sin(t)+0*a],axis=-1)
        if smooth!=1:b=powr(b,smooth)
        b=b*r
        if rotor is not None:b=b@rotor.T
        self.sheet(col,b+xyz)
    def section(self,col,keys,step=2,n=24,k=1,r=None,o=(0,0,0),wobble=None):
        # Keys are (x,y,z,radius x,radius y). z can reverse for collars and bands.
        x,y,z,a,b=spline(keys,step).T[:,:,None]
        ang=(np.arange(n)*2*P/n)[None,:]
        tube=np.stack([x+np.maximum(a,.00005)*powr(np.cos(ang),k),y+np.maximum(b,.00005)*powr(np.sin(ang),k),z+0*ang],axis=2)
        if wobble is not None:wobble(tube,ang)
        if r is not None:tube=tube@r.T
        self.sheet(col,tube+o)
    def tube(self,col,keys,step=3,n=12,flat=1,axis=(0,1,0),closed=False):
        j=spline(keys,step)
        centers=j[:,:3];r=np.maximum(.00006,j[:,3:4])[:,None,:]
        U=unit(np.gradient(centers,axis=0)) if not closed else unit(np.roll(centers,-1,axis=0)-np.roll(centers,1,axis=0))
        V=np.cross(axis,U)
        bad=np.linalg.norm(V,axis=1)<1e-6
        if bad.any():V[bad]=np.cross((1,0,0),U[bad])
        V=unit(V)
        for i in range(1,len(V)):
            if np.dot(V[i],V[i-1])<0:V[i]*=-1
        W=unit(np.cross(U,V))
        a=(np.arange(n)*2*P/n)[None,:,None]
        self.sheet(col,centers[:,None,:]+r*(V[:,None,:]*np.cos(a)+W[:,None,:]*np.sin(a)*flat),closed)
    def barrel(self,col,a,b,r,v=None,bevel=.02,n=14):
        if v is None:v=r
        a=np.asarray(a);b=np.asarray(b)
        u=b-a
        size=np.linalg.norm(u)
        if size<1e-5:return
        K=unit(u)
        V=unit(np.cross((0,1,0) if abs(K[1])<.98 else (1,0,0),K))
        W=np.cross(K,V)
        z=min(bevel,size*.39,.46*min(r,v))
        keys=[[0,0,h,x,x] for h,x in [(0,.0001),(0,r-z),(.3*z,r-.28*z),(z,r),(size-z,v),(size-.26*z,v-.32*z),(size,v-z),(size,.0001)]]
        self.section(col,keys,1,n,r=np.array([V,W,K]).T,o=a)
    def ring(self,col,xyz,r,width,spin=None,n=26,k=8):
        if np.isscalar(r):r=(r,r)
        a=(np.arange(n)*2*P/n)[None,:];t=(np.arange(k)*2*P/k)[:,None]
        s=np.stack([(r[0]+width*np.cos(t))*np.cos(a),(r[1]+width*np.cos(t))*np.sin(a),width*np.sin(t)+0*a],axis=2)
        if spin is not None:s=s@spin.T
        self.sheet(col,s+xyz,True)
    def star(self,col,xyz,r,spin=None,points=5):
        if spin is None:spin=rot(0,P/2,0)@rot(0,0,P/2)
        j=np.arange(points*2)
        a=P*.5+P*j/points
        xy=np.stack((np.cos(a),np.sin(a)),1)*np.where(j%2==0,1,.525)[:,None]
        p=np.stack([xy*.84+np.roll(xy,1,axis=0)*.16,xy,xy*.84+np.roll(xy,-1,axis=0)*.16],axis=1).reshape(-1,2)
        for k in range(2):p=p*.68+np.roll(p,1,axis=0)*.16+np.roll(p,-1,axis=0)*.16
        d=np.array([np.column_stack((p*v,np.full(len(p),h))) for h,v in [(-.16,.004),(-.13,.86),(-.09,.98),(0,1),(.09,.96),(.148,.895),(.19,.003)]])
        self.sheet(col,d*r@spin.T+xyz)
    def bake(self,shade=True):
        px=[];nm=[];co=[];joints=[];fs=[]
        off=0
        for j,x,n,c,f in self.data:
            px.append(x);nm.append(n);co.append(c);fs.append(f+off);joints.append(np.repeat(j,len(x)));off+=len(x)
        v=np.vstack(px);n=np.vstack(nm);clr=np.vstack(co);joint=np.concatenate(joints)
        if shade and cKDTree:
            for bone in np.unique(joint):
                ids=np.where(joint==bone)[0];xyz=v[ids];ns=n[ids]
                tree=cKDTree(xyz)
                fog=np.zeros(len(ids))
                # Measure solid occupancy in a few shells in front of each vertex.
                for h in (.042,.105,.235):
                    d=tree.query(xyz+h*ns,k=1)[0]
                    fog+=np.clip(1-d/h,0,1)
                clr[ids]*=(1-.109*fog)[:,None]
        return v,n,clr,joint,np.vstack(fs)
    def pack(self,shade=True):
        v,n,c,b,f=self.bake(shade=shade)
        assert len(v)<65536 and abs(v).max()<4
        encode=lambda q:base64.b64encode(q.tobytes()).decode()
        buf=np.empty((len(v),13),dtype='uint8')
        buf[:,0:6]=np.rint(v*8192).astype('<i2').view('uint8').reshape(-1,6)
        buf[:,6:9]=np.rint(n*126).astype('i1').view('uint8')
        buf[:,9:12]=np.rint(c*255).astype('u1')
        buf[:,12]=b
        return dict(v=encode(buf),i=encode(f.astype('<u2')),count=len(v))
ivory='fff1c6'
pure='fff7ed'
black='211932'
night='1e213d'
leather='8f482b'
aged='bd6b2c'
gold='ffb632'
pearl='ffe777'
metal='d4edfc'
slate='465578'
coral='ff5b36'
red='d43342'
teal='15b7ac'
turq='6cfeee'
jade='21986d'
sprout='c2ed4e'
violet='7538ab'
orchid='bc7aff'
inky='422368'
melon='ff738a'
plum='bf3378'
pink='ff91cd'
face=rot(0,P/2,0)@rot(0,0,P/2)
blade=rot(P/2,0,0)
def coat(a,key):
    tunic,trim,collar,waist,shoe,glove={
      'warrior':('b7452a',gold,'ff6931','59323b','432635','713538'),
      'mage':('5b40bc',gold,'33ced4','2b3266','39234b','643189'),
      'ranger':('238559','fff28b','ffc13b','7b4334','794039','8c4b32'),
      'assassin':('303463','6768a6','db3480','261c43','221b39','34325f')
    }[key]
    mage=key=='mage';brute=key=='warrior'
    a.pin(1)
    lo=-.42 if mage else -.18
    radius=.65 if mage else .52
    def helpline(z,r):return (0,0,z,r*.92,r*1.07)
    a.section(tunic,[helpline(lo+.04,.15),helpline(lo,.83*radius),helpline(lo,.97*radius),helpline(lo+.04,radius),helpline(.26,.45 if not brute else .54),helpline(.49,.451 if not brute else .58),helpline(.71,.398),helpline(.862,.247),helpline(.866,.08)],3,30,.89)
    a.section(trim,[helpline(lo+.038,radius*1.01),helpline(lo+.069,radius*1.012),helpline(lo+.103,radius)],2,32,k=.89)
    belt=.55 if brute else .46
    a.section(waist,[helpline(.126,belt-.02),helpline(.17,belt+.012),helpline(.28,belt+.009),helpline(.30,belt-.013)],2,30,.88)
    a.ball(gold,(belt*.92,0,.208),(.062,.129,.104),smooth=.52)
    a.ball(waist,(belt*.94+.035,0,.208),(.051,.076,.060),smooth=.58)
    a.ring(collar,(0,0,.742),(.4,.436),.102,rot(-.06,.054,.11))
    a.ring(collar,(0,0,.82),(.414,.44),.08,rot(-.06,-.16,.11))
    a.star(pearl,(.543 if brute else .461,0,.463),.165 if not brute else .213,face)
    if key=='ranger':
        a.tube(leather,[(.086,.422,.676,.072),(.327,.294,.569,.072),(.465,-.016,.424,.072),(.338,-.354,.261,.074),(.084,-.466,.195,.055)],4,8,flat=.53,axis=(1,0,0))
        a.ball(aged,(.091,-.464,.219),(.201,.114,.199),smooth=.67)
        a.ball(gold,(.112,-.573,.239),.041)
        a.barrel('874531',(-.41,-.3,.04),(-.51,.53,.9),.167,.196)
        for x,y,z in [(-.5,.515,.89),(-.49,.42,.79),(-.416,-.218,.12)]:
            a.barrel(gold,(x,y-.023,z-.023),(x,y+.023,z+.023),.206)
        for j in range(3):
            d=-.587+j*.086;dy=.877+(.061 if j==1 else 0)
            a.barrel(aged,(d,.452,.86),(d-.171,dy,1.008),.022)
            a.ball(['bfff42','58f7be',ivory][j],(d-.171,dy,1.008),(.049,.068,.113),rot(-1.154,-.27),.56)
    elif mage:
        for j in range(6):
            u=2*P*j/6
            a.star(ivory,(.554*np.cos(u),.625*np.sin(u),-.179),.11,rot(0,-.32,u)@face,4)
        a.ball('179bb7',(.389,0,.739),(.072,.166,.132))
        a.ring(gold,(.444,0,.739),(.105,.115),.025,face)
    elif key=='assassin':
        for side in [-1,1]:
            a.tube('6f679a',[(.16,.4*side,.65,.035),(.432,.125*side,.448,.038),(.43,-.185*side,.242,.041)],4)
    for side in [-1,1]:
        L=0 if side==1 else 8
        a.pin(4+L)
        a.ball(shoe,(0,0,.127),(.177,.185,.137),smooth=.63)
        a.ring(trim,(.009,0,.17),(.179,.169),.038)
        a.ball(shoe,(.071,0,.021),(.321,.211,.18),smooth=.68)
        a.ball('452839',(.074,0,-.073),(.312,.217,.066),smooth=.53)
        if brute:a.ball(slate,(.195,0,.012),(.181,.199,.122),smooth=.64)
        a.ball(trim,(.12,side*.159,.08),.041)
        for b in [5,6]:
            a.pin(b+L)
            a.barrel(waist,(0,0,-.026),(0,0,.394),.164,.154)
            a.ball(waist,(0,0,0),.15)
        a.pin(11+L)
        cap=slate if brute else ivory if key=='mage' else '5bc34e' if key=='ranger' else '565a9c'
        t=.284 if brute else .208
        a.ball(cap,(0,side*.04,0),(t,t*.93,t*1.02),smooth=.83)
        if brute:
            a.ring(gold,(0,side*.046,0),(.282,.266),.034)
            for j in [-1,0,1]:
                a.ball(pearl,(.238*np.cos(j*.7),side*(.072+.226*np.sin(j*.7)),.11),.042)
        a.pin(7+L);a.barrel(tunic,(0,0,-.058),(0,0,.442),.15,.139)
        a.pin(8+L);a.barrel(waist,(0,0,0),(0,0,.36),.141,.158)
        a.barrel(trim,(0,0,.215),(0,0,.276),.166,.17)
        a.pin(9+L);a.ball(waist,(0,0,0),.139)
        a.pin(10+L);a.ball(glove,(0,0,0),(.203,.203,.206),smooth=.85)
    a.pin(0)

def shadow_eyes(a,col,curve=.65,slant=0):
    for d in [-1,1]:
        a.ball(col,(curve,.236*d,-.093),(.039,.077,.171),rot(-slant*d,0,.27*d),smooth=.88,n=18)
        a.ball(pure,(curve+.037,.234*d,-.022),(.012,.027,.044),rot(-slant*d,0,.25*d),n=10,m=7)

def warrior(a):
    # A big grin, swept red knots and two ivory ram horns.
    a.ball('98290f',(-.182,0,.024),(.725,.915,.807),smooth=.76,n=38,m=22)
    portrait(a,'warrior')
    for d in (-1,1):
        a.tube('e84b17',[(.294,d*.697,.282,.22),(.374,d*.783,-.038,.18),(.233,d*.917,-.283,.124),(.041,d*1.012,-.339,.004)],4,14,axis=(0,1,0))
        a.tube('bd3115',[(.072,d*.73,-.23,.236),(.062,d*.86,-.458,.148),(-.117,d*.991,-.542,.009)],4)
        a.pin(0,(0,d*.821,.097))
        a.barrel('51263a',(0,0,0),(0,.094*d,0),.34,.32)
        a.barrel(gold,(0,.058*d,0),(0,.177*d,0),.302,.284)
        a.ball('ffe6b9',(0,.153*d,.018),(.238,.246,.233))
        a.tube(ivory,[(0,d*.14,.014,.242),(.007,d*.306,.074,.204),(.02,d*.422,.231,.151),(.037,d*.464,.443,.092),(.065,d*.414,.667,.007)],5,16,axis=(1,0,0))
        a.barrel(aged,(0,.232*d,.041),(.006,.286*d,.074),.233,.221)
        a.ball(pearl,(.287,d*.126,.049),.05)
        a.pin(0)
    a.ball('eb6022',(-.023,0,.407),(.78,.878,.493),smooth=.76,n=36,m=19)
    a.ring(aged,(0,0,.258),(.754,.869),.094,n=36)
    a.tube(slate,[(.784,0,.235,.123),(.707,0,.564,.108),(.334,0,.84,.114),(-.21,0,.908,.11),(-.769,0,.536,.113),(-.893,0,.111,.102)],5,12,1.19)
    a.ball(gold,(.801,0,.313),(.069,.201,.237),smooth=.77)
    a.star(ivory,(.866,0,.332),.163,face)
    # A fan of red mane feathers leans towards the back.
    for j in range(5):
        x=.391-j*.251
        a.tube('e33630' if j%2 else 'ff5d30',[(x,0,.751,.117),(x-.138,0,1.108-.028*j,.181),(x-.376,0,1.377-j*.074,.09),(x-.528,0,1.429-.093*j,.004)],4,12,.96)
def mage(a):
    a.ball('a83972',(-.148,0,-.175),(.665,.883,.68),smooth=.75,n=37,m=22)
    portrait(a,'mage')
    for s in [-1,1]:
        a.ball('ffad7d',(.153,s*.758,-.209),(.178,.203,.198))
        a.ball('ea7953',(.292,s*.813,-.189),(.048,.098,.101))
        a.star(pearl,(.304,.866*s,-.357),.105,rot(0,0,s*.62)@face,4)
        a.ball('ff6b9e',(-.103,s*.755,-.441),(.364,.346,.443),rot(s*.24,.44),.89)
        a.tube('ed4888',[(.061,s*.741,-.401,.287),(-.061,s*.895,-.588,.242),(-.291,s*.986,-.627,.153),(-.517,s*.974,-.422,.008)],5,16,axis=(0,0,1))
        a.tube('fd5d94',[(.415,s*.55,.308,.165),(.49,s*.641,.106,.133),(.455,s*.646,-.131,.102),(.371,s*.714,-.373,.006)],6,14)
    a.tube('ff769e',[(.782,-.024,.433,.088),(.773,.177,.309,.13),(.665,.411,.262,.117),(.596,.581,.082,.01)],5,16,axis=(1,0,0))
    a.tube('ff6594',[(.697,-.177,.43,.146),(.72,-.178,.245,.106),(.733,-.057,.122,.006)],5,16,axis=(1,0,0))
    def wave(v,u):v[:,:,2]+=.086*np.sin(2*u+.55)+.037*np.sin(3*u-1.2)+.063*v[:,:,0]
    a.section('5f33aa',[(0,0,.32,.34,.34),(0,0,.32,.8,.84),(-.036,0,.198,1.15,1.26),(-.044,0,.257,1.233,1.305),(-.029,0,.33,1.185,1.269),(-.04,0,.49,.832,.893),(-.06,0,.527,.45,.48)],3,48,wobble=wave)
    a.section('f8af3c',[(-.027,0,.213,1.224,1.291),(-.04,0,.235,1.248,1.315),(-.045,0,.281,1.241,1.307),(-.05,0,.294,1.235,1.304)],2,48,wobble=wave)
    a.tube('7d44c8',[(-.034,0,.395,.815),(-.04,0,.68,.724),(-.201,.046,1.089,.488),(-.484,.083,1.391,.317),(-.84,.15,1.507,.215),(-1.094,.181,1.339,.128),(-1.177,.205,1.102,.023)],5,36,1.03)
    a.tube('422373',[(-.032,0,.471,.825),(-.029,.001,.561,.799),(-.042,.006,.689,.743),(-.062,.008,.759,.709)],2,34,1.047)
    a.star(pearl,(.788,0,.655),.289,rot(0,-.31,-.04)@face)
    a.star('fcfaf4',(.841,0,.69),.165,rot(0,-.31,-.04)@face)
    for j in range(9):
        u=j*2*P/9
        a.star(pearl,(-.17+.527*np.cos(u),.542*np.sin(u),1.003),.088 if j%2 else .123,rot(0,0,u)@rot(0,-.45)@face,4)
    a.ring(gold,(-1.177,.217,1.024),.087,.026,blade)
    a.ball(pearl,(-1.184,.217,.869),.139)
    a.star(orchid,(-1.122,.109,.871),.071,rot(0,0,-.78)@face,4)

def ranger(a):
    # Leaf-shaped hood and gold scarf. Leave a large peach face visible below the hem.
    a.ball('0e6448',(-.159,0,.006),(.76,.908,.794),smooth=.8,n=36,m=20)
    portrait(a,'ranger')
    for sign in [-1,1]:
        a.tube('fca574',[(.066,.701*sign,-.146,.15),(0,.846*sign,-.05,.151),(-.11,1.094*sign,.09,.009)],4,14,axis=(1,0,0))
        a.ball('d4624d',(.125,sign*.876,-.038),(.044,.106,.065),rot(sign*.55,.16))
        a.ball('95452a',(.084,sign*.628,-.303),(.277,.212,.256),rot(.27*sign,.22))
        for j in range(2):
            y=sign*(.587+.095*j)
            a.tube('f89229' if j==0 else 'ca5f21',[(.328,y,.238,.176),(.442,y,-.034,.122),(.41,y,-.306,.107),(.267,y,-.519,.017)],4,12,.92)
    # Soft swoop, tomato-red inset band and two leaf feathers.
    a.tube('ea7629',[(.395,-.565,.276,.173),(.646,-.332,.246,.124),(.757,-.162,.204,.105),(.787,.164,.147,.008)],5,16,axis=(1,0,0))
    a.tube('e8892b',[(.523,.152,.264,.122),(.621,.366,.227,.113),(.565,.564,.116,.011)],5,16)
    a.tube('239c55',[(.002,0,.167,.815),(-.024,0,.428,.812),(-.279,.005,.797,.693),(-.622,.002,.943,.501),(-1.028,0,.866,.274),(-1.308,0,.553,.018)],6,36,1.13)
    def peak(v,u):v[:,:,2]+=.064*np.cos(u)-.078*np.cos(2*u)-.042*np.sin(u)
    a.section('0f8654',[(.035,0,.278,.812,.916),(.035,0,.326,.883,.943),(.035,0,.424,.86,.918),(.034,0,.536,.752,.814)],3,38,wobble=peak)
    a.section('bfea4e',[(.035,0,.287,.857,.935),(.035,0,.31,.899,.961),(.033,0,.353,.903,.961),(.03,0,.367,.88,.937)],2,38,wobble=peak)
    a.star(gold,(.924,.002,.351),.145,face)
    a.ball('effe9e',(.969,0,.352),.054)
    a.ball(gold,(.025,-.839,.643),(.202,.086,.198))
    a.ball('ff573a',(.04,-.898,.657),(.127,.069,.129))
    for j in range(2):
        turn=j*.66
        pts=[(.0,-.81,.67,.048),(-.258,-.842,.959-.183*j,.181),(-.491-.194*j,-.785,1.27-.325*j,.211),(-.533-.43*j,-.65,1.611-.45*j,.002)]
        a.tube('c9ee33' if not j else '6bdb75',pts,5,14,.238)
        a.tube('fff588',[(x,y-.043,z,.024 if k<3 else .002) for k,(x,y,z,r) in enumerate(pts)],4,7)
    a.ball('ffbd35',(-1.274,0,.552),.143)
def assassin(a):
    a.ball('343064',(-.056,0,.016),(.824,.883,.775),smooth=.751,n=34,m=22)
    a.ball('131427',(.262,0,-.068),(.537,.76,.565),smooth=.68,n=32,m=22)
    a.ball('484578',(-.132,0,.357),(.761,.842,.53),smooth=.81,n=36,m=18)
    # Bat ears have a wide coloured insert and a curled tuft behind each side.
    for s in [-1,1]:
        a.tube('282449',[(.027,s*.497,.381,.388),(.049,s*.642,.636,.323),(.09,s*.767,.944,.195),(.172,s*.942,1.244,.033)],4,18,.84)
        a.tube('a64284',[(.333,s*.587,.587,.13),(.352,s*.706,.76,.153),(.269,s*.817,1.029,.016)],4,16,.71,axis=(1,0,0))
        a.pin(21)
        a.ball('ffee71',(.789,s*.277,-.012),(.052,.075,.178),rot(-.4*s,.111,.206*s),smooth=.83,n=19)
        a.ball('ffffc5',(.832,s*.291,.039),(.014,.037,.05))
        a.pin(0)
        a.tube('51487a',[(.806,-.018*s,.139,.093),(.765,.294*s,.216,.122),(.628,.574*s,.366,.191),(.283,.788*s,.364,.206),(-.187,.918*s,.416,.013)],5,13)
        a.tube('35325b',[(.543,s*.531,.223,.249),(.528,s*.681,-.068,.168),(.494,s*.757,-.377,.11),(.389,s*.851,-.557,.006)],4)
        a.ball('c72b76',(-.115,s*.791,-.367),(.428,.208,.248))
        a.star(pearl,(.45,s*.752,-.327),.144,rot(0,0,s*.73)@face,4)
    a.ball('c82972',(.299,0,-.43),(.587,.839,.33),smooth=.7,n=30,m=15)
    a.tube('fa4789',[(.151,-.791,-.314,.124),(.691,-.573,-.247,.114),(.855,-.04,-.269,.103),(.748,.485,-.306,.115),(.356,.737,-.438,.143)],4,12,axis=(0,0,1))
    a.tube('b1216d',[(.11,-.783,-.56,.094),(.648,-.607,-.584,.084),(.847,.06,-.574,.088),(.524,.746,-.361,.08),(.099,.806,-.319,.063)],5,12,axis=(0,0,1))
    a.star(gold,(.773,0,.33),.186,rot(0,-.32)@face,4)
    a.ball('f34bb7',(.816,0,.341),.055)
    a.tube('d63788',[(-.566,0,.593,.226),(-.793,0,.83,.184),(-1.096,.09,1.044,.262),(-1.46,.144,.976,.16),(-1.665,.18,.652,.004)],5,18)
    a.ring(gold,(-.817,0,.853),.199,.059,rot(.12,-.683))
    a.tube('54477c',[(-.709,0,.788,.166),(-.995,0,1.18,.232),(-1.363,0,1.235,.18),(-1.623,.13,1.038,.005)],4,14)


def portrait(a,key):
    """Conform the eyes, cheek tints and mouth to a single round cheek plane.
    Groups 21,22,23 are animated in head space for blink, frown, and smile.
    """
    war=key=='warrior';mage=key=='mage'
    skin,blush,eye,brow={
      'warrior':('ff945c','f25c41','391c1c','702012'),
      'mage':('ffb282','ff755b','271631','662361'),
      'ranger':('ffab6f','f36a4c','132b25','6c2f1b')
    }[key]
    base=(.157,0,-.057)
    R=(.642,.816,.676)
    exponent=.776
    a.ball(skin,base,R,smooth=exponent,n=62,m=36)
    def skinX(y,z):
        f=2/exponent
        return base[0]+R[0]*np.maximum(.012,1-np.abs(y/R[1])**f-np.abs((z-base[2])/R[2])**f)**(1/f)
    def spot(col,y,z,w,h,off=.008,top=1,slant=0,bevel=.008,angle=0,n=27):
        t=np.arange(n)[None,:]*2*P/n
        u=np.array([.001,.46,.79,.94,1,1.001])[:,None]
        Y=np.cos(t)*u;Z=np.sin(t)*u
        if top<1:Z=np.minimum(Z,top+Y*slant)
        Y,Z=y+w*Y-angle*h*Z,z+angle*w*Y+h*Z
        X=skinX(Y,Z)+off+bevel*np.array([1,.96,.79,.51,0,-.56])[:,None]
        a.sheet(col,np.stack([X,Y,Z],axis=2))
    def stroke(col,pts,d=.021):
        a.tube(col,[(skinX(y,z)+d,y,z,r) for y,z,r in pts],3,9,axis=(1,0,0))
    for s in [-1,1]:
        a.pin(0)
        spot(blush,.498*s,-.241,.131,.096,.005,bevel=.002)
        if key=='ranger':
            for y,z in [(.431,-.245),(.506,-.218),(.541,-.289)]:
                spot('cc4d2d',s*y,z,.014,.018,.016,n=10)
        a.pin(21)
        y=.336*s
        cut=.53 if mage else .60 if war else .87
        tilt=.26 if mage else .39 if war else .035
        spot('fff5e8',y,-.081,.203,.23,.019,cut,tilt*s)
        spot(eye,y-(.026 if not mage else .009)*s+.018,-.054,.112 if war else .122,.182,.038,cut*.99-.14,tilt*s*.7)
        if mage:
            stroke('2b172d',[(s*.141,-.001,.017),(s*.285,.034,.035),(s*.479,.089,.031),(s*.539,.147,.002)],.052)
        elif war:
            stroke('2b181b',[(s*.144,-.021,.016),(s*.325,.068,.026),(s*.472,.142,.011)],.052)
        else:
            spot('fff6e5',y-.034,-.002,.022,.032,.053,n=12)
        a.pin(22)
        if war:stroke(brow,[(s*.095,.042,.053),(s*.239,.107,.066),(s*.401,.187,.073),(s*.481,.203,.009)],.065)
        elif mage:stroke(brow,[(s*.148,.132,.024),(s*.281,.171,.034),(s*.403,.163,.007)],.029)
        else:stroke(brow,[(s*.125,.128,.031),(s*.278,.191,.047),(s*.431,.192,.018)],.041)
    a.pin(0)
    a.ball('f2603a' if war else 'ef6348',(.799,0,-.172),(.051,.094 if war else .069,.049),smooth=.84)
    a.pin(23)
    if war:
        stroke('8a3522',[(-.258,-.282,.019),(-.126,-.352,.019),(.027,-.368,.018),(.159,-.346,.018),(.246,-.304,.014)])
        spot('fff6ea',0,-.366,.211,.091,.022,top=.15,angle=-.033)
        a.pin(0)
        a.ball('ffe3b6',(.793,0,-.061),(.017,.126,.043),rot(.069),.48)
    else:
        stroke('9f392d',[(-.178,-.323,.013),(-.082,-.344,.016),(.039,-.35,.015),(.12,-.325,.017),(.184 if not mage else .149,-.294,.011)])
        if not mage:
            a.tube('fff1d8',[(.748,.115,-.33,.043),(.739,.123,-.362,.028),(.724,.123,-.407,.004)],3,12,axis=(0,1,0))
    a.pin(0)


# All props are deliberately oversized ornaments in hand space. +X is the
# magical tip, with a matching end socket in tailor.js for particles.
def gifts(a):
    key=a.name
    a.pin(3)
    def handle(length,shaft=leather,collar=gold,at=-.285,r=.071):
        a.barrel(shaft,(at,0,0),(length,0,0),r)
        for t in [at+.018,.224,length-.062]:
            a.barrel(collar,(t-.031,0,0),(t+.03,0,0),r+.026)
        a.ball(collar,(at,0,0),r*1.4)
    def seal(x,y,z,r,col=pearl,base=aged):
        side=-1 if y<0 else 1
        a.barrel(base,(x,y,z),(x,y+.041*side,z),r)
        a.ball(col,(x,y+.05*side,z),(r*.64,r*.34,r*.64),smooth=.76,n=10,m=7)
    def leaf(x,y,z,l,h,col=metal):
        a.tube(col,[(x,y,z,.012),(x+l*.216,y,z,h),(x+l*.588,y,z,h*.765),(x+l,y,z,.004)],4,8,.39)
    if key=='lance':
        handle(1.441,'803831',at=-.617)
        a.barrel('2571b5',(.397,0,0),(.555,0,0),.175,.096)
        a.tube(red,[(1.306,0,.002,.108),(1.15,0,-.124,.089),(.971,.069,-.194,.063),(.771,.066,-.202,.004)],4,12,.733)
        leaf(1.278,0,0,.907,.207)
        leaf(1.354,-.055,0,.551,.114,'76c6ff')
        a.barrel(gold,(1.243,0,0),(1.399,0,0),.109,.172)
        for k in [-1,1]:seal(1.454,k*.083,0,.106,pearl,'2d7bc8')
    elif key=='buckler':
        a.pin(2)
        a.barrel('2372c6',(-.095,0,0),(.104,0,0),.688,.662,n=36)
        a.ring(gold,(.082,0,0),.611,.079,face,n=42)
        a.ring('68caff',(.105,0,0),.474,.03,face)
        a.star('bd5b18',(.156,0,0),.454,face)
        a.star('ffcf2e',(.206,0,0),.451,face)
        a.star('fff072',(.261,0,0),.278,face)
        for j in range(8):
            a.ball(ivory,(.143,.605*np.cos(P*j/4),.605*np.sin(P*j/4)),.052)
        a.pin(3)
        a.ball('456ca9',(-.035,0,0),(.232,.194,.192),smooth=.75)
        a.barrel(gold,(-.151,0,0),(-.084,0,0),.206)
    elif key=='maul':
        handle(1.394,leather,gold,-.488,.087)
        a.ball('3c4261',(1.212,0,0),(.363,.394,.555),smooth=.38,n=24,m=18)
        for s in [-1,1]:
            a.ball('ffb836',(1.212,0,.388*s),(.393,.42,.085),smooth=.33,n=20,m=12)
            a.ball('7987ae',(1.212,0,.526*s),(.38,.407,.132),smooth=.42,n=20,m=14)
            seal(1.212,s*.378,0,.235,ivory,'ee5f27')
        a.barrel(gold,(1.53,0,0),(1.664,0,0),.131,.109)
        a.barrel('f58924',(.739,0,0),(.898,0,0),.121,.178)
    elif key=='axe':
        handle(1.339,'79373c',gold,-.327,.078)
        a.tube('8d9ec6',[(.986,0,.011,.017),(.96,0,.224,.226),(.935,0,.508,.334),(1.001,0,.632,.239),(1.29,0,.621,.007)],4,14,.328)
        a.tube('ebfcff',[(.525,0,.612,.018),(.838,0,.646,.111),(1.181,0,.65,.085),(1.468,0,.439,.006)],4,14,.75)
        a.tube('e3f6ff',[(1.109,0,0,.116),(1.136,0,-.258,.184),(1.277,0,-.531,.005)],5,14,.64)
        a.ball('485479',(1.052,0,0),(.241,.174,.285),smooth=.62)
        for s in [-1,1]:seal(1.055,.158*s,.017,.181,pearl,'c54820')
    elif key=='fist':
        for i in [2,3]:
            a.pin(i)
            a.ball('f45028',(.086,0,.009),(.331,.318,.339),smooth=.731,n=22,m=15)
            a.ball('bb2c23',(.014,(-1 if i==2 else 1)*.247,-.098),(.157,.164,.17))
            a.barrel(slate,(-.332,0,0),(-.123,0,0),.249,.281)
            a.barrel(gold,(-.249,0,0),(-.171,0,0),.285,.303)
            a.ball('ffe985',(.416,0,0),(.088,.174,.138),smooth=.43)
            for d in [-1,1]:
                seal(.089,.298*d,0,.155,'ffe777','ca391f')
    elif key=='wand':
        handle(1.226,'653679',gold,-.82,.063)
        a.barrel(gold,(.878,0,0),(1.085,0,0),.082,.157)
        a.ring(gold,(1.314,0,0),.334,.068,blade,35)
        a.ball('4de2ef',(1.336,0,0),(.194,.086,.248),smooth=.69)
        for s in [-1,1]:
            a.ring('fff79b',(1.336,.043*s,0),.293,.024,blade,26)
            a.ball('70ffff',(1.336,.117*s,0),(.111,.064,.111))
            a.tube('4ce9d4',[(.879,0,0,.033),(.959,0,.207*s,.097),(.822,0,.316*s,.078),(.716,0,.385*s,.002)],4,12,.48)
        a.ball('67ffff',(-.843,0,0),.118)
    elif key=='orb':
        a.ball('6d3ddd',(.402,0,0),.318,n=28,m=18)
        a.ball('57dffa',(.462,-.085,.044),.27,n=24,m=16)
        a.ring(gold,(.418,0,0),.376,.04,rot(.24,.95))
        a.ring('ffce4b',(.425,0,0),.401,.031,rot(-.8,-.45))
        a.star('fffbaa',(.536,-.356,.083),.178,rot(0,0,-1.238)@face,4)
        a.ball(pure,(.671,-.219,.203),.069)
        a.ball('ffc935',(.203,-.341,-.188),.069)
    elif key=='codex':
        for s in [-1,1]:
            a.pin(3,(.286,0,.096),rot(.312*s))
            a.ball('621c72',(0,s*.236,-.044),(.403,.243,.066),smooth=.34)
            a.ball('f2bc59',(0,s*.247,.008),(.386,.218,.074),smooth=.37)
            a.ball('fff1cb',(0,s*.248,.043),(.369,.216,.087),smooth=.44)
            a.star('b747ab',(.088,.23*s,.135),.148,rot(),4)
            for x in [-.195,-.271]:a.ball('e19468',(x,s*.223,.133),(.017,.122,.012))
            for x in [-.38,.38]:a.ball(gold,(x,.462*s,-.023),(.075,.071,.09),smooth=.51)
        a.pin(3)
        a.barrel(gold,(-.43,0,.038),(.421,0,.038),.066)
        a.tube(red,[(-.29,0,.133,.042),(-.46,0,.134,.057),(-.512,.031,.03,.075),(-.536,.033,-.115,.05)],4,10,2.04)
    elif key in ('longbow','shortbow','crossbow'):
        small=key=='shortbow'
        cross=key=='crossbow'
        sz=.807 if small else .749 if cross else 1.133
        hue='32aca1' if small else '415575' if cross else 'a35820'
        if cross:
            a.pin(2)
            a.ball(leather,(-.045,0,.024),(.734,.128,.121),smooth=.4)
            a.ball(jade,(.503,0,.04),(.161,.321,.181),smooth=.58)
            a.barrel(gold,(.646,0,.015),(.73,0,.015),.155,.13)
            a.ball(slate,(-.528,0,.093),(.097,.12,.167),smooth=.59)
            a.ring(gold,(.285,0,.188),.109,.034,face)
            a.ball(pearl,(.511,0,.231),(.098,.098,.051),smooth=.68)
        shift=(.458,0,.084) if cross else (0,0,0)
        spin=rot(P/2) if cross else rot()
        for s in [-1,1]:
            a.pin(2,shift,spin)
            b=.39 if cross else .455
            a.tube(hue,[(0,0,0,.073),(.023,0,sz*.289*s,.085),(-b*.271,0,sz*.621*s,.078),(-b*.884,0,sz*.878*s,.053),(-b,0,sz*s,.034)],6,14,.893)
            a.tube(gold,[(.08,0,sz*.228*s,.024),(.076,0,sz*.366*s,.039),(-.081,0,sz*.671*s,.029),(-b+.047,0,.927*s*sz,.013)],5,10)
            a.tube(gold,[(-b+.061,0,.85*s*sz,.06),(-b,0,sz*s,.065),(-b+.086,0,sz*s*1.086,.004)],5,12)
            a.barrel(gold,(-.007,0,sz*.187*s),(.018,0,sz*.275*s),.108)
            a.tube(sprout if not small else coral,[(.018,0,.281*sz*s,.008),(.15,0,.39*sz*s,.102),(.191,0,.619*sz*s,.002)],4,12,.395)
            a.pin(27 if cross else 26 if small else 24,shift,spin)
            # Grip weight for the bow cord is encoded by distance to the centre.
            a.tube(ivory,[(-b,0,t*sz*s,.012) for t in np.linspace(0,1,15)],1,6)
        a.pin(2,shift,spin)
        a.barrel(leather,(0,0,-.16),(0,0,.16),.083)
        for t in [-1,1]:
            seal(.018,-.047,.294*t*sz,.097,'7affdb','e69a1a')
        a.pin(25)
        a.barrel('ffe491',(-.038,0,0),(.97,0,0),.027)
        leaf(.853,0,0,.373,.112,'75f9ff')
        a.ball('b9fc61',(.083,0,0),(.127,.02,.059),smooth=.47)
    elif key=='daggers':
        for i in [2,3]:
            a.pin(i)
            handle(.312,inky,gold,-.257,.057)
            a.barrel(gold,(.236,0,-.199),(.236,0,.199),.06)
            leaf(.252,0,0,.861,.165)
            for s in [-1,1]:
                leaf(.26,s*.052,0,.576,.073,orchid)
                seal(.244,.045*s,0,.088,pink,plum)
            a.ball(melon,(-.251,0,0),.079)
    elif key=='stars':
        for i in [2,3]:
            a.pin(i)
            a.star('c4ecff',(.143,0,.054),.396,blade,4)
            a.star('8559ea',(.143,-.026,.054),.285,blade,4)
            for s in [-1,1]:
                seal(.143,s*.067,.054,.109,pink,'682a8b')
                a.ring(gold,(.143,s*.103,.054),.094,.021,blade)
    elif key=='crescent':
        handle(1.491,'5d3d88',gold,-.425,.065)
        a.tube('8b6ded',[(1.208,0,-.291,.034),(1.445,0,.024,.139),(1.38,0,.396,.158),(1.083,0,.753,.117),(.587,0,.911,.002)],5,14,.489)
        a.tube('e0f2ff',[(1.183,0,-.368,.007),(1.543,0,.037,.099),(1.466,0,.506,.086),(1.131,0,.83,.063),(.587,0,.911,.004)],5,14,.624)
        a.tube('ed4286',[(1.191,0,0,.1),(1.107,0,-.189,.099),(.901,0,-.269,.059),(.829,.02,-.415,.005)],5,12,.48)
        for s in [-1,1]:seal(1.339,s*.089,0,.164,gold,'d92c85')
    else:raise ValueError(key)

def knight(a):
    """Fluted visor lip, flush enamel slit and three wind-driven plume tips."""
    a.pin(0)
    porcelain='fff2e2'
    # The helmet narrows gently over the scarf.
    a.ball('f3dfcf',(-.019,0,0),(.791,.849,.77),smooth=.728,n=52,m=31)
    a.section(porcelain,[(-.009,0,-.477,.56,.577),(-.012,0,-.353,.737,.788),(-.014,0,-.076,.811,.873),(-.014,0,.234,.806,.873),(-.009,0,.436,.766,.831),(-.007,0,.537,.709,.773),(-.006,0,.552,.672,.71)],3,60,.859)
    a.section('fff9ee',[(-.013,0,.426,.771,.828),(-.011,0,.454,.774,.83),(-.012,0,.487,.757,.813),(-.012,0,.495,.748,.8)],2,60,.867)
    for side in [-1,1]:
        a.barrel('dcbfac',(-.069,.754*side,-.095),(-.069,.953*side,-.095),.226,.199,n=24)
        a.barrel(porcelain,(-.069,.89*side,-.095),(-.069,1.002*side,-.095),.198,.187,n=24)
        a.barrel('d5b394',(-.069,1.001*side,-.095),(-.069,1.018*side,-.095),.086,n=22)
        a.barrel('503e3b',(-.069,1.012*side,-.095),(-.069,1.024*side,-.095),.055,n=22)
    # Rectangular face plate follows a superelliptical arc, including the underside.
    a.ball('1d1c24',(.816,0,.118),(.037,.642,.099),smooth=.22,n=72,m=24)
    j,v,no,c,f=a.data[-1]
    z=v[:,2]
    x=v[:,1]/.878
    v[:,0]-=.804*(1-np.maximum(.1,1-np.abs(x)**2.329)**.429)
    no[:,1]+=np.sign(x)*np.abs(x)**1.329*no[:,0]
    a.ball('1d1c24',(.81,0,-.145),(.042,.107,.274),smooth=.349,n=21,m=28)
    j,v,no,c,f=a.data[-1]
    z=-np.minimum(0,v[:,2]+.033)
    v[:,0]-=z**2*.603
    no[:,2]-=1.21*z*no[:,0]
    a.pin(28)
    a.tube('ff2641',[(-.049,0,.639,.102),(-.21,0,1.011,.194),(-.595,0,1.308,.215),(-.884,0,1.356,.194),(-1.042,0,1.248,.123),(-1.069,0,1.203,.007)],5,19,.871)
    a.tube('ef183b',[(-.134,0,.811,.098),(-.397,.028,1.064,.197),(-.723,.043,1.003,.145),(-.98,.031,.908,.109),(-1.017,.031,.873,.004)],5,18,1.026)
    a.tube('ff3f48',[(-.131,0,.87,.142),(-.143,0,1.116,.126),(-.261,0,1.268,.122),(-.372,0,1.314,.082),(-.404,0,1.313,.003)],4,16)


if __name__=='__main__':
    # Keep the original command as an entry point to the current five actors.
    sys.path.insert(0,str(ROOT/'atelier'))
    from weave import main
    main()
