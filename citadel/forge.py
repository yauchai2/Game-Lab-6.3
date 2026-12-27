"""Bake a compact rigid-skin mesh and soft ambient occlusion from our existing Blender models.
Blender --background --factory-startup --python citadel/forge.py -- /path/to/output
No input scenes are opened, changed or saved over. The native scenes are optional.
"""
from pathlib import Path
import math,sys,os,types,struct,base64,json,time,importlib.util
import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
sys.dont_write_bytecode=True
home=Path(__file__).resolve().parent
source=home.parent/'grove'/'art'
dest=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else home
dest.mkdir(parents=True,exist_ok=True)
# Give the runtime silhouettes the same curves as the display models at a lower resolution.
def load(name,changes):
    file=source/(name+'.py')
    text=file.read_text()
    for key,value in changes:
        assert key in text,key
        text=text.replace(key,value)
    mod=types.ModuleType(name)
    mod.__file__=str(file)
    sys.modules[name]=mod
    exec(compile(text,str(file),'exec'),mod.__dict__)
    return mod
pattern=(source/'diorama.py').read_text()
apron=pattern[pattern.index('    # Star pennant'):pattern.index('    for x in [-1.36,1.36]:')]
valance=pattern[pattern.index('    # Raised shop medallion'):pattern.index('    for j in range(3):\n        cube((.5+j*.27,')]
di=load('diorama',[
 (apron,'    market.counter()\n'),
 (valance,'    mark();market.sign();part("badge")\n'),
 ('segments=32,ring_count=18','segments=meridians(d)[0],ring_count=meridians(d)[1]'),
 ('o=bpy.context.object;o.scale=d if','o=bpy.context.object;o["sphereGrid"]=meridians(d);o.scale=d if'),
 ('major_segments=64,minor_segments=12','major_segments=22,minor_segments=7'),
 ('bev.segments=4','bev.segments=2'), ('vertices=n','vertices=min(20,n)'),
 ('cu.bevel_resolution=4','cu.bevel_resolution=2;cu.resolution_u=5'),
 ('bpy.ops.render.render(write_still=True)','pass'),
 # Keep the existing diorama source intact. Register each movable part when
 # it is assembled, rather than trying to infer its joint from the mesh name.
 ('    for x in [-1.36,1.36]:','    for x in [-1.36,1.36]:\n        mark()'),
 ('    urn(-1.2,-.38,1.226,.89)','        part("lamp"+str(x))\n    urn(-1.2,-.38,1.226,.89)'),
 (']):potion(-.69+',']):\n        mark();potion(-.69+'),
 ('(.18 if j==1 else 0))','(.18 if j==1 else 0));part("potion"+str(j))'),
 ('    # Little hazelnut merchant','    # Little hazelnut merchant\n    mark()'),
 ('    ball((-.12,-.08,1.885)','    part("tunic");mark()\n    ball((-.12,-.08,1.885)'),
 ('    for x in [-.3,-.01]:','    part("head");mark()\n    for x in [-.3,-.01]:'),
 ('    path([(-.196,-.425','    part("eyes");mark()\n    path([(-.196,-.425'),
 ('    body=set(bpy.context.scene.objects)','    part("head");body=set(bpy.context.scene.objects)'),
 ('if o not in body: o.location.z+=.61','if o not in body: o.location.z+=.79')
])
sys.path.insert(0,str(home))
import market
di.market=market
di.rune=market.rune
stem=(source/'critters.py').read_text()
ci=load('critters',[(stem[stem.index('for idx,name in enumerate(kinds):'):],''),
  ('sub.levels=1;sub.render_levels=1','sub.levels=int(max(rs)>=.103 and len(pts)>2);sub.render_levels=sub.levels'),
  ('head.rotation_euler.x=-.132+sin','head.rotation_euler.x=-.255+sin'),
  ('head.rotation_euler.x=-.23+.069','head.rotation_euler.x=-.349+.069'),
  ('head.rotation_euler.x=.05*sin','head.rotation_euler.x=-.245+.05*sin'),
  ('flat=1,faces=12','flat=1,faces=10'),('star(','rune(')])
import figure_finish
di.meridians=figure_finish.meridians
ci.drop=figure_finish.puddle
ci.sprout=figure_finish.sprout
bpy.context.preferences.filepaths.save_version=0
bank={}
directions=[]
for n in range(18):
    z=(n+.5)/18
    phi=n*2.399963
    r=math.sqrt(1-z*z)
    directions.append((r*math.cos(phi),r*math.sin(phi),z))
