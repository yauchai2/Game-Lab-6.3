"""Create portable player and developer bundles. Use a new output directory per release."""
import argparse,os,zipfile
from pathlib import Path
import build
root=build.base.parent

def pack(dest,name,files):
    print(name)
    with zipfile.ZipFile(dest/(name+'.zip'),'x',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for f in sorted({Path(os.path.abspath(v)) for v in files}):
            if f.is_file() and not any(part in ('.DS_Store','__pycache__') for part in f.parts):
                z.write(f,name+'/'+f.relative_to(root).as_posix())
    with zipfile.ZipFile(dest/(name+'.zip')) as z:
        assert z.testzip() is None
        print(len(z.namelist()),'files verified')

def sources():
    """Share only the reproducible inputs, never a walk of a working folder."""
    files=[root/name for name in ('.gitignore','README.md','RELEASES.md','Wanderers.md','Star-Knight-City.md','items.js','scene/knight.js')]
    files += [root/'grove'/name for name in ('score/compose.py','score/music.js','score/samples.json','art/critters.py','art/diorama.py','art/crest.png')]
    files += list(build.artwork().values())
    files += list((root/'UI').glob('*.png'))
    patterns=('*.css','*.html','*.js','*.cjs','*.py','*.md','package.json','package-lock.json',
              'vendor/three.js','vendor/three.LICENSE','vendor/interface.css','vendor/ChironGoRoundTC-OFL.txt','vendor/Nunito-OFL.txt','vendor/Phosphor-LICENSE.txt','common/*.js','atelier/*.py','atelier/*.cjs',
              'fixtures/Citadel-v4.json','guide/check.cjs','guide/field.jpg','guide/*.html','guide/*.css','guide/*.js',
              'foley/*.mp3','score/*.mp3','web/type_assets.py','web/*.css','web/*.html','web/*.js','web/*.cjs')
    for glob in patterns:
        files.extend(f for f in build.base.glob(glob) if not f.name.startswith('.'))
    files=sorted({Path(os.path.abspath(f)) for f in files})
    for f in files:
        if not f.is_file() or f.stat().st_size>40000000:
            raise ValueError(f.name)
    return files

if __name__=='__main__':
    arg=argparse.ArgumentParser()
    arg.add_argument('dest',type=Path)
    dest=arg.parse_args().dest
    dest.mkdir(exist_ok=True,parents=True)
    docs=[root/'Wanderers.md',root/'Wanderers-Recipes.md',build.base/'CREDITS.md']
    games=[root/('Wanderers'+suffix+'.html') for suffix in ('','-Atlas','-Heroes','-Codex')]
    for f in docs+games:
        if not f.is_file():
            raise ValueError('Build the offline game and reference first: '+f.name)
    pack(dest,'Wanderers-Source',sources())
    pack(dest,'Wanderers-Play',docs+games)
