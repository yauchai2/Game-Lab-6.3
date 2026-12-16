"""Three orthographic views under one camera. Optional editable Blender file.
Usage: blender -b --factory-startup -P sheets.py -- knight.npz knight.png
"""
from pathlib import Path
import sys,math,argparse
import bpy,numpy as np
from mathutils import Vector
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
import studio

def sheet(data,samples=36,scale=100,device='CPU'):
    names=dict(knight='星盾騎士',warrior='熾焰戰士',mage='紫帽法師',ranger='翠綠遊俠',assassin='暮影刺客')
    role=str(data['role'])
    scene=bpy.context.scene if len(bpy.data.objects)==0 else bpy.data.scenes.new(names[role])
    scene.name=names[role]
    bpy.context.window.scene=scene
    cx,profile,back,floor,px=data['plan']
    rig=studio.studio(scene,px,samples,scale,device)
    scene.render.resolution_x=1774;scene.render.resolution_y=887
    scene.camera.data.ortho_scale=1774/px
    scene.camera.data.name='三視圖 • 2:1'
    for obj in rig.objects:
        if obj.type=='LIGHT':
            obj.location*=2.4
            obj.data.size*=2.4
            obj.data.energy*=5.79
    pts=(data['xyz']-np.array([0,cx,-floor]))/px
    material=studio.create_paint(gloss=.042,roughness=.692) if role=='assassin' else studio.create_paint()
    obs=bpy.data.collections.new('01 • '+names[role])
    scene.collection.children.link(obs)
    actor=studio.model('Front',pts,data['normal'],data['colors'],data['f'],obs,material)
    for index,anchor in enumerate((cx,profile,back)):
        if index:
            obj=studio.new(('Profile','Back')[index-1],actor.data,obs)
        else:obj=actor
        obj.location.y=(anchor-887)/px
        obj.location.z=(443.5-floor)/px
        obj.rotation_euler.z=index*math.pi*.5
    scene.render.image_settings.compression=34
    scene.render.filepath='//'+role+'-views.png'
    return scene

def main():
    p=argparse.ArgumentParser()
    p.add_argument('source',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('--size',default=66,type=int)
    p.add_argument('--samples',default=14,type=int)
    p.add_argument('--device',default='CPU')
    a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    batch=a.out.suffix=='.blend'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    order=('knight','warrior','mage','ranger','assassin')
    files=[a.source/(role+'.npz') for role in order] if batch else [a.source]
    made=[]
    for file in files:
        with np.load(file) as data:
            made.append(sheet(data,a.samples,a.size,a.device))
    if batch:
        bpy.context.window.scene=made[0]
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                sp=area.spaces.active;sp.overlay.show_overlays=False
                sp.shading.type='SOLID';sp.shading.light='STUDIO';sp.shading.color_type='VERTEX'
                sp.shading.show_cavity=True;sp.shading.cavity_type='WORLD'
                sp.region_3d.view_perspective='CAMERA'
                sp.region_3d.view_camera_zoom=15
        bpy.ops.wm.save_as_mainfile(filepath=str(a.out.resolve()),compress=True)
    else:
        scene=made[-1]
        scene.render.filepath=str(a.out.absolute())
        bpy.ops.render.render(write_still=True,scene=scene.name)
if __name__=='__main__':main()
