"""Editable Z-up figures on a shared stage. Run in a fresh Blender 5 process.
blender --background --factory-startup -P company.py -- /path/keys /path/file.blend
"""
import sys,argparse,json,math
from pathlib import Path
import bpy,numpy as np
from mathutils import Vector,Matrix,Euler
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
import studio

TITLE=dict(knight='星光騎士',warrior='熾焰戰士',mage='星月法師',ranger='翠綠遊俠',assassin='暮影刺客')
EXTRAS={21:'Blink',22:'Brow',23:'Grin',24:'Draw',25:'Arrow',28:'Plume',29:'Cape',30:'Crystal',31:'Fringe',32:'Scarf low',33:'Scarf high',34:'Tabard',35:'Elbow L',36:'Elbow R',37:'Knee L',38:'Knee R',39:'Armour L',40:'Armour R'}
GROUPS=['head','torso','grip.L','grip.R']+[s+'.'+d for d in 'LR' for s in ('boot','thigh','shin','upper_arm','forearm','elbow','hand','shoulder')]

class Tracks:
    def __init__(self,owner,label):
        clip=bpy.data.actions.new(label)
        slot=clip.slots.new(owner.id_type,owner.name)
        strip=clip.layers.new('Rig').strips.new(type='KEYFRAME')
        self.channels=strip.channelbag(slot,ensure=True)
        a=owner.animation_data_create()
        a.action=clip
        a.action_slot=slot
    def key(self,path,v):
        x=np.asarray(v,dtype='f4')
        if x.ndim==1:x=x[:,None]
        for i,values in enumerate(x.T):
            first=values[0]
            if np.max(np.abs(values-first))<1.e-6:
                indices=np.array([0])
            else:
                # Retain the first and last key of flat holds. Preserve every
                # authored moving key, including brief contacts between poses.
                changing=np.abs(np.diff(values))>2.e-7
                indices=np.where(np.r_[True,changing]|np.r_[changing,True])[0]
            curve=self.channels.fcurves.new(path,index=i)
            pts=curve.keyframe_points;pts.add(len(indices))
            co=np.column_stack([indices+1,values[indices]]).astype('f4')
            pts.foreach_set('co',co.ravel())
            pts.foreach_set('interpolation',np.ones(len(indices),dtype='i4'))
            curve.update()


def armature(scene,collection,d,role,objects):
    label=TITLE[role]
    arm=studio.new('Rig • '+label,bpy.data.armatures.new(label),collection)
    arm['role']=role
    bpy.context.view_layer.objects.active=arm
    arm.select_set(True)
    # A continuous sleeve can use the proximal bone and corrective shapes.
    # Keep the distal targets too for attachment points and re-animation.
    bones=range(len(GROUPS))
    bpy.ops.object.mode_set(mode='EDIT')
    eb=arm.data.edit_bones
    root=eb.new('all')
    root.head=(0,0,0);root.tail=(0,.29,0)
    root.use_deform=False
    pos=d['head'];axes=d['axes'];stretch=d['stretch']
    for j in bones:
        b=eb.new(GROUPS[j])
        b.head=Vector(pos[j])
        width=.26 if j in [2,3] else .19 if j in (4,9,10,11,12,17,18,19) else .36
        if j==0:width=.563
        if j==1:width=.681
        b.tail=b.head+Vector(axes[j,:,1])*float(width*stretch[j,0])
        b.align_roll(Vector(axes[j,:,2]));b.parent=root
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.select_set(False)
    arm.show_in_front=False
    arm.data.display_type='OCTAHEDRAL'
    arm.data.show_names=False
    handles=Tracks(arm,'Starfall · '+label+' / 397')
    handles.key('location',d['offset'])
    data={k:d[k] for k in ['location','quat','scale']}
    for j in bones:
        p=arm.pose.bones[GROUPS[j]]
        p.rotation_mode='QUATERNION'
        assert np.allclose(np.array(p.bone.matrix_local.to_3x3()),axes[j],atol=2.e-4),GROUPS[j]
        for a,b in [('location','location'),('rotation_quaternion','quat'),('scale','scale')]:
            handles.key(p.path_from_id(a),data[b][:,j,:])
    return arm


