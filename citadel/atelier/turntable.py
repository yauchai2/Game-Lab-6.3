"""Orthographic character mounts, calibrated on 1774 × 887 design sheets.

In the neutral presentation +X faces the viewer, +Y projects right, +Z up.
All angles are simultaneous projections of one model; there are no cards or
view-specific meshes. A second set of joint transforms gives each adventurer
their armed pose. The combat rig reuses those local vertices.
"""
from sculpt import *
from flex import PARENTS,flexion,skin as joint_skin
import importlib,copy
from types import SimpleNamespace
# Front centre, profile centre, rear centre, sole, plate units per game metre.
PLAN={
    'knight': (305,904,1468,851,214),
    'warrior':(326,874,1447,860,243),
    'mage':   (315,874,1457,858,220),
    'ranger': (342,878,1434,863,221),
    'assassin':(308,889,1475,840,222)}
# [front horizontal offset, height on sheet, depth in profile]
# Arms stop slightly short of a T stance, with a natural elbow.
JOINTS={
 'knight':  ((110,521,0),(201,626,0), (51,670,0),(65,750,-3),(78,820,0)),
 'warrior': ((78,462,-4),(196,598,-1), (48,613,0),(70,719,-6),(79,823,-12)),
 'mage':    ((69,488,0),(181,607,2), (41,629,0),(52,738,-4),(61,827,-6)),
 'ranger':  ((75,484,-1),(191,619,-1), (43,627,0),(57,724,-2),(70,827,-1)),
 'assassin':((97,448,1),(194,575,1), (48,587,0),(65,688,0),(78,810,-4))}
PIVOT={'knight':354,'warrior':279,'mage':310,'ranger':302,'assassin':290}

class Plate(Sculpture):
    def __init__(self,key,q):
        c,self.profile_x,self.back,base,px=PLAN[key]
        super().__init__(key,px,base,c,q)
        self.cx=c
        self.joint(0,D(c,PIVOT[key]),label='Head')
        self.joint(1,D(c,base-.837*px),label='Coat')
        self.anchors()
    def anchors(self):
        for side in [1,-1]:
            a=7 if side>0 else 15
            def link(k):
                x,y,d=JOINTS[self.name][k];return D(self.cx+side*x,y,d)
            sh,glove,hip,knee,ankle=[link(j) for j in range(5)]
            elbow=blend(sh,glove,.497)+D(2.1*side,-1.,-.8)
            self.joint(a+4,sh,rot(.53*side),label='Shoulder')
            self.chain(a,sh,elbow,.36,'Upper arm')
            self.chain(a+1,elbow,glove,.36,'Lower arm')
            self.joint(a+2,elbow,label='Elbow')
            self.joint(a+3,glove,axis(glove-elbow),label='Mitten')
            rest=.36 if self.name=='knight' else .379
            self.chain(a-2,hip,knee,rest,'Thigh')
            self.chain(a-1,knee,ankle,rest,'Shin')
            self.joint(a-3,ankle,rot(0,0,.068*side),label='Boot')
    def levels(self,col,keys,**kwargs):
        # Rows: picture y, half-width, half-depth, optional depth/width offsets.
        origin=self.frames[1][0]
        self.profile(col,[[-v-origin[2],*rest]for v,*rest in keys[::-1]],**kwargs)
    def arc(self,col,keys,**kwargs):
        # Elliptical sections in the horizontal plane. Useful for building
        # a lock from simultaneous front and side contours.
        arr=np.asarray([list(a)+[0.]*(6-len(a))for a in keys],float)
        n=kwargs.pop('n',24)
        step=kwargs.pop('step',3);power=kwargs.pop('power',1)
        y,x,w,d,error,a=curve(arr,self.steps(step),**kwargs).T[:,:,None]
        u,v=ellipse(self.angles(n)[None,:],power)
        self.sheet(col,mapped(d+np.maximum(.02,error)*u*cos(a)-w*v*sin(a),
                              x+np.maximum(.02,error)*u*sin(a)+w*v*cos(a),-y))
    def cap(self,col,keys,**kwargs):
        # Vertical profiles in the depth plane with a variable centre line.
        # [y, left, right, near, far]
        self.arc(col,[(y,(l+r)/2,(r-l)/2,(f+b)/2,(f-b)/2)for y,l,r,f,b in keys],**kwargs)
    def pair(self,x):return self.cx+x,self.cx-x

def mount(key,q=1.12):
    s=Plate(key,q)
    mod=importlib.import_module('look_'+key)
    mod.dress(s)
    mod.head(s)
    s.check()
    return s

def pin(x,m):return np.einsum('ij,kj->ki',m,x)
def reframe(u,v,point,normal,scale):
    a,A,la=u;b,B,lb=v
    p=pin(point-a,A.T);p[:,2]*=lb/la
    n=pin(normal,A.T);n[:,2]*=la/lb
    return pin(p,B)*scale+b,unit(pin(n,B))

def make(key,quality=1.12):
    src=mount(key,quality)
    pattern=importlib.import_module(key).make(quality)
    out=Sculpture(key,pattern.px,pattern.base,pattern.center[1],quality)
    out.frames=copy.deepcopy(pattern.frames)
    out.stand=src.pose()
    out.plan=PLAN[key]
    importlib.import_module('look_'+key).pose(out,src)
    ratio=out.px/src.px
    for i,(j,v,n,c,f) in enumerate(src.data):
        pa=src.parent(j)
        u=src.frames[pa];w=out.frames[pa]
        p,no=reframe(u,w,v,n,ratio)
        if j in PARENTS:
            # A straight local loft feeds both the game and the Blender rig.
            # Re-evaluate it at the new bend for the one-off portrait.
            flat,norm=src.extras[j]
            a=out.frames[pa];b=out.frames[pa+1]
            direction=np.dot(a[1].T,b[1][:,2])
            off=flexion(j,flat,np.array([[a[2]]]),np.array([[b[2]]]),direction[None])[0]
            p=pin((flat+off)*np.array([1,1,a[2]]),a[1])*out.px+a[0]
            out.extras[j]=flat,norm
            cols=src.n(21)
            out.world(j,src.labels[i])
            out.sheet(c[0],p.reshape(-1,cols,3),flip=1)
            continue
        if i in src.motion:out.motion[i]=pin(src.motion[i],w[1]@u[1].T)*ratio
        out.labels.append(src.labels[i]);out.bind.append(0)
        out.data.append((j,p,no,c.copy(),f.copy()))
    for label,k,block in zip(pattern.labels,pattern.bind,pattern.data):
        if k:
            out.labels.append(label);out.bind.append(k)
            out.data.append(block)
    out.check()
    return out

def plates(key,quality):
    s=mount(key,quality)
    v,n,c,j,f=s.bake(False)
    return dict(xyz=v.astype('f'),normal=n.astype('f'),colors=c.astype('f'),f=f.astype('i'),plan=PLAN[key],role=key)

def dump(key,tag,dest,q,style='plate'):
    path=Path(dest)/(tag+'.npz')
    if style=='plate':np.savez(path,**plates(key,q))
    else:make(key,q).disk(path)
if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('key',choices=PLAN);p.add_argument('path',type=Path)
    p.add_argument('--quality',type=float,default=1.9);p.add_argument('--armed',action='store_true')
    a=p.parse_args()
    dump(a.key,a.path.stem,a.path.parent,a.quality,'signature' if a.armed else 'plate')
