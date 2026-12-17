"""Build the editable Z-up hero from its game geometry and poses. Blender 5."""
import sys
from pathlib import Path
import bpy
import numpy as np

sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
import import_world as layout
import rig_mesh

SIZE=.816
TOL=2e-5
DIRECTIONS=['SE','S','SW','W','NW','N','NE','E']

def schedule(moves):
    """Order clips by action, then facing. Preserve the original sample index."""
    timing=[]
    order=[]
    for code,m in sorted(moves.items()):
        for d in DIRECTIONS:
            if d not in m['dirs']:continue
            start=m['dirs'][d]//192
            timing.append((len(order)+1,len(order)+m['n'],code,d,m))
            order.extend(range(start,start+m['n']))
    assert sorted(order)==list(range(5228))
    return timing,order

def build_arm(col,names):
    arm=layout.obj(col,'Star Knight',bpy.data.armatures.new('FARBOUND'))
    bpy.context.view_layer.objects.active=arm
    arm.select_set(True)
    arm.scale=(SIZE,)*3
    bpy.ops.object.mode_set(mode='EDIT')
    for name in names:
        bone=arm.data.edit_bones.new(name)
        bone.head=(0.,0.,0.)
        bone.tail=(0.,.25,0.)
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.data.display_type='OCTAHEDRAL'
    arm.show_in_front=True
    return arm

def curves(owner,kind,name):
    clip=bpy.data.actions.new(name)
    slot=clip.slots.new(kind,owner.name)
    strip=clip.layers.new('Keys').strips.new(type='KEYFRAME')
    channels=strip.channelbag(slot,ensure=True)
    anim=owner.animation_data_create()
    anim.action=clip
    anim.action_slot=slot
    def set_key(path,values):
        for i,values_i in enumerate(values.T):
            times=np.arange(1,len(values_i)+1,dtype='f4')
            # Constant tracks need one key. Keep all changing channels editable.
            if np.ptp(values_i)<1e-7:times,values_i=times[:1],values_i[:1]
            curve=channels.fcurves.new(path,index=i)
            curve.keyframe_points.add(len(times))
            curve.keyframe_points.foreach_set('co',np.column_stack((times,values_i)).astype('f4').ravel())
            curve.keyframe_points.foreach_set('interpolation',np.ones(len(times),dtype='i4'))
            curve.update()
    return set_key

def animate(arm,names,poses):
    keys=curves(arm,'OBJECT','01 · Knight  /  動作')
    keys('location',rig_mesh.offsets(poses)*SIZE)
    for i,name in enumerate(names):
        bone=arm.pose.bones[name]
        bone.rotation_mode='QUATERNION'
        v=poses[:,8*i:8*i+8]
        q=v[:,[7,4,5,6]].copy()
        # Keep the equivalent quaternions on the same hemisphere.
        sign=np.where(np.sum(q[1:]*q[:-1],axis=1)<0.,-1.,1.)
        q[1:]*=np.cumprod(sign)[:,None]
        scale=np.ones_like(v[:,:3])
        scale[:,2]=v[:,3]
        keys(bone.path_from_id('location'),v[:,:3])
        keys(bone.path_from_id('scale'),scale)
        keys(bone.path_from_id('rotation_quaternion'),q)

def reduction(xyz,poses,cloth):
    """Pivoted orthogonal basis over all unique fabric states including floor clipping."""
    inputs=np.c_[np.minimum(1.38,poses[:,162]),poses[:,171:177]] if cloth else poses[:,168:171]
    _,hit,mapping=np.unique(inputs,axis=0,return_index=True,return_inverse=True)
    func=rig_mesh.cape if cloth else rig_mesh.plume
    original=func(xyz,poses[0:1])[0]
    delta=(func(xyz,poses[hit])-original).reshape(len(hit),-1)
    residual=delta.copy()
    basis=[]
    for _ in range(128):
        err=np.max(np.abs(residual),axis=1)
        index=err.argmax()
        if err[index]<TOL:break
        edge=residual[index].copy()
        for b in basis:edge-=np.dot(edge,b)*b
        edge/=np.linalg.norm(edge)
        basis.append(edge)
        residual-=np.outer(np.einsum('ij,j->i',residual,edge),edge)
    axes=np.stack(basis)
    weights=np.einsum('ij,kj->ik',delta,axes)
    error=float(np.max(np.abs(np.einsum('ij,jk->ik',weights,axes)-delta)))
    if not error<4*TOL:raise ValueError(('Shape fitting',error))
    print('Cloth' if cloth else 'Plume',len(hit),'unique deformations',len(axes),'shape keys, error',error,flush=True)
    norm=np.max(np.abs(weights),axis=0)
    return axes.reshape(len(axes),-1,3)*norm[:,None,None],(weights/norm)[mapping.ravel()],error

