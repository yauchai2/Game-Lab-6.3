"""Optional static cast for import_world.py using the same pose library as the game.
Generate the input keys first with node atelier/poses.cjs <directory>.
"""
from pathlib import Path
import argparse, json
import numpy as np
from pack_rig import surface, ROLES
from fabric import posed, YAW


def member(keys, role, first, quality):
    data=np.fromfile(keys/(ROLES[role]+'.f32'),dtype='<f4').reshape(-1,196)
    pose=data[first:first+1]
    positions,colors,triangles=[],[],[]
    _,parts=surface(role,quality)
    offset=0
    for j,parent,_,_,p,n,c,f,wink in parts:
        # Convert the studio's +X camera heading to the game's south.
        vertices=np.einsum('ij,jk->ik',posed(parent,j,p,pose,wink)[0],YAW)
        positions.append(vertices)
        colors.append(c)
        triangles.append(f+offset)
        offset+=len(p)
    pts=np.concatenate(positions)
    pts[:,2]-=np.min(pts[:,2])
    assert np.all(np.isfinite(pts))
    print(role,offset,'vertices, height',round(np.max(pts[:,2]),3),flush=True)
    return pts.astype('<f4'),np.concatenate(triangles).astype('<i4'),np.concatenate(colors).astype('<f4')


def main():
    p=argparse.ArgumentParser()
    p.add_argument('keys',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('--quality',type=float,default=1.12)
    a=p.parse_args()
    library=json.loads((a.keys/'catalog.json').read_text())
    first=next(v['first'] for v in library['clips'] if v['code']=='A01' and v['d']=='S')
    values={}
    for role in ('knight','warrior','mage','ranger','assassin'):
        for label,data in zip(('vertices','faces','rgb'),member(a.keys,role,first,a.quality)):
            values[role+'_'+label]=data
    with a.output.open('xb') as stream:
        np.savez_compressed(stream,**values)


if __name__=='__main__':
    main()
