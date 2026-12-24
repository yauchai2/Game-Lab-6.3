"""Offline build. Keep artist source outside the single-file browser release."""
import argparse, base64, re, json, sys, subprocess
from pathlib import Path

base = Path(__file__).resolve().parent
def licenses():
    return '\n\n'.join((base/'vendor'/n).read_text() for n in ('three.LICENSE','ChironGoRoundTC-OFL.txt','Nunito-OFL.txt','Phosphor-LICENSE.txt'))

def list_sources(html_name):
    page=(base/html_name).read_text(encoding="utf-8")
    return [base/html_name]+[base/p for p in re.findall(r'(?:script src|rel="stylesheet" href)="([^"]+)"',page)]

def artwork():
    items=sorted((base/'singles').glob('*.png'))
    expected={f'{k}{n:02}' for k,count in dict(W=33,A=8,R=7,G=27,S=12,T=12,C=7,M=4,H=5).items()
              for n in range(1,count+1)}
    if {f.stem for f in items} != expected:
        raise ValueError('Expected the complete 115-item set including five chapter keepsakes')
    files={'singles/'+f.name:f for f in items}
    for f in sorted((base/'../scene/layers').glob('_7__layer_[23]*.png')):
        files['../scene/layers/'+f.name]=f
    return files

def arrival(page, manifest='null', publish=None):
    folder=base/'web'
    markup=(folder/'arrival.html').read_text()
    for key,ext,mime in [('STAMP','jpg','image/jpeg'),('MOVIE','mp4','video/mp4')]:
        data=(folder/('slime.'+ext)).read_bytes()
        url=publish('slime',ext,data) if publish else 'data:'+mime+';base64,'+base64.b64encode(data).decode()
        markup=markup.replace(key,url)
    startup=(folder/'arrival.js').read_text().replace('/*MANIFEST*/null',manifest)
    assert '</script' not in startup.lower()
    page=page.replace('</head>','<style>'+(folder/'arrival.css').read_text()+'</style></head>')
    return page.replace('</main>','</main>'+markup+'<script>'+startup+'</script>',1)

def lossless(paths):
    # Preserve the dependency-free PNG path for the normal offline build.
    # Web and portable builds already have Node and locked sharp installed.
    items={str(i):p for i,p in enumerate(paths)}
    content=subprocess.run(['node',str(base/'web'/'textures.cjs'),'--lossless'],
        input=json.dumps({i:str(p) for i,p in items.items()}).encode(),stdout=subprocess.PIPE,check=True).stdout
    index,body=content.split(b'\n',1)
    spans=json.loads(index)
    if set(spans)!=set(items) or max(b for a,b in spans.values())!=len(body):
        raise ValueError('Incomplete lossless image bank')
    return {items[i]:body[a:b] for i,(a,b) in spans.items()}

