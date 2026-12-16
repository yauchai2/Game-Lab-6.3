"""Compare world coordinates from the reopened Blender file to the original mesh shader for every frame."""
from pathlib import Path
import sys
import bpy
import numpy as np
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build_actions import SIZE,schedule
import rig_mesh

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
proof=Path(args[0]) if args else None
if proof:proof.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
names,moves,v,faces,poses=rig_mesh.library()
timeline,order=schedule(moves)
assert scene.frame_end==len(order) and scene.render.fps==20
assert len(scene.timeline_markers)==len(timeline)==397
assert len(scene.objects['Star Knight'].pose.bones)==len(names)==21
selected={1:'A01-SE'}
for a,b,code,d,m in timeline:
    assert scene.timeline_markers.get(f"{code} {d} · {m['name']}").frame==a
    if (code,d) in [('A04','NE'),('D01','E'),('E07','SE'),('H05','SE')]:
        selected[(a+b)//2]=code+'-'+d
scratch=np.empty((len(v),3),'f4')
parts=[(scene.objects[name],np.where(v[:,9]==i)[0]) for i,name in enumerate(names)]
buffers=[np.empty((len(ids),3),np.float32) for part,ids in parts]
max_err=0.
for frame,sample in enumerate(order,1):
    scene.frame_set(frame)
    graph=bpy.context.evaluated_depsgraph_get()
    for (obj,ids),temp in zip(parts,buffers):
        piece=obj.evaluated_get(graph)
        piece.data.vertices.foreach_get('co',temp.ravel())
        mat=np.array(piece.matrix_world,dtype='f4')
        scratch[ids]=np.einsum('nj,ij->ni',temp,mat[:3,:3])+mat[:3,3]
    expected=rig_mesh.posed(poses[sample],v)*SIZE
    err=float(np.max(np.abs(expected-scratch)))
    assert err<.00012,(frame,err)
    max_err=max(max_err,err)
    if proof and frame in selected:
        out=proof/(selected[frame]+'.png')
        if out.exists():raise FileExistsError(out)
        scene.render.filepath=str(out.resolve())
        scene.render.resolution_percentage=55
        bpy.ops.render.render(write_still=True)
    if frame%500==0:print('Checked',frame,'max error',max_err,flush=True)
print('PASS',len(order),'poses ×',len(v),'vertices. Max XYZ component error',max_err,'m',flush=True)

