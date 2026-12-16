"""Original Flowerbrook props. Render with Blender 5 in background mode.
blender -b --factory-startup -t 5 -P grove/art/diorama.py -- cart crest
"""
from pathlib import Path
import bpy, sys, math
from math import sin,cos,pi,tau
from mathutils import Vector
root=Path(__file__).resolve().parent
targets=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else ["cart","crest"]
def rgb(hexstr):
    def linear(c):
        x=c/255
        return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
    return tuple(linear(int(hexstr[k:k+2],16)) for k in (0,2,4))+(1,)
materials={}
def mat(color,metal=0,rough=.52):
    key=color,metal,rough
    if key in materials:return materials[key]
    m=bpy.data.materials.new(color)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=rgb(color)
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    materials[key]=m
    return m
def finish(o,c,b=.0,smooth=True):
    o.data.materials.append(mat(c) if isinstance(c,str) else c)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    if b:
        bev=o.modifiers.new('Rolled edges','BEVEL');bev.width=b;bev.segments=4
        wn=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');wn.keep_sharp=True
    return o
def cube(p,d,c,b=.025,r=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=p)
    o=bpy.context.object;o.dimensions=d
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler=r
    return finish(o,c,b)
def ball(p,d,c,r=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=18,location=p)
    o=bpy.context.object;o.scale=d if type(d) not in [int,float] else (d,d,d)
    o.rotation_euler=r
    return finish(o,c)
def rod(a,b,t,c,bevel=.01,n=32,end=None):
    v=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=t,radius2=end if end is not None else t,depth=v.length,location=(Vector(a)+Vector(b))*.5)
    o=bpy.context.object
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return finish(o,c,bevel)
def path(nodes,r,c):
    cu=bpy.data.curves.new('trim','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=4
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(nodes)-1)
    for v,p in zip(sp.bezier_points,nodes):
        v.co=p;v.handle_left_type=v.handle_right_type='AUTO'
    ob=bpy.data.objects.new('piping',cu);bpy.context.collection.objects.link(ob)
    cu.materials.append(mat(c) if isinstance(c,str) else c)
    return ob