def pictures(files,packed=None):
    return {key:('data:image/webp;base64,'+base64.b64encode(packed[f]).decode() if packed is not None
                 else 'data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode())
            for key,f in files.items()}

def recordings(publish=None, *, cover=False):
    """Package the existing stereo files byte for byte, just like the artwork."""
    paths=sorted((base/'foley').glob('*.mp3'))
    if cover:
        paths=[p for p in paths if p.stem in ('bounce','satchel','tap','smallbell')]
    if not paths or (cover and len(paths)!=4):
        raise ValueError('Missing Foley assets')
    return json.dumps({p.stem:(publish('fx_'+p.stem,'mp3',p.read_bytes()) if publish
        else 'data:audio/mpeg;base64,'+base64.b64encode(p.read_bytes()).decode()) for p in paths},
        separators=(',',':'))

def score_files(publish=None, *, title=False):
    """Keep cover music out of the gameplay bundle and vice versa."""
    # Fail the build for a missing cue or an accidental extra take rather
    # than publishing a dead source URL or unreviewed audio.
    expected={'title','rival','setback','homecoming','postwhale'}
    expected.update(f'realm{ch}-boss' for ch in range(1,5))
    expected.update(f'realm{ch}-battle' for ch in range(2,5))
    paths=sorted((base/'score').glob('*.mp3'))
    actual={p.stem for p in paths}
    if actual!=expected:
        raise ValueError('Unexpected score inventory: '+', '.join(sorted(expected^actual)))
    files={}
    for path in paths:
        name=path.stem.replace('-','_')
        if (name=='title')!=title:
            continue
        data=path.read_bytes()
        if len(data)<32768:
            raise ValueError('Incomplete score file '+path.name)
        files[name]=(publish('score_'+name,'mp3',data) if publish
                     else 'data:audio/mpeg;base64,'+base64.b64encode(data).decode())
    return files

def realm_tracks(bank,extra):
    # Existing editions stay in the source bank, never both in a download.
    return {name:song for name,song in bank.items() if name not in extra}

def music_only(bank):
    return {key:bank[key] for key in ('camp','battle','boss','clear')}

def title_screen(page, publish=None,*,compact=False):
    folder=base/'title'
    files={p.stem:p for p in sorted(folder.glob('*.png')) if p.name!='zh.png'}
    packed=lossless(files.values()) if publish or compact else None
    urls=({k:publish('title_'+k,'webp',packed[p]) for k,p in files.items()} if publish
          else pictures(files,packed))
    script=(folder/'screen.js').read_text().replace('/*TITLE_ASSETS*/{}',json.dumps(urls))
    cover=(base/'foley.js').read_text().replace('/*FOLEY_FILES*/{}',recordings(publish,cover=True))
    script=script.replace('/*COVER_FOLEY*/',cover)
    script=script.replace("/*TITLE_SONG*/'score/title.mp3'",json.dumps(score_files(publish,title=True)['title']))
    script=script.replace('/*SAVE_SLOT*/',(base/'save-slot.js').read_text())
    # The renderer is needed at the title, before the main game wakes up.
    # In either distribution include the vendored copy exactly once.
    three=(base/'vendor'/'three.js').read_text()
    if not publish:
        vendor='<script>\n'+three+'\n</script>'
        if page.count(vendor)!=1:
            raise ValueError('Expected exactly one copy of Three.js')
        page=page.replace(vendor,'',1)
    shapes=json.loads((folder/'chase-shapes.json').read_text())
    if len(shapes['letters'])!=8 or any(len(shapes[k])!=96 or
            any(len(row)!=37 for row in shapes[k]) for k in ('landscape','portrait')):
        raise ValueError('Incomplete chase geometry or animation keys')
    chase=(folder/'chase.js').read_text()
    marker='/*COVER_KEYS*/null'
    if chase.count(marker)!=1:
        raise ValueError('Missing cover key binding')
    chase=chase.replace(marker,json.dumps(shapes,separators=(',',':')))
    script=three+'\n;\n'+chase+'\n;\n'+script
    if '</script' in script.lower():
        raise ValueError('Title code cannot contain an HTML script terminator')
    css=(folder/'screen.css').read_text()
    return page.replace('</head>','<style>'+css+'</style></head>').replace('</main>','</main><script>'+script+'</script>',1)

def release(src,out,plan=False,skill_lab=False,*,beta=False,packed=None):
    template=(base/src).read_text()
    if skill_lab:
        # Use the exact game scripts, including the real skill and audio clocks.
        # Embed the sampler before controls boots. Never read a player's save.
        assert src == 'index.html' and not plan
        tag='<script src="controls.js"></script>'
        assert template.count(tag)==1
        template=template.replace(tag,(base/'skill-lab.html').read_text()+tag)
        template=template.replace('<title>FARBOUND</title>', '<title>FARBOUND · 花溪遺跡試招場</title>')
        template=template.replace('</head>','<script>const rehearsalStorage={getItem(){return null},setItem(){},removeItem(){}}</script></head>')
    extra=score_files()
    def script(m):
        code=(base/m[1]).read_text()
        if m[1]=='realm-music.js':
            bank=json.loads(code.split('window.realmMusic=',1)[1].strip().rstrip(';'))
            code='window.realmMusic='+json.dumps(realm_tracks(bank,extra))
        if m[1]=='foley.js':
            code=code.replace('/*FOLEY_FILES*/{}',recordings())
        if m[1]=='score.js':
            code=code.replace('/*SCORE_FILES*/{}',json.dumps(extra))
        if m[1]=='../grove/score/music.js':
            bank=json.loads(code.split('window.soundBank=',1)[1].strip().rstrip(';'))
            code='window.soundBank='+json.dumps(music_only(bank))
        if skill_lab:
            code=code.replace('localStorage.', 'rehearsalStorage.')
        assert '</script' not in code.lower(),m[1]
        return '<script>\n'+code+'\n</script>'
    page=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>\n'+(base/m[1]).read_text()+'\n</style>',template)
    if not plan:
        files=pictures(artwork(),packed)
        page=page.replace('</head>','<script>window.embedded='+json.dumps(files,separators=(',',':'))+';</script>\n</head>')
    page=re.sub(r'<script src="([^"]+)"></script>',script,page)
    assert '<script src=' not in page and 'stylesheet" href=' not in page
    page=page.replace('</body>','<!--\n'+licenses().replace('--','- -')+'\n-->\n</body>')
    if src=='index.html' and not skill_lab:page=title_screen(arrival(page),compact=packed is not None)
    if beta:
        assert src=='index.html' and not (skill_lab or plan)
        release_id=json.loads((base/'package.json').read_text())['version']
        adapter=(base/'web'/'beta-storage.js').read_text()
        meta=f'<meta name="application-version" content="{release_id}"><meta name="farbound-channel" content="beta">'
        assert page.count('<head>')==1
        page=page.replace('<head>','<head>'+meta+'<script>'+adapter+'</script>',1)
    out.write_text(page)
    print(out.name, out.stat().st_size)

def atlas(out,*,packed=None):
    """A pocket atlas. No storage, fetch or WebGL required."""
    root=base/'guide'
    page=(root/'routes.html').read_text()
    def css(m):
        return '<style>'+(root/m[1]).read_text()+'</style>'
    def script(m):
        text=(root/m[1]).read_text()
        assert '</script' not in text.lower()
        return '<script>\n'+text+'\n</script>'
    page=re.sub(r'<link rel="stylesheet" href="([^"]+)">',css,page)
    page=re.sub(r'<script src="([^"]+)"></script>',script,page)
    art=pictures({p.stem:p for p in sorted((base/'singles').glob('H0[1-5].png'))},packed)
    if len(art)!=5 or page.count('portTiles={}')!=1:
        raise ValueError('Missing map illustrations')
    page=page.replace('portTiles={}','portTiles='+json.dumps(art,separators=(',',':')))
    page=page.replace('</body>','<!--\n'+licenses().replace('--','- -')+'\n-->\n</body>')
    assert '<script src=' not in page and 'rel="stylesheet"' not in page
    out.write_text(page)
    print(out.name,out.stat().st_size)

def codex(out,*,packed=None):
    root=base/'guide'
    page=(root/'index.html').read_text()
    page=page.replace('<link rel="stylesheet" href="../vendor/interface.css">','<style>'+(base/'vendor/interface.css').read_text()+'</style>')
    sheet=(root/'book.css').read_text()
    def data(file):
        fmt='jpeg' if file.suffix=='.jpg' else 'png'
        return 'data:image/'+fmt+';base64,'+base64.b64encode(file.read_bytes()).decode('ascii')
    sheet=sheet.replace('field.jpg',data(root/'field.jpg'))
    page=page.replace('<link rel="stylesheet" href="book.css">','<style>'+sheet+'</style>')
    def include(m):
        text=(root/m[1]).read_text()
        assert '</script' not in text.lower()
        return '<script>\n'+text+'\n</script>'
    page=re.sub(r'<script src="([^"]+)"></script>',include,page)
    art=pictures({p.stem:p for key,p in artwork().items() if 'scene/' not in key},packed)
    assert len(art)==115
    page=page.replace('const illustrations={}', 'const illustrations='+json.dumps(art,separators=(',',':')))
    page=page.replace('href="../index.html"', 'href="'+out.name.removesuffix('-Codex.html')+'.html"')
    assert '<script src=' not in page and 'const illustrations={}' not in page
    out.write_text(page)
    print(out.name,out.stat().st_size)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--out',type=Path,default=base.parent)
    p.add_argument('--skill-lab',action='store_true',help='Only build the standalone twelve-spell rehearsal')
    opts=p.parse_args()
    opts.out.mkdir(exist_ok=True,parents=True)
    if opts.skill_lab:
        release('index.html',opts.out/'FARBOUND-Twelve.html',skill_lab=True)
        sys.exit(0)
    release('index.html',opts.out/'Wanderers.html')
    release('photo.html',opts.out/'Wanderers-Heroes.html',True)
    if (base/'plan.html').is_file():
        release('plan.html',opts.out/'Wanderers-Atlas.html',True)
    if (base/'guide/index.html').is_file():
        codex(opts.out/'Wanderers-Codex.html')
