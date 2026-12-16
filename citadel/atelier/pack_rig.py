"""Prepare bone-local data, named surfaces and fabric bases for Blender.
Uses the game's poses (export from poses.cjs) and the editable sculpture.
"""
import argparse,json
from turntable import make
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from weave import ROLES,arrow
from sculpt import rot,P
from flex import PARENTS
from fabric import YAW,xyz,mx,posed,root_offsets,deformation


def surface(role,q):
    s=make(role,q)
    s.check()
    pieces=[]
    for label in dict.fromkeys(s.bind):
        part=s.split(label)
        lst=[(i,name) for i,(prop,name) in enumerate(zip(s.bind,s.labels)) if prop==label]
        for (i,name),(j,p,n,c,f) in zip(lst,part.data):
            if i in s.motion:
                w=xyz(s.frames[0][1].T,s.motion[i])/s.px
            else:w=None
            pieces.append((j,s.parent(j),label or 'body',name,p,n,c,f,w))
        if label=='longbow':
            a=len(part.data)
            arrow(part)
            for j,p,n,c,f in part.data[a:]:
                pieces.append((j,3,label,'Arrow',p,n,c,f,None))
    return s,pieces


def bind(s,keys):
    # Independent pose controls live at the actual shoulder, elbow, hip etc.
    # Local Y of Blender's edit bone points along the associated limb.
    raw=s.pose()[:168].reshape(21,8)
    p0=raw[:,:3];r0=mx(raw[:,4:]);l0=raw[:,3:4]
    c=np.repeat(rot(P*.5)[None],21,0)
    c[2:4]=rot(0,0,-P*.5)
    if s.name=='ranger':c[2]=rot(P*.5)
    axes=np.matmul(r0,c)
    inv=axes.transpose(0,2,1)
    loc=keys[:,:168].reshape(-1,21,8)
    r=mx(loc[:,:,4:])
    origin=xyz(YAW,loc[:,:,:3])
    rotations=inv@(YAW@r)@c
    move=xyz(inv,origin-p0)
    quat=Rotation.from_matrix(rotations.reshape(-1,3,3)).as_quat().reshape(-1,21,4)[:,:,[3,0,1,2]]
    flips=np.where(np.sum(quat[1:]*quat[:-1],axis=2)<0,-1,1)
    quat[1:]*=np.cumprod(flips,axis=0)[:,:,None]
    scale=np.ones_like(move)
    scale[:,:,1]=loc[:,:,3]/l0[:,0]
    assert np.isclose(1,np.linalg.norm(quat,axis=2)).all()
    return dict(axes=axes,head=p0,rest=r0,stretch=l0,location=move.astype('f'),quat=quat.astype('f'),
        scale=scale.astype('f'),offset=xyz(YAW,root_offsets(keys)).astype('f'))


def reduce(j,p,keys,wink):
    # A short orthogonal basis preserves the smooth movement of each accessory.
    # Choose the vectors by their worst residual to include rare action extremes.
    if j==21:return wink[None],keys[:,192:193],0
    if j==25:return (-p)[None],1-keys[:,195:196],0
    if j in (24,26,27):
        high=keys[np.argmax(keys[:,194])]
        return deformation(j,p,high[None]),keys[:,194:195]/max(high[194],.001),0
    if j in PARENTS:
        start=PARENTS[j]*8
        inv=mx(keys[:,start+4:start+8]).transpose(0,2,1)
        direction=xyz(inv,mx(keys[:,start+12:start+16])[:,:,2])
        factors=np.column_stack([direction,keys[:,start+3],keys[:,start+11]])
        indices=np.unique(factors.round(4),axis=0,return_index=True)[1]
    elif j==34:
        undo=mx(keys[:,12:16]).transpose((0,2,1))
        a,b=[xyz(undo,keys[:,at:at+3]-keys[:,8:11]) for at in (48,112)]
        param=np.column_stack((np.hypot(*a.T[:2]),a[:,2],np.hypot(*b.T[:2]),b[:,2]))
        indices=np.unique(param.round(4),axis=0,return_index=True)[1]
    elif j==29:
        # Contact with the floor depends on body tilt and height as well as wind.
        extra=np.column_stack((keys[:,168:177],mx(keys[:,12:16])[:,2,:],keys[:,10]))
        indices=np.unique(extra.round(4),axis=0,return_index=True)[1]
    elif j==22 or j==23:
        indices=np.unique(keys[:,192:194].round(3),axis=0,return_index=True)[1]
    else:indices=np.unique(keys[:,168:177].round(4),axis=0,return_index=True)[1]
    if j not in (29,34) and j not in PARENTS and len(indices)>512:indices=indices[np.linspace(0,len(indices)-1,512,dtype=int)]
    points=np.asarray(p,dtype='f')
    def delta(k):return deformation(j,points,k).reshape((len(k),-1)).astype('f')
    a=delta(keys[indices])
    directions=[]
    for i in range(32 if j in PARENTS else 40 if j==34 else 42 if j==29 else 10):
        n=np.max(np.abs(a),axis=1)
        axis=a[np.argmax(n)].copy()
        if n.max() < (.00058 if j in PARENTS else .0012 if j==34 else .00016):break
        axis/=np.linalg.norm(axis)
        directions.append(axis)
        length=np.einsum('ij,j->i',a,axis)
        a-=length[:,None]*axis
    if not directions:return np.empty((0,len(p),3)),np.empty((len(keys),0)),0
    basis=np.asarray(directions,dtype='f')
    weights=[];worst=0.
    for start in range(0,len(keys),96):
        x=delta(keys[start:start+96])
        proj=np.einsum('ij,kj->ik',x,basis,optimize=True)
        residual=x-np.einsum('ij,jk->ik',proj,basis,optimize=True)
        worst=max(worst,float(np.max(np.abs(residual))))
        weights.append(proj)
    weights=np.concatenate(weights,axis=0)
    size=np.maximum(np.abs(weights).max(0),.00001)
    return (basis*size[:,None]).reshape(-1,len(p),3),weights/size,worst


