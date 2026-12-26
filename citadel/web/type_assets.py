"""Optional typography rebuild. Pass ChironGoRoundTC[wght].ttf and Nunito[wght].ttf from Google Fonts
and optionally @phosphor-icons/core (2.1.1) package directory. Requires fonttools + brotli.
Sources: google/fonts at ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9, ofl/{chirongoroundtc,nunito}.
Run with --check and no TTFs to validate the embedded Latin, Han and guest fonts.
Uses the same Node label compiler as the portable build. No font service at runtime.
"""
import base64,sys,re,subprocess
from pathlib import Path
from io import BytesIO
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

base=Path(__file__).resolve().parents[1]
vendor=base/'vendor'
chars=set(chr(i) for i in range(32,127))
for folder in (base,base/'common',base/'guide',base/'web',base/'title'):
    for f in folder.iterdir():
        if f.suffix in ('.js','.html','.css') and f.stat().st_size<2000000:
            chars.update(f.read_text())
chars.update((base.parent/'items.js').read_text())
chars.update('FARBOUND國風渡城冒險設定調音樂音效環境傷害數字減少動態遊戲指南更多返回')
guest=set(subprocess.check_output(['node',str(base/'web'/'crew.cjs'),'--alphabet'],text=True))
chars.update(guest)
def verify(name,alphabet,raw):
    cmap=TTFont(BytesIO(raw)).getBestCmap()
    # Standalone icons outside Chiron use the platform's symbol font. New
    # punctuation and the entire second player's UI still need real glyphs.
    symbols='↵↻≋☰♛⚑❄➤' if name in ('Han','U+007F-10FFFF') else ''
    required={ord(c) for c in alphabet if not c.isspace() and c not in symbols}
    missing=sorted(required.difference(cmap))
    if missing:
        raise SystemExit(name+' missing '+''.join(map(chr,missing)))
    print(name,len(required),'glyphs,',len(raw),'bytes')

if sys.argv[1:]==['--check']:
    latin,han=re.findall(r"font/woff2;base64,([^']+)",(vendor/'interface.css').read_text())
    verify('Latin',(chr(i) for i in range(32,127)),base64.b64decode(latin))
    verify('Han',(c for c in chars if ord(c)>126),base64.b64decode(han))
    verify('Guest',guest,(vendor/'guest-type.woff2').read_bytes())
    sys.exit(0)

han,latin=map(Path,sys.argv[1:3])
icons=Path(sys.argv[3]) if len(sys.argv)>3 else None
encode=lambda b:base64.b64encode(b).decode('ascii')
css=['/* Nunito and Chiron GoRound TC, SIL OFL 1.1. Phosphor Icons 2.1.1, MIT. See vendor licenses. */']
# Use the same pair for DOM and canvas, with Latin numbers in both languages.
for tt,points,coverage,weight in [
    (latin,range(32,127),'U+0020-007E',900),
    (han,sorted(ord(c) for c in chars if ord(c)>126),'U+007F-10FFFF',900),
    (han,sorted(map(ord,guest)),None,900)
]:
    font=TTFont(tt,recalcTimestamp=False)
    opt=subset.Options()
    opt.hinting=False
    opt.layout_features=['kern','locl','liga','tnum']
    sub=subset.Subsetter(opt)
    sub.populate(unicodes=points)
    sub.subset(font)
    instantiateVariableFont(font,{'wght':(400,weight)},inplace=True)
    font.flavor='woff2'
    buf=BytesIO()
    font.save(buf)
    verify(coverage or 'Guest',map(chr,points),buf.getvalue())
    if coverage is None:
        (vendor/'guest-type.woff2').write_bytes(buf.getvalue())
        continue
    css.append("@font-face{font-family:Travel;src:url('data:font/woff2;base64,"+encode(buf.getvalue())+
               "') format('woff2');font-display:swap;font-weight:400 "+str(weight)+";unicode-range:"+coverage+"}")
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
print('Icons',len(library))
