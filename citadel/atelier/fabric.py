"""Live vertex-shader deformations expressed in rig-local metres.
Used to bake editable shape keys and independently check posed surfaces.
"""
import numpy as np
from scipy.spatial.transform import Rotation
from sculpt import rot,P
from flex import PARENTS,flexion

YAW=rot(0,0,P*.5)   # On stage, game south faces the X camera.


def soft(a,b,x):
    f=np.clip((x-a)/(b-a),0.,1.)
    return f*f*(3.-2.*f)


def mx(a):return Rotation.from_quat(np.asarray(a).reshape(-1,4)).as_matrix().reshape(*a.shape[:-1],3,3)
def xyz(r,p):return np.einsum('...ij,...j->...i',r,p)
def deformation(j,pts,keys,wink=None):
    # All rows of keys affect the same set of vertices, without dependence
    # between frames. The batch size can be kept small during a full bake.
    if j in PARENTS:
        start=PARENTS[j]*8
        inv=mx(keys[:,start+4:start+8]).transpose(0,2,1)
        direction=xyz(inv,mx(keys[:,start+12:start+16])[:,:,2])
        return flexion(j,pts,keys[:,start+3,None],keys[:,start+11,None],direction)
    x,y,z=pts.T
    c=keys[:,168:177].T[:,:,None]
    t=c[5]
    run=np.clip((c[4]-7)/51,0.,1.)
    eye,brow,pull,show=keys[:,192:196].T[:,:,None]
    x0,y0,z0=(np.zeros((len(keys),len(pts)),dtype='f') for _ in range(3))
    if j==21:return wink[None]*eye[:,:,None]
    if j==22:z0=brow*(abs(y)-.31)*.048+eye*.005
    if j==23:z0=brow*.038*(.1-abs(y))
    if j in (24,26,27):
        edge=abs(y)/.749 if j==27 else abs(z)/.807 if j==26 else abs(z-.075)/.955
        x0=-pull*np.maximum(1-edge,0)
    if j==25:return pts[None]*(show[:,:,None]-1)
    if j==28:
        w=soft(.52,1.24,z)
        a=w*(.03*np.sin(t)+np.radians(c[0])*.49)
        sn,cs=np.sin(a),np.cos(a)
        x0=x*(cs-1)-(z-.52)*sn
        z0=(z-.52)*(cs-1)+x*sn+w*(c[1]*.31+.02*np.sin(t+w))
        y0=w*np.clip(c[2],-.5,.5)*.16
    if j==29:
        v=np.clip((.94-z)/1.31,0,1)
        u=v*v
        z0=u*(.39*run+c[7]*.42+(.049+.078*run)*np.sin(t-3.4*v+y*.89))
        x0=-u*(.304*run+(.054+.071*run)*np.cos(t-2.64*v+y*1.78))
        y0=u*(c[6]*.575+run*.19+.072*np.sin(t))
        up=mx(keys[:,12:16])[:,2,:]
        world_z=(x+x0)*up[:,0,None]+(y+y0)*up[:,1,None]+(z+z0)*up[:,2,None]+keys[:,10,None]
        push=np.maximum(0,.028-world_z)
        x0+=push*up[:,0,None]
        y0+=push*up[:,1,None]
        z0+=push*up[:,2,None]
    if j==30:
        x0[:]=.026*np.sin(t)
        y0[:]=.009*np.sin(2*t)
    if j==31:z0=soft(.29,.85,np.hypot(y,z))*(.005+.019*run)*np.sin(t+2.4*y)
    if j in (32,33):
        w=soft(.29,1.57,y)
        a=t-3.75*w+(j-32)*1.128
        z0=w*(.175*run+(.084+.071*run)*np.sin(a))
        x0=-w*(.5*run+.113*np.cos(a))
        y0=w*(.113*c[6]+.05*np.sin(a-1.5))
    if j==34:
        undo=mx(keys[:,12:16]).transpose((0,2,1))
        r=np.hypot(x,y)
        for side,at in ((y<0,112),(y>=0,48)):
            k=xyz(undo,keys[:,at:at+3]-keys[:,8:11])
            ext=np.clip(np.linalg.norm(k[:,:2],axis=1)[:,None]+.25-r,0,.275)
            kick=k[:,2,None]
            lift=ext*soft(.065,.736,kick+.532)*(1-soft(.10,.37,abs(kick-z)))*soft(.14,.55,r)
            lift*=side/np.maximum(np.hypot(x+.0001,y+.0001),.00001)
            x0+=(x+.0001)*lift
            y0+=(y+.0001)*lift
    return np.stack((x0,y0,z0),axis=-1)


def root_offsets(keys):
    return np.stack([keys[:,190],-keys[:,191]/.62,keys[:,189]/.79],axis=1)*(3.43/256)


def posed(parent,j,pts,keys,wink=None):
    poses=keys[:,:168].reshape(-1,21,8)
    group=poses[:,parent]
    p=pts[None]+deformation(j,pts,keys,wink)
    p[...,2]*=group[:,3,None]
    world=xyz(mx(group[:,4:])[:,None],p)+group[:,None,:3]+root_offsets(keys)[:,None]
    return xyz(YAW,world)

