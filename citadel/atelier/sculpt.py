"""Wanderers character shop. Units on the drafting table are 1/1024 frame width.
Every primitive is a closed spatial surface built in the exact hero pose.
The fit pass changes basis into a local coordinate system per joint, to reuse
each mesh on the full set of directional actions. X comes out of the page.
"""
from pathlib import Path
import sys, math, json, base64
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.spatial import cKDTree
from contextlib import contextmanager
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parent))
from flex import PARENTS
from artisans import Maker,rot,unit,P,hexcol,powr,spline

TAU=2*P
X,Y,Z=np.eye(3)
WHITE='fff0dd'
SKIN='ffb280'
SNOW='fff8f2'
GOLD='ffbd26'
CORN='ffcb1c'
LEATHER='844226'
BOOT='763b27'
SOLE='612f20'
DARK='341f1c'
EYE='322123'
PINK='ff7756'
METAL='d1cfda'
BLADE='e6e3ed'
BLUE='4985c9'
ARMOR='ffe7c6'
EDGE='ffe9cf'
CRIMSON='e9252a'
CADET='363361'
EPS=.023
def D(x,y=0,d=0):return np.array((d,x,-y),float)
def axis(z,y=None,x=None):
    z=unit(np.asarray(z))
    if x is None:
        if y is None:y=Y if abs(z[1])<.98 else X
        x=np.cross(y,z)
    v=unit(np.cross(z,x))
    return np.stack((np.cross(v,z),v,z),1)
def weapon_axis(dx,dy,d=0):
    v=unit(D(dx,dy,d))
    n=unit(np.cross(X,v))
    return np.stack((v,n,np.cross(v,n)),axis=1)
def qrot(m):return Rotation.from_matrix(m).as_quat()
def blend(a,b,t):return a+(b-a)*t
def ease(x):
    x=np.clip(x,0.,1.);return x*x*(3-2*x)
def cos(t):return np.cos(t)
def sin(t):return np.sin(t)
def curve(data,n=3,loop=False,kind='cubic'):
    data=np.asarray(data,float)
    if n<=1:return data
    if loop:data=np.vstack([data,data[:1]])
    knots=np.arange(len(data))
    if kind=='cubic':
        fn=CubicSpline(knots,data,bc_type='periodic' if loop else 'natural')
    else:fn=PchipInterpolator(knots,data)
    return fn(np.linspace(0,len(data)-1,(len(data)-1)*n+int(not loop),endpoint=not loop))
def ellipse(phi,amt=1):
    return powr(cos(phi),amt),powr(sin(phi),amt)
def mapped(x,y,z):return np.stack(np.broadcast_arrays(x,y,z),axis=-1)