def character(scene,keys,role,num,y):
    label=f'{num:02} • '+TITLE[role]
    collection=bpy.data.collections.new(label)
    scene.collection.children.link(collection)
    d=np.load(keys/(role+'-rig.npz'))
    objects=json.loads(str(d['objects']))
    root=studio.new('Stage • '+label,None,collection)
    root.empty_display_type='PLAIN_AXES';root.empty_display_size=.33
    root.location.y=y
    root['role']=role
    arm=armature(scene,collection,d,role,objects)
    arm.parent=root
    material=studio.create_paint(label+' · Pigment',.042 if role=='assassin' else .121,.692 if role=='assassin' else .58)
    for v in objects:
        j=v['j'];b=v['bone']
        names=v['labels']
        name=f'{role} • {j:02} '+EXTRAS.get(j,names[0][2])
        s=f'g{j}_'
        xyz=d[s+'xyz']
        mesh=studio.model(name,xyz,d[s+'normal'],d[s+'color'],d[s+'tri'],collection,material)
        mesh.parent=arm
        mesh['role']=role;mesh['channel']=j
        group=mesh.vertex_groups.new(name=GROUPS[b])
        group.add(list(range(len(xyz))),1.,'REPLACE')
        for first,n,title,prop in names:
            key='· '+title
            mask=mesh.vertex_groups.get(key) or mesh.vertex_groups.new(name=key)
            mask.add(list(range(first,first+n)),1.,'REPLACE')
        mesh.vertex_groups.active_index=0
        if v['shapes']:
            mesh.shape_key_add(name='Basis',from_mix=False)
            tracks=Tracks(mesh.data.shape_keys,label+' · '+EXTRAS[j])
            basis=d[s+'key'];weights=d[s+'values']
            for k,delta in enumerate(basis):
                key=mesh.shape_key_add(name=EXTRAS[j]+(f' {k+1:02}' if len(basis)>1 else ''),from_mix=False)
                key.slider_min=-1;key.slider_max=1
                key.data.foreach_set('co',np.asarray(xyz+delta,dtype='f').ravel())
                tracks.key(key.path_from_id('value'),weights[:,k])
        skin=mesh.modifiers.new('Rig · '+label,'ARMATURE')
        skin.object=arm
        skin.use_vertex_groups=True
        skin.use_bone_envelopes=False
    print('Bound',role,len(objects),flush=True)
    return root,arm


def timeline(scene,catalog):
    table=bpy.data.texts.new('02 • Clips | 方向及幀數')
    table.write('動作　方向　起點　終點　事件幀\n')
    msg=bpy.data.texts.new('01 • Guide | 星耀冒險隊')
    msg.write('星耀冒險隊　／　星環城\n\n')
    msg.write('五個角色在同一條 20 fps 時間軸。第 1 幀為五張白底圖的招牌姿勢。\n')
    msg.write('每個標記是該動作的第一個方向。各方向起訖幀可查閱 02 • Clips。\n')
    msg.write('Rig 為部位控制，Stage 空物件控制整體位置。以獨立形態鍵編輯眼皮、帽羽及布料。\n')
    msg.write('網格以色彩屬性 Pigment 上色，材質預覽可見。\n\n')
    seen=set()
    for c in catalog['clips']:
        first=c['first']+1
        label=f"{c['code']}  {c['name']}"
        if c['code'] not in seen:
            seen.add(c['code'])
            scene.timeline_markers.new(label,frame=first)
            msg.write(f'{first:4d}  {label}\n')
        cues=', '.join(f"{first+int(k)} {v}" for k,v in c['labels'].items())
        table.write(f"{label}  {c['d']}  {first}  {first+c['n']-1}  {cues}\n")
    scene.frame_start=1
    scene.frame_end=catalog['frames']
    scene.render.fps=catalog['rate']
    scene.frame_set(1)
    scene.sync_mode='FRAME_DROP'

