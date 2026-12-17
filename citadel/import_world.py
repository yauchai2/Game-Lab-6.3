"""Assemble native Blender scenes directly from survey.cjs, with no intermediate files.
Use a factory-startup Blender in background mode. The destination must be new.
"""
import sys, json, subprocess, base64, math, argparse, shutil, time
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector, Euler
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
import rig_mesh

def getargs():
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    parser.add_argument('--chapter', type=int, choices=range(1,6))
    parser.add_argument('--step', default=1, type=int, choices=(1,2,4))
    parser.add_argument('--node', default=shutil.which('node'))
    parser.add_argument('--proof', type=Path)
    parser.add_argument('--party',type=Path,help='Optional static characters from atelier/party.py')
    return parser.parse_args(sys.argv[sys.argv.index('--')+1:])

def array(raw, dim=3, dtype='<f4'):
    return np.frombuffer(base64.b64decode(raw),dtype=dtype).reshape((-1,dim))

def material():
    m=bpy.data.materials.new('Palette | 五境色票')
    if not m.node_tree:m.use_nodes=True
    nt=m.node_tree
    node=nt.nodes.new('ShaderNodeVertexColor')
    node.layer_name='Paint'
    node.location=(-260,320)
    paint=nt.nodes.get('Principled BSDF')
    nt.links.new(node.outputs['Color'],paint.inputs['Base Color'])
    paint.inputs['Roughness'].default_value=.67
    return m

def surface(name, positions, faces, rgb, rounded=False):
    geo=bpy.data.meshes.new(name)
    geo.vertices.add(len(positions))
    geo.vertices.foreach_set('co',np.ascontiguousarray(positions,dtype=np.float32).ravel())
    count=faces.shape[1]
    geo.loops.add(faces.size)
    geo.loops.foreach_set('vertex_index',np.ascontiguousarray(faces,dtype=np.int32).ravel())
    geo.polygons.add(len(faces))
    geo.polygons.foreach_set('loop_start',np.arange(len(faces),dtype=np.int32)*count)
    geo.update()
    if rounded:
        geo.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=np.bool_))
    layer=geo.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
    colors=np.ones((len(positions),4),dtype='f4')
    colors[:,:3]=np.clip(rgb[:,:3],0,1)
    layer.data.foreach_set('color_srgb',colors.ravel())
    geo.color_attributes.active_color=layer
    geo.materials.append(pigment)
    return geo

def mesh_piece(label,g):
    v=array(g['points'])
    pt=np.column_stack((v[:,0],-v[:,2],v[:,1]))
    ink=array(g['colors'],4)
    faces=array(g['triangles'],3,'<i4')
    shape=surface(label,pt,faces,ink,True)
    weight=shape.attributes.new('Wind',type='FLOAT',domain='POINT')
    weight.data.foreach_set('value',np.ascontiguousarray(ink[:,3]))
    return shape

def obj(col,name,geo,xyz=(0,0,0)):
    item=bpy.data.objects.new(name,geo)
    col.objects.link(item)
    item.location=xyz
    return item

def group(parent,name):
    col=bpy.data.collections.new(name)
    parent.children.link(col)
    return col

def terrain(data,col,tag):
    w,h=data['cols'],data['rows']
    pts=array(data['positions'])
    a=np.arange(w*h,dtype=np.int32).reshape(h,w)[:-1,:-1].ravel()
    quads=np.column_stack((a,a+w,a+w+1,a+1))
    colors=array(data['colors'],4,'u1')/255.
    land=surface(tag+' | Ground',pts,quads,colors,True)
    ground=obj(col,tag+' 地面 · '+str(data['resolution'])+' m',land)
    ground['grid_m']=data['resolution']
    mask=array(data['mask'],1,'u1').ravel()
    blocks=quads[np.any(mask[quads]!=0,axis=1)]
    if len(blocks):
        ids,local=np.unique(blocks.ravel(),return_inverse=True)
        stream=pts[ids].copy()
        stream[:,2]=array(data['wave'],1).ravel()[ids]
        ink=array(data['aqua'],4,'u1')[ids].copy()/255.
        water=surface(tag+' | Water',stream,local.reshape(-1,4),ink,True)
        obj(col,tag+' 水面',water)