def b64(data):return base64.b64encode(data).decode()
def bake_order(o,m):
    """Keep a reproducible winding and compact index stream.

    Blender may emit UV sphere faces in a different order between bakes.
    Walk stable meridians in bands of eight rows to reuse adjacent vertices
    and expose repeating index deltas to the web packer. Loop UVs, unlike
    positions, stay regular even on flattened or sculpted cheeks and brows.
    """
    grid=o.get("sphereGrid")
    if not grid:
        return m.loop_triangles
    u,v=grid
    uv=m.uv_layers.active.uv
    def rank(tri):
        a,b,c=(uv[i].vector for i in tri.loops)
        x=round(min(a.x,b.x,c.x)*u*2)
        y=round(min(a.y,b.y,c.y)*v*2)
        return (y//16,x,round((a.y+b.y+c.y)*v*2),round((a.x+b.x+c.x)*u*2))
    return sorted(m.loop_triangles,key=rank)


def record(name,pivots,animate=None):
    t=time.perf_counter()
    scene=bpy.context.scene
    root=Matrix.Identity(4)
    poses=[]
    def frame():
        return [[round(y,6) for row in (p.matrix_world if p else root)[:3] for y in row] for p in pivots]
    bpy.context.view_layer.update()
    initial=frame()
    if animate:
        for i in range(14):
            animate(i*math.tau/12,'ready' if i==12 else 'hit' if i==13 else 'run')
            bpy.context.view_layer.update()
            poses.append(frame())
            for p in pivots:
                p.keyframe_insert(data_path='location',frame=i*2+1)
                p.keyframe_insert(data_path='rotation_euler',frame=i*2+1)
                p.keyframe_insert(data_path='scale',frame=i*2+1)
        scene.frame_end=27;scene.render.fps=40
        scene.frame_set(1)
    else: poses=[initial]
    bpy.context.view_layer.update()
    dep=bpy.context.evaluated_depsgraph_get()
    meshes=[]
    points=[];faces=[]
    for ob in scene.objects:
        if ob.type not in ['CURVE','MESH']:continue
        p=ob.parent
        while p and p not in pivots:p=p.parent
        k=pivots.index(p) if p else 0
        o=ob.evaluated_get(dep)
        m=o.to_mesh()
        if not m:continue
        base=pivots[k].matrix_world.inverted_safe() if pivots[k] else root
        mt=base@o.matrix_world
        nx=mt.to_3x3().inverted_safe().transposed()
        to_world=base.to_3x3().transposed()
        m.calc_loop_triangles()
        offset=len(points)
        points.extend(o.matrix_world@v.co for v in m.vertices)
        triangles=bake_order(o,m)
        faces.extend(tuple(offset+n for n in tri.vertices) for tri in triangles)
        mat=m.materials[0] if m.materials else None
        col=bytes.fromhex(mat.name[:6]) if mat else bytes([200,160,140])
        coat=figure_finish.material(ob,col.hex())
        assert 0<=k<12 and 0<=coat<16
        meshes.append((o,m,k|(coat<<4),mt,nx,to_world,offset,col,triangles))
    tree=BVHTree.FromPolygons(points,faces,all_triangles=True)
    verts=bytearray();ids=[];packed={};shading={}
    def occ(i,packed_normal,to_world):
        # Sample the same quantised normal the skin actually renders.
        # Tiny changes in Blender's smooth normals can otherwise rotate the
        # local hemisphere at a seam and change the bake between runs.
        key=(i,packed_normal)
        if key in shading:return shading[key]
        normal=(to_world@Vector(packed_normal)).normalized()
        pos=points[i]+normal*.006
        tan=normal.orthogonal().normalized()
        bit=normal.cross(tan)
        count=0
        for x,y,z in directions:
            d=tree.ray_cast(pos,x*tan+y*bit+z*normal,.64)[3]
            if d!=None: count+=(1.0-d/.64)**1.3
        value=round(255*(1-.56*count/len(directions)))
        shading[key]=value
        return value
    for o,m,k,mt,nx,to_world,offset,col,triangles in meshes:
        normals=m.corner_normals
        for tri in triangles:
            for j,a in zip(tri.loops,tri.vertices):
                n=normals[j].vector
                v=mt@m.vertices[a].co
                vn=(nx@n).normalized()
                normal=tuple(round(c*127) for c in vn)
                ao=occ(a+offset,normal,to_world)
                data=struct.pack('<3h3bB3sB',*(round(c*4096) for c in v),*normal,k,col,ao)
                if data not in packed:
                    packed[data]=len(packed);verts+=data
                ids.append(packed[data])
        o.to_mesh_clear()
    typ='H' if len(packed)<65536 else 'I'
    bank[name]=dict(vertices=b64(verts),indices=b64(struct.pack('<'+str(len(ids))+typ,*ids)),indexSize=2 if typ=='H' else 4,poses=poses)
    print('BAKED',name,len(verts)//14,len(ids)//3,'tri,',len(pivots),'joints,', round(time.perf_counter()-t,1),'s',flush=True)
if '--visitors' in sys.argv:
    # Build an independent cast in factory-startup scenes. Body, hands, head,
    # antennae, crest and wings stay separately editable in the .blend.
    visitor=types.ModuleType('menagerie')
    visitor.__file__=str(home/'menagerie.py')
    sys.modules['menagerie']=visitor
    exec(compile((home/'menagerie.py').read_text(),visitor.__file__,'exec'),visitor.__dict__)
    def bake_visitors():
        first=None
        for chapter in [1,2,3,4]:
            for k in [0,1,2,3,6,7,8]:
                key=str(chapter)+'_'+str(k)
                label=visitor.names[chapter-1][[0,1,2,3,6,7,8].index(k)]
                big=k in [3,6,7]
                sc=di.new(label,(0,0,1.44 if big else .89),(-3,-11,5.4),5.37 if big else 3.26)
                if not first:first=sc
                sc.name=key+' '+label
                ci.offsets={}
                body=ci.pivot('Body',(0,0,0))
                animate=visitor.rig(body,chapter,k)
                assert len(ci.offsets)<=12
                record(key,list(ci.offsets.keys()),animate)
        bpy.context.window.scene=first
        (dest/'visitors.js').write_text('const realmFigures='+json.dumps(bank,separators=(',',':'))+';\n')
        if '--source' in sys.argv:
            file=dest/'Realm-Visitors.blend'
            if not file.exists():bpy.ops.wm.save_as_mainfile(filepath=str(file),compress=True)
        print('VISITORS READY',flush=True)
    bake_visitors()
else:
    for idx,name in enumerate(ci.kinds):
        di.new(name,(0,0,1.35),(0,-10,6),4.8)
        ci.offsets={}
        node=ci.pivot('Body',(0,0,0))
        anim=ci.bellbee(node) if idx==8 else ci.drop(node) if idx==0 else ci.nut(node) if idx==1 else ci.devil(node,idx==3) if idx<4 else ci.companion(node,idx==5) if idx<6 else ci.devil(node,True,name)
        record(name,list(ci.offsets.keys()),anim)
    marked=set()
    parts={}
    def mark():
        marked.clear()
        marked.update(bpy.context.scene.objects)
    def part(name):
        parts.setdefault(name,[]).extend(o for o in bpy.context.scene.objects if o not in marked)
    di.mark=mark
    di.part=part
    di.cart()
    # Clear the merchant’s eyes at the oblique game camera angle.
    for o in parts['badge']:
        o.location.x-=.796
        o.location.z+=.147
    cart=bpy.context.scene
    cart.name="Hazel's travelling stall"
    ci.offsets={}
    root=ci.pivot('Counter',(0,0,0))
    def bone(key,center,parent=root):
        node=ci.pivot(key,center,parent)
        ci.bind(node,*parts[key])
        return node
    torso=bone('tunic',(-.12,.10,1.25))
    head=bone('head',(-.12,-.08,1.64),torso)
    # Keep only the eyes and their highlights in the blink joint.
    blush=parts['eyes'][2::3]
    parts['eyes']=[o for o in parts['eyes'] if o not in blush]
    ci.bind(head,*blush)
    eyes=bone('eyes',(-.12,-.41,1.886),head)
    hands=[]
    for sign in [-1,1]:
        x=-.12+.32*sign
        joint=ci.pivot('Paw '+str(sign),(x,-.072,1.508),torso)
        ci.bind(joint,di.rod((x,-.072,1.508),(x+sign*.218,-.266,1.51),.106,'428055',.04),
                di.ball((x+sign*.157,-.228,1.514),.125,'66a34c'),
                di.ball((x+sign*.272,-.349,1.555),(.132,.12,.142),'ffca76'))
        hands.append(joint)
    lamps=[bone('lamp'+str(x),(x,-.74,2.63)) for x in [-1.36,1.36]]
    herbs=[bone('potion'+str(j),(-.69+j*.32,-.51,1.23)) for j in range(3)]
    badge=bone('badge',(-.796,-1.38,3.904))
    def welcome(t,state):
        # Idle loop plus a raised paw and a small bow for interactive blending.
        a=1 if state=='ready' else 0
        b=1 if state=='hit' else 0
        wave=math.sin(t)
        torso.location.z=1.202+.029*wave+.072*a-.084*b
        torso.location.y=-.092-.029*a
        head.rotation_euler=(-.395+.057*math.cos(t)+.456*b,.058*wave+.128*a,.162*wave)
        lamps[0].rotation_euler.y=.133*wave
        lamps[1].rotation_euler.y=.118*math.sin(t-.42)
        badge.rotation_euler.y=.095*math.sin(t-.46)
        hands[0].rotation_euler.y=.127-.108*wave+.23*b
        hands[1].rotation_euler.y=-.22-.124*wave-1.05*a-.26*b
        for j,item in enumerate(herbs):
            item.location.z=1.23+(.023+.015*math.cos(t-j*1.4))*a
    record('cart',list(ci.offsets),welcome)
    market.waypost()
    record('waypost',[None])
    bpy.context.window.scene=cart
    (dest/'figures.js').write_text('const figures3D='+json.dumps(bank,separators=(',',':'))+';\n')
    if '--source' in sys.argv:
        file=dest/'Flowerbrook-Cast.blend'
        if not file.exists():bpy.ops.wm.save_as_mainfile(filepath=str(file),compress=True)
    print('CAST READY',flush=True)
