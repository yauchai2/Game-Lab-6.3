"""Run with Blender -b Five-Realms.blend --python-exit-code 3 -P verify_world.py.
Optionally add -- /new/directory to render 6 proof views to new files.
"""
from pathlib import Path
import bpy,sys,math
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
root=Path(argv[0]) if argv else None
chapters=sorted(bpy.data.scenes,key=lambda sc:sc.name)
assert len(chapters)==7 and chapters[0].name.startswith('00')
shelf=chapters[-1]
total=0
for scene in chapters[:-1]:
    bpy.context.window.scene=scene
    area=bpy.context.evaluated_depsgraph_get()
    cams=[o for o in scene.objects if o.type=='CAMERA']
    grids=[o for o in scene.objects if o.get('grid_m')]
    assert len(cams)==6 and len(grids)==1 and scene.camera.data.ortho_scale>19.79
    grid=grids[0]
    assert len(grid.data.vertices)==(round(200/scene['grid_m'])+1)*(round(180/scene['grid_m'])+1)
    town=scene.name.startswith('00')
    assert len([o for o in scene.objects if o.type=='CURVE'])==(0 if town else 18)
    assert len([o for o in scene.objects if 'radius_m' in o])==(13 if town else 19)
    if town:
        parts=[o.get('part','') for o in scene.objects]
        assert parts.count('landmarkSkiff')==4 and parts.count('letter')==5
        assert sum(k.startswith('souvenir') for k in parts)==5
        assert any(o.name.endswith('旅裝店') and o.type=='MESH' for o in scene.objects)
    assert all(o.data.color_attributes.get('Paint') for o in scene.objects if o.type=='MESH' and not o.modifiers)
    live=[o for o in scene.objects if o.modifiers]
    assert all(o.modifiers[0].type=='NODES' and o.modifiers[0].node_group for o in live)
    count=len([o for o in scene.objects if 'index' in o])+sum(o['copies'] for o in live)
    assert count==scene['instances'],(scene.name,count,scene['instances'])
    for o in live:
        linked=next(n for n in o.modifiers[0].node_group.nodes if n.type=='OBJECT_INFO').inputs['Object'].default_value
        assert linked and linked.name in shelf.objects
        eval_obj=o.evaluated_get(area)
        assert math.isfinite(sum(eval_obj.dimensions))
    total+=count
    print(scene.name,'pass',len(live),'scatter sets,',count,'instances,',len(cams),'cameras,',scene['bridges'],'bridges',flush=True)
    if root:
        root.mkdir(exist_ok=True,parents=True)
        out=root/('World-'+scene.name[:2]+'.png')
        if out.exists():raise FileExistsError(out)
        scene.render.filepath=str(out)
        scene.render.resolution_percentage=65
        bpy.ops.render.render(write_still=True)
print('PASS',total,'placements and',len([o for o in shelf.objects if o.type=='MESH']),'modules',flush=True)