def array_piece(key,label,items,master,col):
    positions=bpy.data.meshes.new(label+' · locations')
    positions.vertices.add(len(items))
    positions.vertices.foreach_set('co',np.ascontiguousarray(items[:,:3]).ravel())
    for name,start in [('Angle',3),('Size',6)]:
        a=positions.attributes.new(name,type='FLOAT_VECTOR',domain='POINT')
        a.data.foreach_set('vector',np.ascontiguousarray(items[:,start:start+3]).ravel())
    positions.update()
    host=obj(col,label+' × '+str(len(items)),positions)
    host['part']=key
    host['copies']=len(items)
    mod=host.modifiers.new('Linked copies | 共用模型','NODES')
    tree=bpy.data.node_groups.new(label+' · scatter','GeometryNodeTree')
    mod.node_group=tree
    for kind in ['INPUT','OUTPUT']:
        tree.interface.new_socket(name='Geometry',in_out=kind,socket_type='NodeSocketGeometry')
    def new(kind,x,y):
        n=tree.nodes.new(kind)
        n.location=(x,y)
        return n
    def wire(one,out,two,slot):
        tree.links.new(one.outputs[out],two.inputs[slot])
    src=new('NodeGroupInput',-550,280)
    out=new('NodeGroupOutput',290,177)
    ref=new('GeometryNodeObjectInfo',-560,25)
    ref.transform_space='ORIGINAL'
    ref.inputs['Object'].default_value=master
    ref.inputs['As Instance'].default_value=False
    scatter=new('GeometryNodeInstanceOnPoints',0,169)
    wire(src,'Geometry',scatter,'Points')
    wire(ref,'Geometry',scatter,'Instance')
    for j,(name,socket) in enumerate([('Angle','Rotation'),('Size','Scale')]):
        data=new('GeometryNodeInputNamedAttribute',-300,-165-165*j)
        data.data_type='FLOAT_VECTOR'
        data.inputs['Name'].default_value=name
        wire(data,'Attribute',scatter,socket)
    wire(scatter,'Instances',out,'Geometry')

def cam(scene,collection,title,p,width,angle=38):
    data=bpy.data.cameras.new(title)
    data.type='ORTHO';data.ortho_scale=width;data.clip_end=520
    look=Euler((math.radians(90-angle),0,0))
    offset=look.to_matrix()@Vector((0,0,240 if width>70 else 64))
    item=obj(collection,title,data,Vector(p)+offset)
    item.rotation_euler=look
    item.show_name=False
    return item

def route_curves(tag,s,col):
    for j,r in enumerate(s['routes']):
        title=tag+(' 支線 ' if r['side'] else ' 主線 ')+str(r['from'])+' – '+str(r['to'])
        curve=bpy.data.curves.new(title,'CURVE')
        curve.dimensions='3D';curve.bevel_depth=.056
        path=curve.splines.new('POLY')
        path.points.add(len(r['points'])-1)
        coords=np.array([p+[1.] for p in r['points']],dtype='f4')
        assert np.all(np.isfinite(coords))
        path.points.foreach_set('co',coords.ravel())
        link=obj(col,title,curve)
        link.color=(1.,.24,.05,1.) if not r['side'] else (.03,1.,.9,1.)
        link.show_in_front=True
    for m in s['markers']:
        title=tag+' '+str(m['i']).zfill(2)+'  '+m['name']
        node=obj(col,title,None,m['point'])
        node.empty_display_type='CIRCLE'
        node.empty_display_size=m['r']
        node.rotation_euler[0]=math.pi/2
        node.show_name=node.show_in_front=True
        node['radius_m']=float(m['r'])
        node['stage']=m['i']
        node['boss']=m['boss']
    col.hide_render=True
    col.hide_viewport=True

def display(shading):
    shading.light='STUDIO'
    shading.color_type='VERTEX'
    shading.show_cavity=True
    shading.cavity_type='WORLD'
    shading.curvature_ridge_factor=1.24
    shading.show_shadows=True
    shading.show_specular_highlight=False
    shading.show_object_outline=False
    shading.background_type='WORLD'

