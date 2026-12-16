"""Blender 5 • orthographic proofing and print studio. No textures, planes
or reference imagery. The same UV-free sculpture goes to the WebGL rig.
blender -b --factory-startup -P studio.py -- /path/knight.npz /path/k.png
"""
import sys, argparse, math
from pathlib import Path
import bpy, numpy as np
from mathutils import Vector, Matrix, Quaternion
P=math.pi

def linear(c):
    return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def rgb(c):
    return tuple(linear(np.array(list(bytes.fromhex(c)))/255))
def new(name,data,collection):
    ob=bpy.data.objects.new(name,data)
    collection.objects.link(ob)
    return ob

def studio(scene,px=360,quality=16,scale=50,device='CPU',composite=False):
    scene.render.engine='CYCLES'
    scene.render.resolution_x=1024
    scene.render.resolution_y=1536
    scene.render.resolution_percentage=scale
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.render.image_settings.color_depth='8'
    scene.render.image_settings.compression=14
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.display_settings.display_device='sRGB'
    scene.view_settings.exposure=-.378
    scene.cycles.samples=quality
    scene.cycles.use_denoising=True
    scene.cycles.use_adaptive_sampling=quality>=40
    scene.cycles.adaptive_threshold=.012
    scene.cycles.adaptive_min_samples=max(8,quality//4)
    scene.cycles.max_bounces=3
    scene.cycles.diffuse_bounces=2
    scene.cycles.glossy_bounces=1
    scene.cycles.transparent_max_bounces=6
    scene.cycles.sample_clamp_indirect=4
    scene.cycles.use_light_tree=True
    scene.cycles.pixel_filter_type='BLACKMAN_HARRIS'
    scene.cycles.filter_width=1.44
    if device!='CPU':
        pref=bpy.context.preferences.addons['cycles'].preferences
        pref.compute_device_type=device
        pref.get_devices_for_type(device)
        for test in pref.devices:test.use=test.type==device
        scene.cycles.device='GPU'
    scene.render.film_transparent=False
    world=bpy.data.worlds.new('Milk glass')
    scene.world=world
    world.use_nodes=True
    tree=world.node_tree
    bg=tree.nodes.get('Background')
    bg.inputs[0].default_value=(*rgb('fff6f2'),1)
    bg.inputs[1].default_value=.351
    output=next(n for n in tree.nodes if n.type=='OUTPUT_WORLD')
    white=tree.nodes.new('ShaderNodeBackground')
    white.inputs[0].default_value=(1,1,1,1)
    white.inputs[1].default_value=1.5
    rays=tree.nodes.new('ShaderNodeLightPath')
    choose=tree.nodes.new('ShaderNodeMixShader')
    tree.links.new(rays.outputs['Is Camera Ray'],choose.inputs[0])
    tree.links.new(bg.outputs[0],choose.inputs[1]);tree.links.new(white.outputs[0],choose.inputs[2])
    tree.links.new(choose.outputs[0],output.inputs[0])
    for k,n in enumerate((rays,bg,white)):n.location=(-780,320-k*310)
    choose.location=(-300,0);output.location=(0,0)
    grp=bpy.data.collections.new('00 • Softboxes')
    scene.collection.children.link(grp)
    cam=bpy.data.cameras.new('Portrait 2:3')
    ob=new('Portrait',cam,grp)
    cam.type='ORTHO'
    cam.ortho_scale=1536/px;cam.lens=70
    ob.location=(11,0,0)
    ob.rotation_euler=Vector((-1,0,0)).to_track_quat('-Z','Y').to_euler()
    scene.camera=ob
    def area(title,loc,size,power,color):
        light=bpy.data.lights.new(title,type='AREA')
        light.energy=power
        light.color=rgb(color)
        light.shape='DISK'
        light.size=size
        obj=new(title,light,grp)
        obj.location=loc
        obj.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    area('01 • Large silk',(4.66,-4.7,5.65),6.8,453,'fffbf3')
    area('02 • Sky fill',(3.4,5.45,2.68),5.75,237,'fffafe')
    area('03 • Honey rim',(-3.2,-2.9,4.8),4.6,451,'fff2e4')
    area('04 • Silver rim',(-3.4,3.67,3.71),4.7,418,'fff8ff')
    area('05 • Bounce',(3.6,-1.5,-2.69),5.4,141,'fff5eb')
    area('06 • Soft fill',(4.45,.6,-1.13),4.7,43,'fff9fe')
    area('07 • Cape edge',(-2.6,-3.9,-.87),3.6,169,'ffede4')
    return grp

def create_paint(name='Porcelain • Pigment',gloss=.121,roughness=.58,metalness=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    graph=m.node_tree
    node=graph.nodes.get('Principled BSDF')
    a=graph.nodes.new('ShaderNodeVertexColor');a.layer_name='Pigment';a.location=(-410,350)
    # A subtle tooth in the moulded surface catches light at portrait scale.
    grain=graph.nodes.new('ShaderNodeTexNoise');grain.location=(-655,-58)
    grain.inputs['Scale'].default_value=417.
    grain.inputs['Detail'].default_value=1.2
    tint=graph.nodes.new('ShaderNodeMapRange');tint.location=(-423,-73)
    tint.inputs['To Min'].default_value=.876
    tint.inputs['To Max'].default_value=1.108
    mult=graph.nodes.new('ShaderNodeMixRGB');mult.location=(-193,259)
    mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1.
    graph.links.new(grain.outputs['Fac'],tint.inputs[0])
    graph.links.new(tint.outputs[0],mult.inputs[2])
    graph.links.new(a.outputs[0],mult.inputs[1])
    graph.links.new(mult.outputs[0],node.inputs['Base Color'])
    node.inputs['Roughness'].default_value=roughness
    node.inputs['Specular IOR Level'].default_value=gloss
    node.inputs['Metallic'].default_value=metalness
    return m

def model(labels,points,normals,colors,faces,collection,paint):
    me=bpy.data.meshes.new(labels)
    me.vertices.add(len(points))
    me.vertices.foreach_set('co',np.ascontiguousarray(points,dtype='f').ravel())
    me.loops.add(faces.size)
    me.loops.foreach_set('vertex_index',np.ascontiguousarray(faces,dtype='i').ravel())
    me.polygons.add(len(faces))
    me.polygons.foreach_set('loop_start',np.arange(0,faces.size,3,dtype='i'))
    me.polygons.foreach_set('use_smooth',np.ones(len(faces),np.bool_))
    me.update()
    attr=me.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    rgba=np.column_stack((linear(colors),np.ones(len(colors)))).astype('f')
    attr.data.foreach_set('color',rgba.ravel())
    me.color_attributes.active_color=attr
    me.normals_split_custom_set_from_vertices(normals.tolist())
    me.materials.append(paint)
    return new(labels,me,collection)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('source',type=Path)
    ap.add_argument('out',type=Path)
    ap.add_argument('--size',default=50,type=int)
    ap.add_argument('--samples',default=10,type=int)
    ap.add_argument('--yaw',default=0,type=float)
    ap.add_argument('--pitch',default=0,type=float)
    ap.add_argument('--device',default='CPU')
    a=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
    data=np.load(a.source)
    scene=bpy.data.scenes.new('Wanderers • Studio')
    bpy.context.window.scene=scene
    px=float(data['px'])
    studio(scene,px,a.samples,a.size,a.device)
    points=(data['xyz']-np.array([0.,512.,-768.]))/px
    paint=create_paint(gloss=.042,roughness=.692) if 'Deep hood' in data['names'] else create_paint()
    obj=model(a.source.stem,points,data['normal'],data['colors'],data['f'],scene.collection,paint)
    obj.rotation_euler=(0,a.pitch*P/180,a.yaw*P/180)
    scene.render.filepath=str(a.out.absolute())
    bpy.ops.render.render(write_still=True,scene=scene.name)
if __name__=='__main__':main()