def ring(p,t,w,c,axis=(0,0,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=t,minor_radius=w,major_segments=64,minor_segments=12,location=p)
    o=bpy.context.object;o.rotation_euler=Vector(axis).to_track_quat('Z','Y').to_euler()
    return finish(o,c)
def mesh(verts,faces,c,b=.01):
    m=bpy.data.meshes.new('form');m.from_pydata(verts,[],faces);m.update()
    o=bpy.data.objects.new('form',m);bpy.context.collection.objects.link(o)
    return finish(o,c,b)
def emboss(x,y,z,points,thickness,c,b=.02):
    n=len(points)
    v=[(x+u,y+d,z+w) for d in [0,thickness] for u,w in points]
    return mesh(v,[list(range(n)),list(range(n*2-1,n-1,-1))]+[[(k+1)%n,k,k+n,(k+1)%n+n] for k in range(n)],c,b)
def star(x,y,z,r,c):
    pts=[]
    for k in range(10):
        t=-pi*k/5;l=r*(.59 if k%2 else 1.)
        pts.append((l*sin(t),l*cos(t)))
    return emboss(x,y,z,pts,r*.23,c,r*.075)
def lens(x,y,z,r,c):
    rod((x,y,z),(x,y+.15,z),r,c,r*.08,64)
def light(p,strength,size,color,look=(0,0,1.6)):
    bpy.ops.object.light_add(type='AREA',location=p)
    l=bpy.context.object;l.data.energy=strength;l.data.shape='DISK';l.data.size=size;l.data.color=rgb(color)[:3]
    l.rotation_euler=(Vector(look)-Vector(p)).to_track_quat('-Z','Y').to_euler()
def new(name,look,vec,scale,w=768,h=768):
    sc=bpy.data.scenes.new('Grove '+name);bpy.context.window.scene=sc
    sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5
    sc.render.resolution_percentage=100;sc.render.resolution_x=w;sc.render.resolution_y=h
    sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.film_transparent=True
    sc.render.filepath=str(root/(name+'.png'))
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=-.23
    sc.view_settings.view_transform='Khronos PBR Neutral'
    sc.world=bpy.data.worlds.new('Highland sky')
    sc.world.use_nodes=True;sky=sc.world.node_tree.nodes.get('Background')
    sky.inputs['Color'].default_value=rgb('eeeaff');sky.inputs['Strength'].default_value=.68
    p=Vector(look)+Vector(vec)
    bpy.ops.object.camera_add(location=p)
    cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=scale
    cam.rotation_euler=(Vector(look)-p).to_track_quat('-Z','Y').to_euler()
    light((3,-4,8),880,3.2,'ffde9b')
    light((-5,-3,5),372,5,'fff2d9')
    light((-.8,3.2,6.4),880,2.4,'fff8bb')
    return sc
wood='ac5620';oak='87421d';bright='d9883b';cream='fff0c0';red='ed3825';blue='1167a1';green='74aa1f'
gold=mat('ffad17',.34,.27);lemon=mat('ffcf19',.14,.37)
def wheel(x,y):
    side=1 if x>0 else -1
    z=.50
    ring((x,y,z),.416,.102,oak,(1,0,0))
    ring((x+side*.06,y,z),.408,.072,bright,(1,0,0))
    for j in range(8):
        a=j*tau/8
        rod((x,y,z),(x,y+sin(a)*.42,z+cos(a)*.42),.053,wood)
    rod((x-.15,y,z),(x+.15,y,z),.145,oak,.02)
    rod((x+.142*side,y,z),(x+.18*side,y,z),.113,gold,.018)
def petal(x,y,z,t,c,l=.24):
    return ball((x+sin(t)*l*.7,y,z+cos(t)*l*.7),(.105,.055,l*.76),c,(.18,t,-.1))
def urn(x,y,z,size=1):
    r=.24*size
    ball((x,y,z+r),(r,r,r),'cf722f')
    ring((x,y,z+r*1.6),r*.8,r*.16,'f3a34e')
    for j in range(-2,3):petal(x,y+.04*(j%2),z+r*1.5,j*.71,green if j%2 else 'a5c627',.3*size)
    for dx,dz in [(-.04,.08),(.18,-.12)]:
        for j in range(5):petal(x+dx,y-.155,z+2.6*r+dz,tau*j/5,cream,.09*size)
        ball((x+dx,y-.22,z+2.6*r+dz),.064*size,lemon)
def awning():
    r=1.83
    for j in range(9):
        x0=-r+j*2*r/9;x1=x0+2*r/9
        c=red if j%2==0 else cream
        verts=[];row=17
        for x in [x0,x1]:
            for k in range(row):
                a=-1.48+k*2.96/(row-1)
                verts.append((x,-.16+1.19*sin(a),2.45+.67*cos(a)))
        o=mesh(verts,[(k,k+row,k+1+row,k+1) for k in range(row-1)],c,0)
        so=o.modifiers.new('Woven canopy','SOLIDIFY');so.thickness=.035
        width=(x1-x0)/2
        hem=[(-width,.02),(-width,-.125)]+[(-width*cos(a*pi/12),-.13-.16*sin(a*pi/12)) for a in range(1,13)]+[(width,.02)]
        emboss((x0+x1)*.5,-1.365,2.51,hem,.057,c,.018)
        path([(x0,-.16+1.19*sin(a),2.47+.67*cos(a)) for a in [-1.48,-.89,0,.89,1.5]],.013,'ffdf99')
    for x in [-r,r]:
        path([(x,-.16+1.19*sin(a),2.47+.67*cos(a)) for a in [-1.48,-.89,0,.89,1.5]],.039,gold)
        rod((x,-1.36,2.49),(x,1.08,2.49),.048,bright)
        for y in [-1.36,1.04]:ball((x,y,2.49),.088,gold)
def potion(x,y,z,c,size=1):
    r=size*.16
    ball((x,y,z+r),(r,r,r*1.08),mat(c,.1,.2))
    rod((x,y,z+r*1.72),(x,y,z+r*2.54),r*.47,'e1b064')
    ring((x,y,z+r*2),r*.48,r*.14,gold)
    ball((x-r*.4,y-r*.82,z+r*1.4),r*.16,cream)
def cart():
    new('cart',(0,0,1.84),(-4,-9,4.60),5.47,810,787)
    for a in [-1,1]:
        for b in [-.59,.59]:
            wheel(a*1.63,b)
            cube((a*1.39,b,1.686),(.14,.15,3.075),wood)
            for z in [1.16,2.33]:cube((a*1.39,b,z),(.18,.20,.096),gold)
        cube((0,.72*a,.52),(3,.16,.18),oak)
    cube((0,0,.63),(3.01,1.66,.32),oak,.045)
    for n in range(4):cube((0,0,.66+n*.135),(3.14,1.67,.137),[wood,bright,'ba6223','ce732c'][n],.021)
    for x in [-1.45,1.45]:
        cube((x,-.854,.82),(.17,.075,.7),oak)
        for z in [.62,.87]:ball((x,-.9,z),.045,gold)
    cube((0,0,1.116),(3.34,1.99,.157),bright,.067)
    cube((0,-1,1.116),(3.24,.045,.087),gold,.022)
    for j in range(4):cube((0,-.78+j*.51,1.204),(3.29,.487,.054),'e49748',.016)
    # Star pennant and brass pin
    for r,depth,c in [(1,-.978,gold),(.86,-1.008,blue)]:
        pts=[(-.42*r,.4*r),(-.42*r,-.16*r),(0,-.44*r),(.42*r,-.16*r),(.42*r,.4*r)]
        emboss(0,depth,.729,pts,.16,c,.016)
    star(0,-1.057,.787,.272,lemon)
    for x in [-1.36,1.36]:
        path([(x,-.74,2.63),(x,-1.15,2.37),(x,-1.12,2.02)],.024,oak)
        ball((x,-1.12,1.94),(.116,.116,.184),lemon)
        for z in [1.77,2.112]:ring((x,-1.12,z),.074,.034,gold)
    urn(-1.2,-.38,1.226,.89)
    for j,c in enumerate(['d32638','1686d9','22b87d']):potion(-.69+j*.32,-.51,1.23,c,.85+(.18 if j==1 else 0))
    for j in range(3):
        cube((.81,-.32,1.286+j*.125),(.62,.44,.128),['a73e28','407a9e','6c397a'][j],.044,(0,0,-.17-.12*j))
        cube((.81,-.34,1.286+j*.125),(.6,.46,.063),cream,.018,(0,0,-.17-.12*j))
    for j in range(5):
        rod((.42,-.75,1.24+j*.047),(.42,-.75,1.29+j*.047),.13,gold)
    # Little hazelnut merchant
    ball((-.12,.1,1.52),(.45,.32,.37),'468759')
    ball((-.12,-.08,1.885),(.395,.34,.35),'f3b868')
    for x in [-.3,-.01]:
        ball((x,-.399,1.885),(.042,.032,.09),'412111')
        ball((x-.011,-.43,1.92),.014,cream)
        ball((x*1.18,-.36,1.794),(.07,.023,.032),'e67543')
    path([(-.196,-.425,1.802),(-.159,-.437,1.78),(-.12,-.33,1.802)],.013,oak)
    ball((-.12,.015,2.103),(.424,.38,.19),'9b4e14')
    ring((-.12,.015,2.076),.375,.056,wood)
    for n in range(13):
        a=tau*n/13
        ball((-.12+.32*cos(a),.018+.30*sin(a),2.161),(.077,.077,.068),'b66a20')
    for j in [-1,1]:petal(-.12,-.1,2.24,.83*j,green,.19)
    body=set(bpy.context.scene.objects)
    awning()
    # Raised shop medallion and rolled blanket
    lens(0,-1.38,2.758,.4,gold);lens(0,-1.407,2.758,.325,blue)
    star(0,-1.504,2.757,.282,lemon)
    for j in range(3):
        cube((.5+j*.27,.47,1.58),(.213,.36,.64),['dc922e','a2384c','4e7aa1'][j],.032,(0,.07*j,0))
    rod((-1.43,.6,2.26),(1.43,.6,2.26),.08,wood)
    # folded corner banners
    for s in [-1,1]:
        for j,c in enumerate(['ff5e36',cream,blue]):
            x=-1.08+j*.33
            o=emboss(0,0,0,[(-.143,.0),(0,-.36),(.143,.0)],.022,c,.01)
            o.location=(s*1.783,x,2.423);o.rotation_euler.z=pi/2
    for o in bpy.context.scene.objects:
        if o not in body: o.location.z+=.61
    bpy.ops.render.render(write_still=True)
if 'cart' in targets:cart()
def crest():
    new('crest',(0,0,0),(0,-10,1.27),6.54,672,368)
    for s in [-1,1]:
        for j in [2,1,0]:
            xx=3.03-.37*j;zz=1.14-j*.65
            path_top=[(s*(.45+(xx-.45)*u),.44+(.44*-1+zz)*u*u-.27*j*(1-u)) for u in [0,.25,.5,.75,1]]
            path_low=[(s*(.45+(xx-.45)*u),zz-(zz+.71+.14*j)*(1-u*u)**.56) for u in [.97,.84,.68,.46,.28,0]]
            pts=path_top+path_low
            if s==1:pts=pts[::-1]
            emboss(0,.04*j,0,pts,.19,gold,.047)
            emboss(-.08*s,-.065+.04*j,0,[(x*.98,y*.76+.056) for x,y in pts],.18,cream,.055)
    lens(0,-.16,0,1.32,oak);lens(0,-.27,.025,1.27,gold)
    lens(0,-.308,.028,1.13,mat('135dac',.12,.4))
    ring((0,-.339,.028),1.063,.047,lemon,(0,1,0))
    star(0,-.56,.02,.91,lemon)
    for j in range(8):
        a=tau*j/8+.02
        ball((sin(a)*1.198,-.284,.03+cos(a)*1.198),.047,cream)
    bpy.ops.render.render(write_still=True)
if 'crest' in targets:crest()
