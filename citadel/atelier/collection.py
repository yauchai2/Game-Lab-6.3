"""Print-resolution model sheets. Blender 5 and Python 3 with numpy, scipy.
python3 -B collection.py /path/to/new/output --blender /path/to/blender --device METAL
"""
from pathlib import Path
import argparse, subprocess,sys,shutil
from turntable import PLAN,dump
NAMES=['01-Starlight-Knight','02-Ember-Warrior','03-Moon-Mage','04-Fern-Ranger','05-Dusk-Assassin']
def main():
    p=argparse.ArgumentParser()
    p.add_argument('out',type=Path)
    p.add_argument('--blender',default='blender')
    p.add_argument('--device',default='CPU')
    p.add_argument('--samples',type=int,default=128)
    p.add_argument('--quality',type=float,default=2.36)
    p.add_argument('--size',type=int,default=100)
    p.add_argument('--roles',nargs='+',choices=PLAN,default=list(PLAN))
    p.add_argument('--only',choices=['views','armed','both'],default='both')
    a=p.parse_args()
    here=Path(__file__).resolve().parent
    root=a.out.resolve()
    root.mkdir(parents=True,exist_ok=True)
    def render(script,source,dest,editing=False):
        print('Rendering',dest,flush=True)
        arg=[a.blender,'-b','--factory-startup','--python-exit-code','3','-P',str(here/script),'--',
             str(source),str(dest),'--size',str(a.size),'--samples',str(a.samples)]
        if not editing:arg+=['--device',a.device]
        with (root/(dest.name+'.log')).open('w') as log:
            subprocess.run(arg,check=True,stdout=log,stderr=subprocess.STDOUT)
        print('Wrote',dest.name,dest.stat().st_size,flush=True)
    for style in ['views','armed']:
        if a.only not in [style,'both']:continue
        path=root/(style+'-data');path.mkdir(exist_ok=True)
        prints=root/('Turnarounds' if style=='views' else 'Poses');prints.mkdir(exist_ok=True)
        for name,key in zip(NAMES,PLAN):
            if key not in a.roles:continue
            dump(key,key,path,a.quality,'plate' if style=='views' else 'signature')
            render('sheets.py' if style=='views' else 'studio.py',path/(key+'.npz'),prints/(name+'.png'))
        if style=='views' and all((path/(k+'.npz')).exists() for k in PLAN):
            render('sheets.py',path,root/'Wanderers-Turnarounds.blend',True)
if __name__=="__main__":main()
