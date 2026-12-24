"""Build the self-hosted GitHub Pages edition in a separate directory.

All paths are project-relative. This does not publish or access a Git remote.
The offline version continues to use the original assets and sound bank.
"""
import argparse, base64, gzip, hashlib, json, re, subprocess
from pathlib import Path
import build

here=build.base
web=here/'web'
release=json.loads((here/'package.json').read_text())['version']

def compact(obj):
    return json.dumps(obj,separators=(',',':'),ensure_ascii=False)

def assignment(src, key):
    a=src.index(key+'=')+len(key)+1
    return json.JSONDecoder().raw_decode(src,a)[0]

def model_block(group):
    """Repack a single-use export. No rounding or changes to the mesh order.

    Each row is a vertex, an index or a complete animation frame. Adjacent
    rows share many attributes. Store the difference between corresponding
    bytes, grouped by column, so that repeated patterns fit gzip's window.
    A single JSON line records the original layout and the untouched fields.
    """
    columns=bytearray()
    fields=[]

    def encode(path, stride):
        node=group
        for k in path[:-1]:
            node=node[k]
        raw=base64.b64decode(node[path[-1]],validate=True)
        if not raw or len(raw)%stride:
            raise ValueError(f'Invalid {path} stride {stride}')
        node[path[-1]]=None
        fields.append([path,stride,len(raw)])
        for i in range(stride):
            lane=raw[i::stride]
            columns.append(lane[0])
            columns.extend((b-a)&255 for a,b in zip(lane,lane[1:]))

    if 'model' in group:
        encode(['model','poses'],group['model']['stride']*4)
    for name,piece in group.get('Wardrobe',{}).items():
        encode(['Wardrobe',name,'v'],13)
        encode(['Wardrobe',name,'i'],2)
        if piece.get('wink'):
            encode(['Wardrobe',name,'wink'],6)
    for bank in ('figures3D','realmFigures'):
        for name,piece in group.get(bank,{}).items():
            encode([bank,name,'vertices'],14)
            encode([bank,name,'indices'],piece['indexSize'])
    header=compact([group,fields]).encode()+b'\n'
    # Different Python/zlib builds can use different host OS tags. A changed
    # tag alone invalidates four large, otherwise identical Beta asset URLs.
    payload = bytearray(gzip.compress(header+columns,compresslevel=6,mtime=0))
    payload[9] = 255  # RFC 1952 OS = unknown, same as the published model bank
    return bytes(payload)