def build(dest,role,q):
    s,parts=surface(role,q)
    keys=np.fromfile(dest/(ROLES[role]+'.f32'),dtype='<f4').reshape(-1,196)
    data=bind(s,keys)
    data.update(px=s.px,base=s.base,center=s.center)
    frames=[0,1,16,132,364,729,1193,1787,2112,2786,3490,4018,len(keys)-2]
    objects=[]
    total=0;shapes=0;worst=0
    for j in sorted(set(block[0] for block in parts)):
        group=[block for block in parts if block[0]==j]
        labels=[]
        b=group[0][1]
        count=0;faces=[]
        for k,pa,prop,name,p,n,c,f,w in group:
            labels.append((count,len(p),name,prop))
            faces.append(f+count)
            count+=len(p)
        p,n,c=[np.concatenate([g[i] for g in group]) for i in (4,5,6)]
        wink=np.concatenate([g[8] if g[8] is not None else np.zeros_like(g[4]) for g in group]) if j==21 else None
        origin=data['head'][b];r=data['rest'][b]
        stretch=np.array([1,1,data['stretch'][b,0]])
        stem=f'g{j}_'
        def store(key,value,dtype='f'):
            data[stem+key]=np.asarray(value,dtype=dtype)
        store('xyz',xyz(r,p*stretch)+origin)
        nr=xyz(r,n/stretch);nr/=np.maximum(np.linalg.norm(nr,axis=1)[:,None],1e-10)
        store('normal',nr)
        store('color',c)
        store('tri',np.vstack(faces),'i')
        # Fixed vertex witnesses for a headless cross-check after saving the rig.
        samples=np.unique(np.linspace(0,len(p)-1,23,dtype=int))
        expected=posed(b,j,p[samples],keys[frames],None if wink is None else wink[samples])
        store('witness',samples,'i')
        store('compare',expected)
        nch=0
        if j>20:
            basis,weights,err=reduce(j,p,keys,wink)
            nch=len(basis)
            if nch:
                store('key',xyz(r,basis*stretch))
                store('values',weights)
            if err>.001:print('  soft channel',j,'error',round(err,6))
            worst=max(worst,err)
        objects.append(dict(j=j,bone=b,labels=labels,shapes=nch))
        shapes+=nch;total+=len(p)
    data['witnesses']=frames
    data['objects']=json.dumps(objects)
    print(role,total,'vertices',len(objects),'groups',shapes,'keys',round(worst,6),'max fabric error',flush=True)
    assert np.isfinite(worst) and worst<.012
    np.savez(dest/(role+'-rig.npz'),**data)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('keys',type=Path)
    parser.add_argument('--role',choices=list(ROLES),default=None)
    parser.add_argument('--quality',type=float,default=1.44)
    a=parser.parse_args()
    for k in ([a.role] if a.role else ROLES):
        build(a.keys,k,a.quality)