def shape_keys(piece,v,base,poses,index):
    cloth=index==20
    mask=np.ones(len(v),bool) if cloth else rig_mesh.plume_indices(v)
    axes,weights,err=reduction(v[mask,:3],poses,cloth)
    piece['max_local_error']=err
    tag='03 · Cape  /  披風' if cloth else '02 · Plume  /  盔羽'
    piece.shape_key_add(name='Rest',from_mix=False)
    keys=curves(piece.data.shape_keys,'KEY',tag)
    for j,axis in enumerate(axes):
        block=piece.shape_key_add(name=('Fold ' if cloth else 'Tuft ')+str(j+1).zfill(2),from_mix=False)
        block.slider_min=-1.02
        block.slider_max=1.02
        form=base.copy()
        form[mask]+=axis
        block.data.foreach_set('co',np.ascontiguousarray(form,'f4').ravel())
        keys(block.path_from_id('value'),weights[:,j:j+1])

def hero(col,arm,names,v,f,poses):
    joint=v[:,9].astype(int)
    assert np.all(joint[f]==joint[f[:,0:1]])
    vid=np.zeros(len(v),int)
    for index,name in enumerate(names):
        mask=joint==index
        part=v[mask]
        vid[mask]=np.arange(len(part))
        local=vid[f[mask[f[:,0]]]]
        base=rig_mesh.deform(part,poses[0])
        color=np.clip(part[:,6:9],0,1)**(1/2.2)
        mesh=layout.surface(name,base,local,color,True)
        piece=layout.obj(col,name,mesh)
        piece.parent=arm
        piece.parent_type='BONE'
        piece.parent_bone=name
        piece.location=(0.,-.25,0.)
        piece['id']=index
        if index in (0,20):shape_keys(piece,part,base,poses,index)

def build(output):
    if output.exists():raise FileExistsError(output)
    if bpy.data.filepath or not bpy.app.background:
        raise RuntimeError('Start Blender in factory background mode')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    names,moves,v,f,p=rig_mesh.library()
    timing,order=schedule(moves)
    poses=p[order]
    scene=bpy.context.scene
    scene.name='Knight  /  FARBOUND'
    scene.render.fps=20
    scene.frame_start=1
    scene.frame_end=len(poses)
    scene['clips']=len(timing)
    scene['moves']=len(moves)
    listing=bpy.data.texts.new('01 · 動作索引')
    listing.write('起格\t尾格\t動作\t方向\t名稱\t循環\t事件格\n')
    for a,b,code,d,m in timing:
        scene.timeline_markers.new(f"{code} {d} · {m['name']}",frame=a)
        labels='  '.join(f"{a+int(i)} {desc}" for i,desc in m.get('labels',{}).items())
        listing.write(f"{a}\t{b}\t{code}\t{d}\t{m['name']}\t{'✓' if m['loop'] else '–'}\t{labels}\n")
    layout.pigment=layout.material()
    cast=layout.group(scene.collection,'Knight  /  騎士')
    studio=layout.group(scene.collection,'Studio  /  攝影棚')
    layout.presentation(scene,'Hero',studio,(.81,.66,.46))
    scene.render.resolution_x=1080
    scene.render.resolution_y=1080
    scene.camera=layout.cam(scene,studio,'38° · 遊戲視角',(0,0,1.28),5.1)
    layout.cam(scene,studio,'18° · 近地',(0,0,1.4),5.1,18)
    layout.cam(scene,studio,'38° · 全動作',(0,0,1.66),8.7)
    layout.cam(scene,studio,'90° · 俯視',(0,0,1.35),7.8,90)
    arm=build_arm(cast,names)
    animate(arm,names,poses)
    hero(cast,arm,names,v,f,poses)
    scene.frame_set(1)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                layout.display(view.shading)
                view.overlay.show_overlays=False
                view.region_3d.view_perspective='CAMERA'
                view.region_3d.view_camera_zoom=0
                view.region_3d.view_location=(0.,0.,1.2)
                view.region_3d.view_distance=6
            elif area.type=='TEXT_EDITOR':
                area.spaces.active.text=listing
    doc=bpy.data.texts.new('00 · 閱讀我')
    doc.write("""時間軸共 5,228 格，20 fps。64 個動作依編號及朝向排列，共 397 個片段。標記是各段第一格。
請在文字編輯器中開啟「01 · 動作索引」。選擇起格至尾格的預覽範圍可循環個別片段。段與段之間會換方向或動作。
姿勢使用 21 根獨立的骨骼，對應遊戲剛體關節。開啟覆蓋圖示可在姿勢模式編輯。頭盔紅羽及披風使用相對形態鍵，已對齊同一時間軸。
預設鏡頭是遊戲 38° 俯視近景。翻滾及跳躍範圍較大，可切換至「38° · 全動作」。外觀採用頂點色，實際光影特效以遊戲為準。
此檔供動作拆解．存檔不會覆寫遊戲內模型。模型及姿勢來源為 scene/knight.js。""")
    output.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output.resolve()),compress=True)
    print('Wrote',output,len(timing),'clips',len(order),'frames',flush=True)

if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]))

