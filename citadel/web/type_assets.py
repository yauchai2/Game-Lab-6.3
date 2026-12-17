"""Optional typography rebuild. Pass the Noto Sans TC variable TrueType file
and optionally @phosphor-icons/core (2.1.1) package directory. Requires fonttools + brotli.
There is no font service, tracker or remote dependency at runtime.
"""
import base64,sys,re
from pathlib import Path
from io import BytesIO
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

base=Path(__file__).resolve().parents[1]
vendor=base/'vendor'
tt=Path(sys.argv[1])
icons=Path(sys.argv[2]) if len(sys.argv)>2 else None
chars=set(chr(i) for i in range(32,127))
for folder in (base,base/'common',base/'guide',base/'web',base/'title'):
    for f in folder.iterdir():
        if f.suffix in ('.js','.html','.cjs','.css') and f.stat().st_size<2000000:
            chars.update(f.read_text())
chars.update((base.parent/'items.js').read_text())
chars.update('FARBOUND國風渡城冒險設定調音樂音效環境傷害數字減少動態遊戲指南更多返回')
font=TTFont(tt,recalcTimestamp=False)
opt=subset.Options()
opt.hinting=False
opt.layout_features=['kern','locl','liga']
sub=subset.Subsetter(opt)
sub.populate(text=''.join(sorted(chars)))
sub.subset(font)
instantiateVariableFont(font,{'wght':(400,900)},inplace=True)
font.flavor='woff2'
buf=BytesIO()
font.save(buf)
encode=lambda b:base64.b64encode(b).decode('ascii')
css=['/* Noto Sans TC, SIL OFL 1.1. Phosphor Icons 2.1.1, MIT. See vendor licenses. */',
     "@font-face{font-family:Travel;src:url('data:font/woff2;base64,"+encode(buf.getvalue())+"') format('woff2');font-display:swap;font-weight:400 900}"]
css.append(':root{--type:Travel,sans-serif}body,button,input,textarea,select,option,kbd,code,pre,samp{font-family:var(--type)}')
if icons is None:
    # A font-only rebuild keeps the licensed icon set byte-for-byte.
    target=vendor/'interface.css'
    glyphs=[line for line in target.read_text().splitlines() if line.startswith('.ink.')]
    assert glyphs
    target.write_text('\n'.join(css+glyphs)+'\n')
    sys.exit(0)
library={'camera':'camera','music':'music-notes-simple','sound':'speaker-high','leaf':'leaf','gear':'gear-six',
         'book':'book-open','adjust':'sliders-horizontal','next':'caret-right','down':'caret-down','close':'x','back':'caret-left',
         'map':'map-trifold','bag':'backpack','sword':'sword','camp':'tent','person':'user-circle',
         'gem':'diamond','potion':'flask','lock':'lock-simple','refresh':'arrows-clockwise',
         'group':'users-three','store':'storefront','house':'house','chart':'chart-bar',
         'info':'info','hint':'lightbulb','boot':'boot','search':'magnifying-glass',
         'run':'person-simple-run','page':'bookmark-simple','chest':'treasure-chest',
         'undo':'arrow-u-up-left','forward':'arrow-right','heart':'heart','target':'crosshair',
         'tick':'check','scroll':'scroll','rotate':'arrow-clockwise','swap':'arrows-left-right','mail':'envelope-simple','hammer':'hammer',
         'skills':'tree-structure','ticket':'ticket','compass':'compass','flame':'campfire','link':'link',
         'coin':'coins','key':'key','parcel':'package','fountain':'flower-lotus','sign':'flag-pennant','list':'list-checks',
         'caret':'caret-up','trace':'footprints','infoCircle':'question','pause':'pause','eye':'eye','hand':'hand-palm',
         'give':'hand-coins','clock':'clock','wind':'wind','shield':'shield','path':'path','flash':'lightning','leafOutline':'leaf',
         'skip':'skip-forward','play':'play','wrench':'wrench','circle':'circle','arrow':'arrow-up','return':'arrow-bend-up-left'}
for key,name in library.items():
    weight='fill' if key in ('camera','music','sound','leaf','gear') else 'bold'
    svg=icons/'assets'/weight/(name+'-'+weight+'.svg')
    assert svg.exists(),svg
    css.append(".ink."+key+"{--glyph:url('data:image/svg+xml;base64,"+encode(svg.read_bytes())+"')}")
(vendor/'interface.css').write_text('\n'.join(css)+'\n')
print('Glyphs',len(font.getBestCmap()),'bytes',len(buf.getvalue()),'icons',len(library))