class Sculpture(Maker):
    def __init__(self,name,px,base,u,quality=1):
        super().__init__(name)
        self.px=px
        self.base=base
        self.center=D(u,base)
        self.frames={i:[self.center,np.eye(3),1.] for i in range(21)}
        self.extras={}
        self.quality=quality
        self.bind=[]
        self.face_motion={}
        self.labels=[]
        self.label='body'
        self.motion={}
        self.prop=0
    def name_part(self,label):self.label=label
    def angles(self,n):return np.arange(self.n(n))*TAU/self.n(n)
    def n(self,n):return max(3,round(self.quality*n))
    def steps(self,k):return max(1,round(k*self.quality))
    def joint(self,b,o=None,r=None,scale=1.,label=None):
        if o is not None:
            self.frames[b]=[np.asarray(o),np.eye(3) if r is None else r,scale]
        self.bone=b
        self.origin,self.mat=self.frames[b][:2]
        if label:self.label=label
        return self.origin,self.mat
    def world(self,b,label=None):
        self.bone=b;self.origin=np.zeros(3);self.mat=np.eye(3)
        if label:self.label=label
    def at(self,o,r=None,label=None):
        self.origin=np.asarray(o);self.mat=np.eye(3) if r is None else r
        if label:self.label=label
    def point(self,p):return self.origin+self.mat@p
    def un(self,point):return self.mat.T@(point-self.origin)
    @contextmanager
    def local(self,p,r=None,part=None,label=None):
        saved=self.origin,self.mat,self.bone,self.label
        self.origin=self.point(p)
        if r is not None:self.mat=self.mat@r
        if part is not None:self.bone=part
        if label:self.label=label
        yield self
        self.origin,self.mat,self.bone,self.label=saved
    def sheet(self,col,surface,closed=False,flip=0):
        """Create a loft. Compute tangents on the *deformed* surface for highlights."""
        a=np.asarray(surface)@self.mat.T+self.origin
        rows,n,_=a.shape
        u=unit(np.roll(a,-1,axis=1)-np.roll(a,1,axis=1))
        v=unit(np.roll(a,-1,axis=0)-a)+unit(a-np.roll(a,1,axis=0))
        if not closed:v[0]=unit(a[1]-a[0]);v[-1]=unit(a[-1]-a[-2])
        norm=unit(np.cross(u,v))
        rev=(norm*(a-a.mean((0,1)))).sum()<0 if flip==0 else flip==-1
        if rev:norm=-norm
        idx=np.arange(rows*n).reshape(rows,n)
        b=np.roll(idx,-1,axis=1)
        corners=np.stack([idx,b,np.roll(b,-1,axis=0),np.roll(idx,-1,axis=0)],axis=2)
        if not closed:corners=corners[:-1]
        tri=corners.reshape(-1,4)[:,[0,1,2,0,2,3]].reshape(-1,3)
        if rev:tri=tri[:,::-1]
        colors=np.broadcast_to(hexcol(col),a.shape).reshape(-1,3).copy()
        self.data.append((self.bone,a.reshape(-1,3),norm.reshape(-1,3),colors,tri))
        self.bind.append(self.prop);self.labels.append(self.label)
    def shade(self,colors):
        self.data[-1][3][:]=np.clip(colors,0.,1.)
    def ell(self,col,o,r,spin=None,k=1,n=20,m=12,warp=None):
        if np.isscalar(r):r=(r,r,r)
        a=self.angles(n)[None,:];t=np.linspace(-P*.5+.000093,P*.5-.000093,self.n(m)+1)[:,None]
        v=mapped(cos(a)*cos(t),sin(a)*cos(t),sin(t))
        if k!=1:v=powr(v,k)
        v*=r
        if warp:v=warp(v)
        if spin is not None:v=v@spin.T
        self.sheet(col,v+o)
    def profile(self,col,keys,n=32,step=2,k=1,kind='pchip',warp=None,close=False,spin=None,o=(0,0,0),flip=0):
        """Vertical profile keys: [z,side,depth,centre_depth,centre_side]."""
        keys=[list(q)+[0.]*(5-len(q)) for q in keys]
        t=curve(keys,self.steps(step) if step!=1 else 1,kind=kind)
        z,w,d,u,v=t.T[:,:,None]
        a=self.angles(n)[None,:]
        x,y=ellipse(a,k)
        surf=mapped(u+np.maximum(d,EPS)*x,v+np.maximum(w,EPS)*y,z)
        if warp:surf=warp(surf,a)
        if spin is not None:surf=surf@spin.T
        self.sheet(col,surf+o,close,flip)
    def strand(self,col,keys,n=14,step=3,guide=X,kind='cubic',spin=0,warp=None,flat=1):
        """Swept elliptical curve, major radius projected in the painting plane."""
        keys=[list(q)+[q[3]*flat] if len(q)==4 else list(q) for q in keys]
        s=curve(keys,self.steps(step),kind=kind)
        path=s[:,:3]
        tang=unit(np.gradient(path,axis=0))
        right=unit(np.cross(guide,tang))
        for j in range(len(right)):
            if np.linalg.norm(right[j])<1e-4:right[j]=right[j-1] if j else Y
            if j>0 and np.dot(right[j],right[j-1])<0:right[j]*=-1
        ext=unit(np.cross(tang,right))
        a=self.angles(n)[None,:,None]+spin
        v=path[:,None]+right[:,None]*np.maximum(s[:,None,3:4],EPS)*cos(a)+ext[:,None]*np.maximum(s[:,None,4:5],EPS)*sin(a)
        if warp:v=warp(v,a)
        self.sheet(col,v)
    def lock(self,col,keys,**kw):
        self.strand(col,[(*D(*q[:3]),*q[3:]) for q in keys],**kw)
    def cyl(self,col,p0,p1,r1,r2=None,b=5,n=20):
        self.barrel(col,p0,p1,r1,r2,b,self.n(n))
    def clasp(self,o,r,mat=None):
        """Individual professions use one small fastener in the original socket.
        Shape axes are local +X out, +Y right and +Z up on the costume sheet.
        """
        m=np.eye(3) if mat is None else mat
        def loc(p):
            return o+m@(np.array(p)*r)
        def bead(col,p,scale,k=1):
            self.ell(col,loc(p),r*np.array(scale),m,k=k,n=18,m=10)
        def fillet(col,path,n=11):
            self.strand(col,[(*loc(q[:3]),r*q[3],r*q[4]) for q in path],n=n,step=3,guide=m@X)
        if self.name=='mage':
            self.name_part('Crescent with suspended aqua stone')
            # Taper the crescent asymmetrically so the two horns are clear in profile.
            fillet('ffca32',[(0,.24,.93,.019,.019),(.03,-.334,.796,.166,.146),
                 (.042,-.704,.399,.25,.185),(.04,-.752,-.02,.276,.197),
                 (.05,-.529,-.492,.281,.186),(.033,-.104,-.713,.244,.156),
                 (.008,.471,-.663,.171,.125),(-.028,.861,-.213,.021,.024)],n=17)
            bead('faac21',(.031,.214,.185),(.122,.403,.549),.66)
            bead('27d7e9',(.138,.214,.185),(.103,.309,.446),.64)
            bead('b2ffff',(.19,.093,.382),(.048,.084,.107))
        elif self.name=='ranger':
            self.name_part('Fern leaf pin')
            fillet('ffc133',[(0,-.611,-.697,.084,.076),(.028,-.397,-.366,.39,.156),
                (.06,-.114,.042,.556,.201),(.04,.381,.449,.333,.137),(-.04,.761,.87,.026,.018)],n=15)
            fillet('fff079',[(.108,-.771,-.878,.076,.062),(.241,-.158,-.108,.066,.044),
                (.206,.261,.323,.036,.028),(.063,.519,.59,.012,.012)],n=8)
        elif self.name=='warrior':
            self.name_part('Forged copper buckle')
            bead('a44a18',(-.054,0,0),(.169,1.001,.787),.38)
            bead('ffb32c',(.073,0,0),(.174,.986,.757),.4)
            bead('aa3519',(.19,0,0),(.131,.486,.582),.7)
            bead('fe5b21',(.279,0,0),(.127,.356,.476),.7)
            for side in [-1,1]:bead('ffe579',(.25,.701*side,0),(.062,.115,.115))
        elif self.name=='assassin':
            self.name_part('Teardrop topaz')
            for col,x,scale in [('fab532',.073,1.02),('1a547a',.186,.771),('5ef0e3',.239,.619)]:
                fillet(col,[(x,0,-.962*scale,.014,.013),(x,0,-.382*scale,.418*scale,.131*scale),
                    (x,0,.176*scale,.681*scale,.186*scale),(x,0,.598*scale,.419*scale,.157*scale),
                    (x,0,.802*scale,.016,.014)],n=16)
        else:
            raise ValueError(self.name)
    def roundstar(self,col,o,r,mat=None,pad=.51,bend=0,loft=.158,spin=0):
        # Face toward local X. Rounded, symmetric valley fillets.
        t=np.arange(10)*P/5+spin
        p=mapped(np.zeros(10),sin(t),cos(t))*np.where(np.arange(10)%2==0,1,pad)[:,None]
        points=[]
        for j,mid in enumerate(p):
            a=mid+(p[j-1]-mid)*(.204 if j%2==0 else .08)
            b=mid+(p[(j+1)%10]-mid)*(.204 if j%2==0 else .08)
            u=np.linspace(0,1,self.n(5 if j%2==0 else 3))[:,None]
            points.append((1-u)**2*a+2*u*(1-u)*mid+u*u*b)
            end=p[(j+1)%10]+(mid-p[(j+1)%10])*(.204 if j%2 else .08)
            for h in (.33,.66):points.append(blend(b,end,h)[None,:])
        points=np.vstack(points)
        v=[]
        for h,w in [(-.68,.004),(-.65,.916),(-.45,.977),(-.011,1),(.416,.986),(.77,.941),(.887,.876),(.95,.516),(1,.082),(1,.001)]:
            ring=points*w;ring[:,0]=loft*h-bend*ring[:,1]**2
            v.append(ring*r*1.059)
        v=np.asarray(v)
        if mat is not None:v=v@mat.T
        self.sheet(col,v+o)
    def buckle(self,col,o,w,h,d,t,r):
        with self.local(o):
            loops=[]
            for lift,f in [(-.5,-.72),(-.32,-.95),(0,-1),(.31,-.95),(.5,-.68),(.54,0),(.5,.73),(.28,.97),(0,1),(-.27,.97),(-.5,.74),(-.51,0)]:
                p=[]
                for i,(sgn1,sgn2) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
                    for a in np.linspace(P*.5*i,P*.5*(i+1),self.n(5)):
                        size=r+f*t*.5
                        p.append((d*lift,(w*.5-r)*sgn1+size*cos(a),(h*.5-r)*sgn2+size*sin(a)))
                loops.append(p)
            self.sheet(col,np.asarray(loops),True)
    def chain(self,b,start,end,rest,label):
        length=np.linalg.norm(end-start)
        self.joint(b,start,axis(end-start),length/(rest*self.px),label)
        return length
    def parent(self,j):
        if j in (21,22,23,28,31):return 0
        if j in (24,26,27):return 2
        if j in (25,30):return 3
        if j in (29,32,33,34):return 1
        return PARENTS.get(j,j)
    def split(self,kind,shade=True):
        dst=Maker(kind)
        for key,group in zip(self.bind,self.data):
            if key!=kind:continue
            j,world,n,c,f=group
            if j in PARENTS:
                p,no=self.extras[j]
                dst.data.append((j,p.copy(),no.copy(),c.copy(),f))
                continue
            bone=self.parent(j)
            o,m,s=self.frames[bone]
            p=np.einsum('ij,jk->ik',world-o,m)/self.px
            p[:,2]/=s
            no=np.einsum('ij,jk->ik',n,m)
            no[:,2]*=s
            dst.data.append((j,p,unit(no),c.copy(),f))
        assert dst.data
        return dst
    def pose(self):
        tr=np.zeros(196)
        for j in range(21):
            o,m,sz=self.frames[j]
            tr[j*8:j*8+8]=np.r_[(o-self.center)/self.px,sz,qrot(m)]
        return tr
    def check(self):
        assert len(self.data)==len(self.labels)==len(self.bind)
        for label,(j,p,n,c,f) in zip(self.labels,self.data):
            assert np.isfinite(p).all() and np.isfinite(n).all()
            assert (np.linalg.norm(n,axis=1)>.99).all(), f'Missing normal on {label}'
            assert np.min(f)>=0 and np.max(f)<len(p)
    def disk(self,path):
        self.check()
        p,n,c,j,f=self.bake(shade=False)
        idx=np.concatenate([np.full(len(a[1]),k,np.int32) for k,a in enumerate(self.data)])
        np.savez(path,xyz=p.astype('f'),normal=n.astype('f'),f=f.astype('i'),colors=c.astype('f'),ids=idx,part=j,pose=self.pose(),
            names=self.labels,center=self.center,px=self.px,prop=self.bind)
        print(path.name,len(p),'vertices',len(f),'triangles')


    def fabric(self,col,rails,half=12,steps=3,n=4,rounded=True,fold=None):
        # Rails are sampled lengthwise first so the interior folds keep
        # their phase. Offset normal to the cloth, including at the sides.
        r=curve(np.asarray(rails),self.steps(steps))
        p=np.asarray([curve(row,self.steps(n)) for row in r])
        a=mapped(p[:,:,2],p[:,:,0],-p[:,:,1])
        if fold:
            # Bend the mid-surface first, then roll both hems around it.
            fold(a,np.linspace(-1,1,a.shape[1])[None,:],np.linspace(0,1,len(a))[:,None])
        du=unit(np.gradient(a,axis=1));dv=unit(np.gradient(a,axis=0))
        normal=unit(np.cross(dv,du))
        t=np.linspace(.002,P-.002,self.n(7))[None,:,None]
        def edge(j,sg,rev):
            ann=np.cos(t)*normal[:,j,None,:]+np.sin(t)*du[:,j,None,:]*sg
            if rev:ann=ann[:,::-1]
            return a[:,j,None,:]+ann*half
        top=a[:,1:-1]+normal[:,1:-1]*half
        btm=a[:,1:-1]-normal[:,1:-1]*half
        loops=np.concatenate((edge(0,-1,True),top,edge(-1,1,False),btm[:,::-1]),axis=1)
        if rounded:
            inner=np.concatenate((np.repeat(a[:,0,None],t.shape[1],axis=1),a[:,1:-1],np.repeat(a[:,-1,None],t.shape[1],axis=1),a[:,1:-1][:,::-1]),axis=1)
            dirs=unit(np.gradient(inner,axis=0))
            def piping(j,sg,rev):
                theta=np.linspace(0.12,P*.5-.002,self.n(4))[:,None,None]
                end=inner[j]+cos(theta)*(loops[j]-inner[j])+half*sin(theta)*dirs[j]*sg
                return end[::-1] if rev else end
            loops=np.concatenate((piping(0,-1,True),loops,piping(-1,1,False)))
        self.sheet(col,loops)


    def tuft(self,col,keys,step=4,n=20,shape=1,kind='cubic'):
        # Sculpt a curl between two explicitly modelled contours. Each key
        # gives both silhouettes, the central depth, and the loft radius.
        keys=[list(r)+[0.]*(7-len(r)) for r in keys]
        a,b,c,d,z,h,roll=curve(keys,self.steps(step),kind=kind).T[:,:,None]
        phi=self.angles(4*max(2,round(n/4)))[None,:]
        y,x=ellipse(phi,shape)
        u=.5+.5*x
        self.sheet(col,mapped(z+np.maximum(.01,h)*y+roll*x,blend(a,c,u),-blend(b,d,u)))
    def piping(self,col,source,xstart,xend,t0,t1,half=10,bump=4,n=12):
        # Tailored raised trim, specified as two angles on this pattern.
        # Interpolate neighbouring rings to avoid floating straps.
        rings=source[1].reshape(-1,source[0],3)
        normals=source[2].reshape(rings.shape)
        rows,cols,_=rings.shape
        phi=self.angles(n)[None,:]
        t=np.linspace(t0,t1,self.n(13))[:,None]
        k=np.clip(t,0,1)*(rows-1)
        d=k.astype(int)
        q=(k-d)[...,None]
        theta=blend(xstart,xend,(t-t0)/(t1-t0))
        r=blend(rings[d[:,0],0],rings[np.minimum(d[:,0]+1,rows-1),0],q[:,0])
        rad=np.linalg.norm(r[:,:2],axis=-1)
        u=(theta+powr(sin(phi),.33)*half/np.maximum(4,rad[:,None]))*(cols/TAU)
        u0=np.floor(u).astype(int)%cols
        u1=(u0+1)%cols
        w=(u-np.floor(u))[...,None]
        def lerp(block):
            low=blend(block[d,u0],block[d,u1],w)
            top=np.minimum(d+1,rows-1)
            high=blend(block[top,u0],block[top,u1],w)
            return blend(low,high,q)
        v=lerp(rings)+lerp(normals)*((.75+bump*powr(cos(phi),.62))[...,None])
        self.sheet(col,v)
    def pattern(self,n=42):
        _,p,nm,_,_=self.data[-1]
        return (self.n(n),np.einsum('ij,jk->ik',p-self.origin,self.mat),np.einsum('ij,jk->ik',nm,self.mat))