def stage(scene):
    scene.render.resolution_x=3200
    scene.render.resolution_y=1096
    scene.render.resolution_percentage=100
    scene.render.film_transparent=False
    cam=scene.camera
    cam.location=(16,.105,2.53)
    cam.rotation_euler=(Vector((0,.105,1.895))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=15.32
    for ob in scene.objects:
        if ob.type=='LIGHT':
            ob.location*=2.1;ob.location.z+=1.88
            ob.data.size*=2.16;ob.data.energy*=4.9
    tree=scene.world.node_tree
    bg=next(v for v in tree.nodes if v.type=='BACKGROUND' and v.inputs[1].default_value>1)
    bg.inputs[0].default_value=(*studio.rgb('ffb474'),1)
    bg.inputs[1].default_value=2.**.378
    # Grounded, oval foot shadows. No flat artwork or background sheets.
    stage=bpy.data.collections.new('07 • Footlights')
    scene.collection.children.link(stage)
    for j,y in enumerate(layout):
        c=bpy.data.meshes.new('Ground tone')
        n=80
        c.from_pydata([(0.,0.,-.007)]+[(.087*math.cos(2*math.pi*k/n),(.974 if j!=4 else 1.179)*math.sin(2*math.pi*k/n),-.007) for k in range(n)],[],[(0,1+k,1+(k+1)%n) for k in range(n)])
        obj=studio.new('Warm shadow '+str(j+1),c,stage)
        # Put the drawn shadow behind the rearmost stride along the view ray.
        obj.location=(-1.75,y,.001-1.75*(2.53-1.895)/16)
        obj.rotation_euler.y=math.pi*.5
        obj.visible_shadow=False
        obj.visible_diffuse=False
        obj.visible_glossy=False
        if j==0:
            m=bpy.data.materials.new('Umber')
            m.use_nodes=True
            graph=m.node_tree
            tone=graph.nodes.new('ShaderNodeEmission')
            tone.inputs[0].default_value=(*studio.rgb('d48a58'),1)
            tone.inputs[1].default_value=2**.378
            graph.links.new(tone.outputs[0],next(v for v in graph.nodes if v.type=='OUTPUT_MATERIAL').inputs[0])
        c.materials.append(m)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active;sp.overlay.show_overlays=False
            sp.shading.type='SOLID';sp.shading.light='STUDIO';sp.shading.color_type='VERTEX'
            sp.shading.show_cavity=True;sp.shading.cavity_type='WORLD'
            sp.region_3d.view_perspective='CAMERA'
            sp.region_3d.view_camera_zoom=14


layout=[-5.68,-2.79,.071,2.977,5.737]
def solo(group,keys,role,num,y,catalog):
    data=np.load(keys/(role+'-rig.npz'))
    s=bpy.data.scenes.new(f'{num:02} • '+TITLE[role])
    s.collection.children.link(group)
    px=float(data['px'])
    rig=studio.studio(s,px,84,100)
    focus=Vector((0,y+(512.-data['center'][1])/px,(float(data['base'])-768.)/px))
    for obj in rig.objects:
        obj.location+=focus
    # Each portrait scene reuses the actor, with a matching lens and its own lights.
    s.render.fps=20;s.frame_end=catalog['frames'];s.frame_start=1
    s.sync_mode='FRAME_DROP'
    marked=set()
    for c in catalog['clips']:
        if c['code'] not in marked:
            marked.add(c['code'])
            s.timeline_markers.new(c['code']+'  '+c['name'],frame=c['first']+1)
    s.frame_set(1)
    return s

def main():
    parse=argparse.ArgumentParser()
    parse.add_argument('keys',type=Path)
    parse.add_argument('file',type=Path)
    args=parse.parse_args(sys.argv[sys.argv.index('--')+1:])
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError('Use a fresh background Blender session with --factory-startup')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.use_global_undo=False
    scene=bpy.context.scene
    scene.name='Starfall • 星耀冒險隊'
    studio.studio(scene,360,64,100)
    catalog=json.loads((args.keys/'catalog.json').read_text())
    for j,role in enumerate(TITLE):
        root,arm=character(scene,args.keys,role,j+1,layout[j])
        solo(root.users_collection[0],args.keys,role,j+1,layout[j],catalog)
    timeline(scene,catalog)
    stage(scene)
    bpy.context.view_layer.update()
    args.file.parent.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.file.resolve()),compress=True)
    print('COMPANY',len(bpy.data.actions),len(scene.objects),scene.frame_end)


if __name__=='__main__':main()