def write_site(dest, channel="play"):
    if channel not in ("play","beta","dev"):
        raise ValueError("unknown save channel")
    if dest.exists() and any(dest.iterdir()):
        raise SystemExit('Choose a new or empty output directory.')
    (dest/'assets').mkdir(parents=True,exist_ok=True)
    (dest/'.nojekyll').touch()
    (dest/'licenses.txt').write_text(build.licenses())
    blocks={}
    def publish(name,ext,data):
        sha=hashlib.sha256(data).hexdigest()[:16]
        path=f'assets/{name}.{sha}.{ext}'
        (dest/path).write_bytes(data)
        return path
    def block(name,data):
        blocks[name]=[publish(name,'bin',data),len(data)]
        print(name,len(data))

    # The runtime builds geometry from the new wardrobe. The old actor's
    # static mesh is not needed, but all its animation channels are retained.
    model=assignment((here/'../scene/knight.js').read_text(),'model')
    poses={k:model[k] for k in ('moves','parts','stride','poses')}
    wardrobe=(here/'wardrobe.js').read_text()
    parts={
        'motion':dict(model=poses),
        'heroes':{k:assignment(wardrobe,k) for k in ('Gallery','Wardrobe')},
        'friends':dict(figures3D=assignment((here/'figures.js').read_text(),'figures3D')),
        'visitors':dict(realmFigures=assignment((here/'visitors.js').read_text(),'realmFigures')),
    }
    for name,group in parts.items():
        block(name,model_block(group))
    textures={key:str(f) for key,f in build.artwork().items()}
    assert len(textures)==122
    buf=subprocess.run(['node',str(web/'textures.cjs')],input=compact(textures).encode(),
                       stdout=subprocess.PIPE,check=True).stdout
    block('items',buf)
    banks={'soundBank':assignment((here/'../grove/score/music.js').read_text(),'window.soundBank'),
           'realmMusic':assignment((here/'realm-music.js').read_text(),'window.realmMusic')}
    banks['realmMusic']['town']=assignment((here/'town-music.js').read_text(),'window.realmMusic.town')
    banks['soundBank']=build.music_only(banks['soundBank'])
    extra=build.score_files(publish)
    banks['realmMusic']=build.realm_tracks(banks['realmMusic'],extra)
    for bank in banks.values():
        for name,value in bank.items():
            if len(value)<50000:
                continue
            assert re.fullmatch('[a-z_0-9]+',name)
            bank[name]=publish(name,'mp3',base64.b64decode(value,validate=True))

    # Preserve the same source order and classic global bindings as index.html.
    # The title module already owns the one shared Three.js instance.
    skip={'three.js','knight.js','wardrobe.js','figures.js','visitors.js','music.js','realm-music.js','town-music.js'}
    code=[f'window.{key}={compact(value)}' for key,value in banks.items()]
    code+=['const {model,Gallery,Wardrobe,figures3D,realmFigures}=window.travelModels\ndelete window.travelModels']
    recordings=build.recordings(publish)
    for entry in build.list_sources('index.html'):
        if entry.suffix=='.js' and entry.name not in skip:
            source=entry.read_text()
            if entry.name=='foley.js':
                source=source.replace('/*FOLEY_FILES*/{}',recordings)
            if entry.name=='score.js':
                source=source.replace('/*SCORE_FILES*/{}',compact(extra))
            code.append(source)
    game="'use strict'\n;\n"+'\n;\n'.join(code)
    path=publish('city','js',game.encode())
    subprocess.run(['node','--check',str(dest/path)],check=True)
    page=(here/'index.html').read_text()
    page=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>\n'+(here/m[1]).read_text()+'\n</style>',page)
    page=re.sub(r'<script src="([^"]+)"></script>\s*','',page)
    meta='<meta name="application-version" content="'+release+'">\n'
    meta+=f'<meta name="farbound-channel" content="{channel}">\n'
    # Share the exact same hashed files, fetched on demand by a guest who opts in.
    guest_audio={'foley':json.loads(recordings),'music':{**banks['soundBank'],**banks['realmMusic'],**extra}}
    subprocess.run(['node',str(web/'crew.cjs'),str(dest)],check=True,input=compact(guest_audio),text=True)
    meta+='<meta name="farbound-guest" content="join.html">\n'
    meta+='<meta name="description" content="和五位冒險者一起出發。自由移動、閃避和戰鬥，在背包拼出專屬招式，探索五個國度。">\n'
    page=page.replace('</head>',meta+'</head>')
    params=compact({'blocks':blocks,'url':path,'version':release})
    page=build.title_screen(build.arrival(page,params,publish),publish)
    if channel=='beta':
        adapter=(web/'beta-storage.js').read_text()
        page=page.replace('<head>','<head><script>'+adapter+'</script>',1)
        if adapter not in page:
            raise ValueError('Missing beta storage adapter')
    (dest/'index.html').write_text(page)
    print(f'v{release} cover HTML and poster bytes (before HTTP compression)',len(page.encode())+(web/'slime.jpg').stat().st_size)
    print('city script and data bytes',len(game.encode())+sum(v[1] for v in blocks.values()))
    print('total',sum(p.stat().st_size for p in dest.rglob('*') if p.is_file()))

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--out',type=Path,default=here.parent/'dist')
    ap.add_argument('--channel',choices=['play','beta','dev'],default='play')
    args=ap.parse_args()
    write_site(args.out,args.channel)

