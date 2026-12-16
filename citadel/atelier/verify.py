"""Open the saved company, check sampled skinned vertices and optionally render."""
import sys,argparse,json
from pathlib import Path
import bpy,numpy as np
from mathutils import Vector

def verify(keys,scene):
    catalog=json.loads((keys/'catalog.json').read_text())
    arms=[o for o in scene.objects if o.type=='ARMATURE']
    assert len(arms)==5 and len(scene.timeline_markers)==64
    assert scene.frame_end==catalog['frames'] and scene.render.fps==catalog['rate']
    assert len(bpy.data.scenes)==6
    for solo in bpy.data.scenes:
        if solo==scene: continue
        assert solo.camera and solo.camera.data.type=='ORTHO'
        assert len([o for o in solo.objects if o.type=='ARMATURE'])==1
        assert solo.render.resolution_y==1536 and solo.render.resolution_x==1024
        assert solo.frame_end==catalog['frames']
    refs={}
    witnesses=[]
    for arm in arms:
        role=arm['role']
        d=np.load(keys/(role+'-rig.npz'))
        for group in json.loads(str(d['objects'])):
            stem=f"g{group['j']}_"
            refs[role,group['j']]=(d[stem+'witness'],d[stem+'compare'])
        witnesses=list(d['witnesses'])
        assert arm.animation_data.action and len(arm.data.bones)==21
    worst={}
    count=0
    for index,t in enumerate(witnesses):
        scene.frame_set(int(t+1))
        deps=bpy.context.evaluated_depsgraph_get()
        for obj in scene.objects:
            if obj.type!='MESH' or 'channel' not in obj:continue
            role=obj['role'];j=obj['channel']
            ids,expected=refs[role,j]
            evaluated=obj.evaluated_get(deps)
            matrix=evaluated.matrix_world
            stage=obj.parent.parent.matrix_world.translation
            pt=np.array([matrix@evaluated.data.vertices[v].co-stage for v in ids])
            delta=float(np.max(np.abs(expected[index]-pt)))
            count+=len(ids)
            assert np.isfinite(delta)
            if delta>worst.get(role,(-1,0,0))[0]:
                worst[role]=(delta,j,t)
    scene.frame_set(1)
    print('Verified',count,'vertex samples across',len(arms),'armatures',flush=True)
    for k,v in worst.items():print('Maximum absolute distance',k,*v,flush=True)
    assert max(v[0] for v in worst.values())<.017


def main():
    p=argparse.ArgumentParser()
    p.add_argument('keys',type=Path)
    p.add_argument('scene',type=Path)
    p.add_argument('--image',type=Path)
    p.add_argument('--frame',type=int,default=1)
    p.add_argument('--device',default='CPU')
    p.add_argument('--samples',type=int,default=20)
    p.add_argument('--size',type=int,default=50)
    a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    assert bpy.app.background and not bpy.data.filepath
    bpy.ops.wm.open_mainfile(filepath=str(a.scene.resolve()),load_ui=False)
    scene=bpy.context.scene
    verify(a.keys,scene)
    if a.image:
        scene.frame_set(a.frame)
        scene.render.resolution_percentage=a.size
        scene.cycles.samples=a.samples
        if a.device!='CPU':
            pref=bpy.context.preferences.addons['cycles'].preferences
            pref.compute_device_type=a.device;pref.get_devices_for_type(a.device)
            for dev in pref.devices:dev.use=dev.type==a.device
            scene.cycles.device='GPU'
        scene.render.filepath=str(a.image.resolve())
        bpy.ops.render.render(write_still=True)
if __name__=='__main__':main()