def presentation(scene,tag,sun_col,fill):
    scene.unit_settings.system='METRIC'
    scene.unit_settings.scale_length=1.
    scene.world=bpy.data.worlds.new(tag+' Sky')
    scene.world.color=fill
    scene.view_settings.view_transform='Standard'
    scene.view_settings.exposure=.76
    sun=bpy.data.lights.new(tag+' Sun',type='SUN')
    sun.energy=2.08;sun.angle=.19
    light=obj(sun_col,sun.name,sun,(20,20,48))
    light.rotation_euler=Vector((-.57,-.53,-1)).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='BLENDER_WORKBENCH'
    scene.render.resolution_x=1440;scene.render.resolution_y=811
    scene.display.light_direction=(-.57,-.53,1.)
    scene.render.resolution_percentage=100
    display(scene.display.shading)

def chapter(n,blank,showcase):
    start=time.monotonic()
    raw=subprocess.check_output([args.node,str(root/'survey.cjs'),str(n),str(args.step)])
    s=json.loads(raw)
    tag=str(n+1).zfill(2)
    town=n==-1
    title=tag+'  '+s['book']
    scene=blank or bpy.data.scenes.new(title)
    scene.name=title
    cols=[group(scene.collection,tag+' · '+k) for k in (
       'A  地面與水體','B  橋樑與石階','C  地標建築','D  古蹟與道具','E  樹林與岩岸',
       'F  花草','G  路線與戰區','H  鏡頭與光源')]
    presentation(scene,tag,cols[7],[(.21,.51,.59),(.26,.65,.74),(.068,.053,.165),(.49,.65,.77),(.45,.775,.99)][0 if town else n])
    terrain(s['field'],cols[0],tag)
    route_curves(tag,s,cols[6])
    cupboard=group(showcase.collection,title+' · master meshes')
    count=0
    for j,g in enumerate(s['groups']):
        key=g['key'];label=tag+' · '+key
        shape=mesh_piece(label,g)
        # The catalogue lives in a separate scene so its masters never duplicate at the origin.
        master=obj(cupboard,label+' | master',shape,(-102+(j%11)*20,175-80*(5 if town else n)-(j//11)*13,0))
        master['part']=key
        master['instances']=g['count']
        if not g['count']:continue
        items=array(g['instances'],9)
        assert len(items)==g['count'] and np.isfinite(items).all()
        count+=len(items)
        direct=key in ['rod','wrap','beam','plank','block','trim','gold','pendant','bridgeEnd','threshold','paver']
        vegetation=key.startswith(('tree','rock','bush'))
        low=key.startswith(('grass','cap','sprout','fern','flowers'))
        unique=key.startswith(('landmark','sails','wheel','arch','spire','souvenir','carp'))
        col=cols[1 if direct else 2 if unique else 4 if vegetation else 5 if low else 3]
        if low or vegetation or (len(items)>120 and not direct):
            array_piece(key,label,items,master,col)
        else:
            for i,p in enumerate(items):
                item=obj(col,label+' · '+str(i+1).zfill(3),shape,p[:3])
                item.rotation_euler=p[3:6];item.scale=p[6:]
                item['part']=key
                item['index']=i
                if g['animation']:item['motion']=g['animation']
    camera=cols[7];camp=Vector(s['markers'][0]['point'])+Vector((0,0,.82))
    cam(scene,camera,tag+' · 全圖',(0,0,2),86 if town else 337,90)
    if town:
        scene.camera=cam(scene,camera,tag+' · 中央廣場',(0,-1.43,1.87),23.7)
        cam(scene,camera,tag+' · 港口',(17.63,-6.45,1.68),18.6)
        cam(scene,camera,tag+' · 工坊',(-13.22,.38,2.27),14.5)
        cam(scene,camera,tag+' · 旅裝店',(6.58,-5.684,1.79),10.5)
        cam(scene,camera,tag+' · 噴泉',(-1.25,2.17,2.16),9.45)
    else:
        cam(scene,camera,tag+' · 戰鬥',camp,26.4)
        scene.camera=cam(scene,camera,tag+' · 探索',camp,19.8)
    for marker in s['markers']:
        if marker['boss']:
            p=Vector(marker['point'])+Vector((0,0,.82))
            cam(scene,camera,tag+' · '+marker['name'],p,29.7)
    reference=group(scene.collection,tag+' · I  營地比例參照')
    reference_items=[
        ('騎士 A01',figures['Knight'],s['markers'][0]['point'],.816,0,.014),
        ('旅裝店',figures['Cart'],s['camp'][2],.951 if town else .925,-.413 if town else -.43*s['west'],.012)]
    if town and args.party:
        for role,name,point,yaw in zip(('Warrior','Mage','Ranger','Assassin'),('戰士','法師','遊俠','刺客'),s['company'],(.095,-.612,-.302,.095)):
            reference_items.append((name,figures[role],point,.695,yaw,.012))
    if not town:
        reference_items.append(('路標',figures['Waypost'],s['camp'][1],.39,0,1.402))
    for name,mesh,pt,scale,yaw,lift in reference_items:
        item=obj(reference,tag+' '+name,mesh,Vector(pt)+Vector((0,0,lift)))
        item.scale=(scale,)*3
        item.rotation_euler[2]=yaw
    scene['instances']=count
    scene['bridges']=s['bridges']
    scene['grid_m']=s['field']['resolution']
    print(title,len(s['groups']),'meshes',count,'placements',round(time.monotonic()-start,1),'s',flush=True)
    return scene

def assemble():
    global pigment,figures
    if args.output.exists():raise FileExistsError(args.output)
    if not args.node:raise RuntimeError('Use --node to select a Node.js executable')
    if bpy.data.filepath or not bpy.app.background:
        raise RuntimeError('Start Blender in background mode with --factory-startup, without an open .blend')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    pigment=material()
    figures={k:surface(k,*data,True) for k,data in [('Knight',rig_mesh.knight()),('Cart',rig_mesh.character('cart')),('Waypost',rig_mesh.character('waypost'))]}
    if args.party:
        with np.load(args.party,allow_pickle=False) as cast:
            for role in ('knight','warrior','mage','ranger','assassin'):
                data=[cast[role+'_'+key] for key in ('vertices','faces','rgb')]
                figures[role.title()]=surface(role.title()+' · A01',*data,True)
    shelf=bpy.data.scenes.new('06  模組庫')
    presentation(shelf,'06',group(shelf.collection,'Lights'),(.84,.76,.58))
    first=None
    for n in ([args.chapter-1] if args.chapter else range(-1,5)):
        scene=chapter(n,None if first else bpy.context.scene,shelf)
        if not first:first=scene
    bpy.context.window.scene=first
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                display(view.shading)
                view.overlay.show_overlays=False
                view.region_3d.view_perspective='CAMERA'
                view.region_3d.view_camera_zoom=5
                view.region_3d.view_distance=79
    text=bpy.data.texts.new('FARBOUND · 說明')
    text.write("""在頂部場景選單切換章節。按數字鍵盤 0 切換鏡頭，選取「全圖」鏡頭並用 Ctrl + 數字鍵盤 0 檢視全章。
座標以米計算。Blender X = 遊戲 X − 100，Y = 90 − 遊戲 Z，Z = 高度。攝影機採用 38 度俯角。
每一章分為地面、水體、橋樑、地標、道具和植物。I 集合包含騎士、啟程標記及商店的靜態比例參照。G 集合的路線和戰區預設隱藏。開啟集合及覆蓋圖示即可查看。
「00 風渡城」設有港口、工坊、噴泉和旅裝店的近鏡，展示集齊五件紀念物的狀態。\n「06 模組庫」存放各章的原件。在編輯模式修改原件的網格，會同步更新共用這個模型的物件。複製前可以先把資料設為單一使用者。
樹木、石群與草叢等以幾何節點實例化。選取散佈網格進入編輯模式，可移動或隱藏自己的點。Angle 是 XYZ 弧度，Size 是三軸比例。
如需單獨雕修一棵樹，可在副本加入 Realize Instances，再套用修改器。全部轉為獨立模型可能需要大量記憶體。
顏色存於 Paint 頂點屬性。這是可編輯的場景配置。遊戲光影、風、流水特效、角色演出與碰撞邏輯由 WebGL 版管理。
遊戲讀取 citadel 內的地圖與模型原始碼。儲存 Blender 檔案不會改動遊戲。""")
    args.output.parent.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()),compress=True)
    if args.proof and not args.proof.exists():
        first.render.filepath=str(args.proof.resolve())
        first.render.resolution_percentage=72
        bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    root=Path(__file__).resolve().parent
    args=getargs()
    assemble()

