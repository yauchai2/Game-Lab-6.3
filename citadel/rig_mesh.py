"""CPU counterpart to the knight shader for Blender scale references.
Mesh colours here are display sRGB. Positions and poses share the original Z-up space.
"""
from pathlib import Path
from functools import lru_cache
import base64, json
import numpy as np

HERE=Path(__file__).resolve().parent
def data(path):
    return json.loads(path.read_text().partition('=')[2].strip().rstrip(';'))

def decode(raw,type='<f4'):
    return np.frombuffer(base64.b64decode(raw),type)

@lru_cache
def library():
    m=data(HERE.parent/'scene'/'knight.js')
    verts=decode(m['vertices']).reshape(-1,10)
    faces=decode(m['indices'],'<u4').reshape(-1,3)
    poses=decode(m['poses']).reshape(-1,m['stride'])
    return m['parts'],m['moves'],verts,faces,poses

def turn(x,y,theta):
    c,s=np.cos(theta),np.sin(theta)
    return c*x-s*y,c*y+s*x

def plume(coords,pose):
    scale,yaw,fold=pose[:,168:171].reshape(-1,3,1).transpose(1,0,2)
    x,y,z=coords[:,0]+.035,coords[:,1],coords[:,2]-.639
    u=np.clip(-x+.30*z,0,1)
    x,z=turn(x,z,np.radians(scale*(.27+.73*u)))
    x,y=turn(x,y,np.radians(-82*np.maximum(fold-.21,0)))
    return np.stack([x-.035,y+np.minimum(fold,.21)*u,z+.639+u*u*yaw],axis=2)

def cape(coords,pose):
    u,t=coords[:,0],coords[:,1]
    yaw,lift,time,twist,kick,oblique=pose[:,171:177].reshape(-1,6,1).transpose(1,0,2)
    hang=np.clip((53-lift)/39,0,1)
    a=np.radians(34+.76*lift+21*(1-t)**2)
    wave=np.sin(time-6*t)
    span=.354+.407*t-.042*t*t
    caught=.164*np.sin(3.14159*t)+.064*np.sin(6.28318*u+time-2*t)*t+.06*t*t*wave
    flutter=.07*np.sin(6.28318*u-.9+time-4*t)
    length=1.33+.018*np.cos(6.28318*u)-.051*u*u-.082*np.abs(u)**12
    x,y=turn(-(.171+length*np.sin(a)*t+caught-.1*u*u-.06*np.sin(6.28318*u)*t),
             span*u+twist*t**1.9,np.radians(yaw))
    z=.021-length*t*np.cos(a)+.072*wave*t**1.8+u*.049*t+(flutter+kick)*t*t
    a=oblique*np.exp(-14*t*t)
    x+=(.37*u-.066)*t*t*hang+(-.128-.165*np.maximum(-u,0))*a
    y+=(-.035*u)*t*t*hang+(.178+.113*np.maximum(-u,0))*a
    z+=(-.17-.28*u-.13*(1-u*u))*t*t*hang+(-.042-.049*np.maximum(-u,0))*a
    h=pose[:,162:163]
    z=np.where(h<1.38,np.maximum(.035-h,z),z)
    return np.stack([x,y,z],axis=2)

def plume_indices(v):
    return (v[:,9]==0)&(v[:,6]>.4)&(v[:,7]<.1)

def offsets(poses):
    return np.column_stack([poses[:,190],-poses[:,191]/.62,poses[:,189]/.79])*(3.43/256)

def deform(v,p):
    pts=v[:,:3].copy()
    red=plume_indices(v)
    fabric=v[:,9]==20
    if red.any():pts[red]=plume(pts[red],p[None,:])[0]
    if fabric.any():pts[fabric]=cape(pts[fabric],p[None,:])[0]
    return pts

def posed(p,verts,root=True):
    pt=deform(verts,p)
    joints=p[:168].reshape(21,8)[verts[:,9].astype(int)]
    pt[:,2]*=joints[:,3]
    xyz=joints[:,4:7]
    world=pt+2*np.cross(xyz,np.cross(xyz,pt)+joints[:,7:8]*pt)+joints[:,:3]
    if root:world+=offsets(p[None,:])[0]
    return world

def knight(id='A01',direction='SE',index=0):
    groups,moves,v,f,poses=library()
    p=poses[moves[id]['dirs'][direction]//poses.shape[1]+index]
    colors=np.clip(v[:,6:9],0,1)**(1/2.2)
    return posed(p,v),f,colors

def character(label):
    d=data(HERE/'figures.js')[label]
    raw=decode(d['vertices'],'u1').reshape(-1,14)
    coords=np.ascontiguousarray(raw[:,:6]).view('<i2').reshape(-1,3)/4096
    parts=raw[:,9]
    transform=np.asarray(d['poses'][0],np.float32).reshape(-1,3,4)
    verts=(transform[parts,:,:3]@coords[:,:,None])[:,:,0]+transform[parts,:,3]
    faces=decode(d['indices'],'<u2' if d['indexSize']==2 else '<u4').reshape(-1,3)
    colors=raw[:,10:13].astype('f4')/255.*(.27+.73*raw[:,13:14]/255.)
    return verts,faces,colors
