"""Offline build. Keep artist source outside the single-file browser release."""
import argparse, base64, re, json, sys
from pathlib import Path

base = Path(__file__).resolve().parent
def licenses():
    return '\n\n'.join((base/'vendor'/n).read_text() for n in ('three.LICENSE','ChironGoRoundTC-OFL.txt','Nunito-OFL.txt','Phosphor-LICENSE.txt'))

def list_sources(html_name):
    page=(base/html_name).read_text(encoding="utf-8")
    return [base/html_name]+[base/p for p in re.findall(r'(?:script src|rel="stylesheet" href)="([^"]+)"',page)]

def artwork():
    files={}
    for folder,pattern in [('../UI','*.png'),('../scene/layers','_7__layer_[23]*.png')]:
        for file in sorted((base/folder).glob(pattern)):
            files[folder+'/'+file.name]=file
    wares=re.search(r"const newWares='([^']+)'",(base/'common/stock.js').read_text())[1].split()
    for key in wares:
        art='wares/'+key+'.png'
        if not (base/art).is_file():raise FileNotFoundError(art)
        del files['../UI/'+key+'.png']
        files[art]=base/art
    assert set(['../UI/G01.png','wares/W24.png','../scene/layers/_7__layer_2_front.png']).issubset(files)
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

def title_screen(page, publish=None):
    folder=base/'title'
    urls={}
    for file in sorted(folder.glob('*.png')):
        if file.name=='zh.png':continue  # Retired localized logo sheet
        data=file.read_bytes()
        urls[file.stem]=publish('title_'+file.stem,'png',data) if publish else 'data:image/png;base64,'+base64.b64encode(data).decode()
    script=(folder/'screen.js').read_text().replace('/*TITLE_ASSETS*/{}',json.dumps(urls))
    css=(folder/'screen.css').read_text()
    return page.replace('</head>','<style>'+css+'</style></head>').replace('</main>','</main><script>'+script+'</script>',1)

def release(src,out,plan=False):
    template=(base/src).read_text()
    def script(m):
        code=(base/m[1]).read_text()
        assert '</script' not in code.lower(),m[1]
        return '<script>\n'+code+'\n</script>'
    page=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>\n'+(base/m[1]).read_text()+'\n</style>',template)
    if not plan:
        files={p:'data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode() for p,f in artwork().items()}
        page=page.replace('</head>','<script>window.embedded='+json.dumps(files,separators=(',',':'))+';</script>\n</head>')
    page=re.sub(r'<script src="([^"]+)"></script>',script,page)
    assert '<script src=' not in page and 'stylesheet" href=' not in page
    page=page.replace('</body>','<!--\n'+licenses().replace('--','- -')+'\n-->\n</body>')
    if src=='index.html':page=title_screen(arrival(page))
    out.write_text(page)
    print(out.name, out.stat().st_size)

def codex(out):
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
    art={p.stem:data(p) for key,p in artwork().items() if 'scene/' not in key}
    assert len(art)==72
    page=page.replace('const illustrations={}', 'const illustrations='+json.dumps(art,separators=(',',':')))
    page=page.replace('../../Wanderers.html','Wanderers.html')
    assert '<script src=' not in page and 'const illustrations={}' not in page
    out.write_text(page)
    print(out.name,out.stat().st_size)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--out',type=Path,default=base.parent)
    opts=p.parse_args()
    opts.out.mkdir(exist_ok=True,parents=True)
    release('index.html',opts.out/'Wanderers.html')
    release('photo.html',opts.out/'Wanderers-Heroes.html',True)
    if (base/'plan.html').is_file():
        release('plan.html',opts.out/'Wanderers-Atlas.html',True)
    if (base/'guide/index.html').is_file():
        codex(opts.out/'Wanderers-Codex.html')

