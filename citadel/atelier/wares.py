"""Original miniature inventory meshes for Wanderers. Requires Blender 5.
blender -b --factory-startup -P citadel/atelier/wares.py -- <new output folder> [item ids]
Coordinates are backpack cells from the upper left, with depth toward the lens.
A separate orthographic studio scene is kept for each piece.
"""
import bpy,math,sys,json
from pathlib import Path
from math import pi,cos,sin,tau
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'grove'/'art'))
import diorama as di
sys.path.insert(0,str(Path(__file__).resolve().parent))
from png_export import strip_stamps
opts=sys.argv[sys.argv.index('--')+1:]
out=Path(opts[0]).resolve()
out.mkdir(exist_ok=True,parents=True)
catalog=json.loads((root/'items.js').read_text().split('=',1)[1].rstrip(' ;\n'))
tile={i['id']:(i['width'],i['height']) for i in catalog['items']}
gold=di.mat('ffab16',.38,.29)
sun=di.mat('ffcc28',.26,.29)
silver=di.mat('c2d6ed',.23,.27)
light=di.mat('e4f4ff',.18,.19)
brass=di.mat('ac5620',.22,.38)
ink='302136'
wood='9a4521'
umber='6e2f22'
cream='fff3bf'
scarlet='de2328'
navy='253664'
aqua='0e9a91'
sea='04cde1'
blue='1065c7'
iris='773bd7'
jade='14bf61'
leaf='77c432'
def xyz(x,y,d=0):return (x-X,-d,Y-y)
def box(c,x,y,w,h,d=0,z=.16,b=.048,a=0):
    return di.cube(xyz(x,y,d),(w,z,h),c,b,(0,a,0))
def oval(c,x,y,w,h=None,d=0,z=None,a=0):
    return di.ball(xyz(x,y,d),(w,z or w,h or w),c,(0,a,0))
def pin(c,x,y,r,d=0,z=.09,n=32):
    return di.rod(xyz(x,y,d-z*.5),xyz(x,y,d+z*.5),r,c,min(z*.31,r*.18),n)
def loop(c,x,y,r,t,d=0):
    return di.ring(xyz(x,y,d),r,t,c,(0,1,0))
def stick(c,x,y,x1,y1,t,d=0,r=None):
    return di.rod(xyz(x,y,d),xyz(x1,y1,d),t,c,min(.032,t*.31),24,r)
def trim(c,t,p,d=0):
    return di.path([xyz(x,y,d) for x,y in p],t,c)
def cut(c,p,d=0,z=.13,b=.025):
    # Create a closed convex or concave extruded profile with a soft rim.
    poly=[(u,-v) for u,v in p]
    area=sum(u*poly[(j+1)%len(poly)][1]-v*poly[(j+1)%len(poly)][0] for j,(u,v) in enumerate(poly))
    if area<0:poly.reverse()
    return di.emboss(*xyz(0,0,d+z*.5),poly,z,c,b)
def gem(x,y,r,c,d=.15):
    mat=di.mat(c,.32,.15)
    pin(gold,x,y,r,d,r*.57,12)
    loop(sun,x,y,.831*r,.121*r,d+r*.28)
    pin(mat,x,y,r*.778,d+r*.46,r*.674,8)
    oval('fffcee',x-r*.332,y-r*.39,r*.176,r*.101,d+r*.787,r*.07,-.658)
def bar(x,y,r=.163,d=0):
    stick(gold,x,y-.081,x,y+.081,r,d)
def grip(x,y,end,r=.129,c=wood):
    stick(c,x,y,x,end,r)
    for s in [y,end]:bar(x,s,r*1.292)
def head(x,y,c):
    cut(c,[(x,y-.431),(x+.289,y+.093),(x,y+.333),(x-.289,y+.093)])
    cut(light,[(x,y-.369),(x-.232,y+.091),(x,y+.266)],.093,.042)
def glove(x,y,c,d=0,s=1,r=.98):
    oval(c,x,y,.33*r,.38*r,d,.242*r)
    oval(c,x-.283*s*r,y+.096*r,.142*r,.218*r,d,.13*r,-.465*s)
    box(navy,x,y+.283*r,.583*r,.199*r,d+.114*r,.161*r,.053)
    box(sun,x,y+.201*r,.608*r,.071*r,d+.166*r,.11*r,.032)

def weapon(k):
    if k=='W01':
        oval(di.mat('1284f7',.27,.177),.5,.49,.398,.398,.01,.323)
        loop(gold,.5,.5,.404,.047)
        trim('42e3fd',.037,[(.249,.591),(.374,.49),(.574,.566),(.739,.452)],.314)
        oval('e7ffff',.356,.27,.102,.051,.28,.036,-.605)
    if k=='W02':
        grip(.5,1.175,1.823,.117)
        cut(jade,[(.5,.073),(.729,.455),(.68,1.228),(.32,1.228),(.271,.455)])
        cut('80fd95',[(.5,.093),(.309,.481),(.335,1.104),(.5,.936)],.076,.032)
        box(gold,.5,1.19,.8,.181,.076,.144)
        gem(.5,1.19,.147,'00b94b',.164)
    if k in ('W05','W06'):
        elite=k=='W06'
        grip(1.5,.732,2.778 if elite else 1.766,.18,navy if elite else wood)
        if elite:
            for j in range(6):bar(1.5,1.596+.159*j,.188)
        box('2254a7' if elite else 'be5b2a',1.5,.51,2.214,.679,0,.721,.112)
        for x in [.431,2.569]:
            box(silver if elite else 'eb9744',x,.51,.657,.842,.021,.761,.103)
            box(sun,x+(.299 if x<1 else -.299),.51,.149,.792,.04,.812,.049)
        pin(gold,1.5,.526,.417,.342,.192)
        pin(navy if elite else scarlet,1.5,.526,.321,.446)
        if elite:cut(sun,[(1.54,.243),(1.293,.573),(1.475,.573),(1.411,.808),(1.731,.424),(1.559,.424),(1.649,.243)],.517,.074)
        else:
            for j in range(2):loop(sun,1.5,.51,.084+j*.098,.025,.514)
    if k=='W07':
        grip(1.5,.355,1.811,.137)
        for s in [-1,1]:
            p=[(1.5,.51),(1.5+.45*s,.624),(1.5+1.03*s,.338),(1.5+1.412*s,.171)]
            trim(aqua,.162,p)
            trim('52f6cb',.048,p,.146)
            stick(sun,1.5+1.346*s,.149,1.5,.947,.028)
        box('167180',1.5,.979,.377,1.056,.116,.215,.083)
        gem(1.5,.566,.268,'00ddcf',.228)
    if k=='W10':
        box('4c1965',1.019,1.007,1.601,1.684,-.143,.294,.097)
        box('ffe4ac',1.015,1.068,1.568,1.697,-.051,.221,.076)
        box('7b38bc',.998,.939,1.693,1.656,.084,.272,.123)
        box('571573',.284,.974,.283,1.704,.107,.301,.094)
        box(gold,.427,.943,.061,1.596,.222,.054,.018)
        for y in [.254,1.613]:
            box(sun,.316,y,.371,.143,.243,.053,.023)
            cut(gold,[(1.431,y-.116),(1.817,y-.116),(1.817,y+.244)],.241,.066)
        loop(gold,1.131,.915,.388,.069,.242)
        gem(1.131,.915,.285,'ec69ff',.239)
        cut(scarlet,[(.679,1.774),(1,1.774),(1,1.992),(.83,1.893),(.679,1.992)],.023)
    if k=='W11':
        glove(1.05,.905,'de3122',r=2.01)
        oval(cream,1.072,1.018,.197,.156,.486,.054)
        for j in [-1,0,1]:oval(cream,1.067+j*.215,.809-.112*(j==0),.072,.102,.493,.044,.382*j)
    if k=='W12':
        box('ba2726',1,1,1.44,1.617,0,.581,.161)
        for y in [.34,1.659]:
            box(wood,1,y,1.743,.389,.04,.627,.147)
            box(sun,1,y,1.781,.134,.065,.685,.052)
            for x in [.393,.971,1.556]:oval(cream,x,y,.039,.039,.421,.028)
        for j in range(4):
            x=.303+j*.347
            stick(cream,x,1.537 if j%2 else .47,x+.347,.47 if j%2 else 1.537,.048,.329)
        for s in [-1,1]:
            stick(gold,1+.47*s,2.007,1-.526*s,2.76,.097,s*.055)
            oval('d54a25',1-.534*s,2.761,.169,.169,s*.055)


    if k=='W13':
        for a in [0,1]:
            p=[(.573,.117),(.848,.735),(.619,1.481),(.489,1.512),(.193,.828)]
            q=[(.529,.19),(.263,.807),(.524,1.491),(.487,.821)]
            shape=lambda pts:[(1.999-y,1.997-x) for x,y in pts] if a else pts
            cut('64cf19',shape(p))
            cut('d5ed59',shape(q),.069,.046)
        gem(.537,1.448,.368,'18ab55')
    if k=='W14':
        grip(.517,.308,2.812,.158)
        for j in range(4):stick('d26e34',.371,1.71+j*.229,.652,1.867+j*.229,.047,.134)
        cut('ef4c41',[(.486,.187),(.986,.291),(1.617,.106),(1.758,.348),(1.741,.668),(1.618,.916),(1.044,.74),(.562,.758)])
        cut(silver,[(1.432,.175),(1.652,.046),(1.773,.114),(1.937,.528),(1.756,.915),(1.621,.973),(1.427,.837),(1.551,.631),(1.554,.422)],.06,.171,.047)
        box(brass,.527,.462,.52,.667,.102,.224)
        gem(.52,.451,.197,'ef422e',.244)
    if k=='W15':
        grip(.473,.458,2.807,.159,'6826af')
        for y in [1.516,1.675]:bar(.473,y,.201)
        cut(silver,[(.408,.333),(1.167,.108),(1.961,.187),(2.511,.344),(2.904,.909),(2.23,.65),(1.569,.62),(.667,.888)])
        cut('8351d8',[(.452,.356),(1.16,.064),(1.751,.132),(2.269,.215),(2.617,.458),(2.837,.814),(2.203,.46),(1.57,.389),(.606,.704)],.085,.094)
        gem(.517,.473,.359,'7739cc',.18)
    if k=='W16':
        grip(.475,.655,2.823,.167,scarlet)
        trim(gold,.114,[(.475,.771),(.632,.295),(1.115,.177),(1.476,.515),(1.485,.996)])
        gem(.477,.65,.347,'ed2435')
        bar(.475,1.651,.194)
        oval(gold,1.49,1.791,.133)
        oval(aqua,1.49,1.396,.331,.348)
        stick(aqua,1.49,1.411,1.49,1.714,.337,r=.399)
        bar(1.49,1.69,.418)
        gem(1.49,1.445,.166,'6cfdf4',.356)
    if k=='W19':
        grip(.464,1.189,1.792,.16,'bc672b')
        for s in [1,-1]:
            shape=lambda p:[(x,1.5+s*(y-1.5)) for x,y in p]
            trim(wood,.132,shape([(.467,1.278),(.327,.866),(.497,.561),(1.214,.398),(1.766,.218)]))
            cut('0bb579',shape([(.334,.917),(.154,.625),(.403,.266),(1.135,.197),(1.807,.063),(1.642,.547),(1.052,.773),(.877,.633)]),.087)
            trim('bcf241',.057,shape([(.41,.692),(.828,.482),(1.369,.366),(1.743,.155)]),.183)
            pin(sun,1.713,1.186*s+1.5,.108,.157)
        gem(.481,1.502,.243,'12be73',.187)
    if k=='W20':
        trim('9044cb',.209,[(.486,.467),(.486,1.249),(.92,1.559),(1.5,1.58),(2.076,1.559),(2.517,1.249),(2.517,.467)])
        for x in [.486,2.519]:gem(x,.475,.375,'f37ee8',.193)
        gem(1.5,1.527,.361,'6e23ad',.204)
    if k in ('W21','W22'):
        lightning=k=='W22'
        for s in [-1,1]:
            shape=lambda p:[(1.5+(1 if lightning else -1)*s*(x-1.5),1+s*(y-1)) for x,y in p]
            if lightning:
                cut('ed5c37',shape([(.067,.124),(.995,.225),(1.076,.425),(1.564,.274),(1.786,.912),(1.439,1.038),(.973,.653),(.821,.912)]))
                cut(sun,shape([(.162,.184),(.867,.328),(.991,.589),(.818,.528),(.73,.577)]),.097,.052)
            else:
                cut('0093a7',shape([(.045,.116),(.835,.266),(1.421,.184),(1.74,.592),(1.496,.951),(.98,.735),(.543,.729)]))
                cut('7df2d7',shape([(.117,.175),(.534,.348),(.979,.378),(1.472,.276),(1.558,.502),(1.2,.594),(.551,.482)]),.09,.066)
        gem(1.497,.999,.341,'ed9423' if lightning else '1acdde',.177)
    if k=='W23':
        pts=[(.497,.538),(.451,1.441),(1.487,1.51),(1.57,2.53),(2.5,2.475)]
        for (x,y),(x1,y1) in zip(pts,pts[1:]):
            stick('df333a',x,y,x1,y1,.17)
            stick(sun,x,y,x1,y1,.076,.137)
        for x,y in pts:
            loop('e52c47',x,y,.275,.133,.073)
            gem(x,y,.208,'ff872c',.157)
    if k=='W24':
        loop(navy,1.5,1.5,1.104,.285,.041)
        loop(gold,1.5,1.5,1.304,.046,.247)
        loop(sun,1.5,1.5,.914,.054,.237)
        for j in range(8):
            a=tau*j/8
            gem(1.5+1.141*cos(a),1.5+1.141*sin(a),.246 if j%2 else .341,'ed65f5' if j%2 else '43d4fc',.296)

def supplies(k):
    if k=='A02':
        cut('419629',[(.351,1.071),(.217,.663),(.503,.22),(1.116,.112),(1.517,.144),(1.847,.089),(1.767,.599),(1.473,.847)],.01,.202)
        oval('408616',1,1.091,.874,.85,0,.541)
        oval('18243a',1,1.177,.707,.718,.384,.316)
        loop('82d41f',1,1.133,.722,.099,.532)
        gem(1,.418,.212,'0cab5c',.616)
    if k=='A03':
        cut('22598e',[(1.127,.137),(1.593,.069),(1.879,.213),(2.165,.213),(2.434,.07),(2.878,.227),(2.734,.718),(2.84,1.741),(2,1.945),(1.162,1.709),(1.269,.682)],.016,.518,.106)
        cut('348fcd',[(1.164,.576),(2.013,.403),(2.81,.572),(2.736,1.222),(1.987,1.612),(1.284,1.221)],.243,.213,.062)
        for j in range(2):
            trim('60bded',.052,[(1.267,.696+.218*j),(1.99,1.038+.218*j),(2.736,.696+.218*j)],.368)
        trim(gold,.079,[(1.141,.546),(1.618,.323),(1.972,.47),(2.4,.365),(2.848,.561)],.391)
        box(wood,2,1.553,1.667,.233,.284,.088)
        gem(2,1.558,.194,'d43826',.389)
        oval(silver,.736,.509,.627,.413,.082,.367)
        trim(sun,.064,[(.101,.548),(.29,.733),(.691,.832),(1.169,.755)],.266)
        pin(gold,.714,.436,.132,.461)
    if k=='A04':
        cut('7029ac',[(.268,.093),(.719,.19),(.996,.532),(1.273,.169),(1.777,.085),(1.575,1.226),(1.926,2.82),(1,2.92),(.07,2.807),(.468,1.213)],-.126,.379,.118)
        cut('aa50e3',[(.986,.941),(1.496,2.801),(.562,2.801)],.102)
        for s in [-1,1]:
            stick('b761e1',1+s*.52,.282,1+s*.723,1.203,.194,.01)
            trim(cream,.079,[(1+s*.427,.19),(1+s*.288,.504),(1,.638)],.137)
        box(navy,1,1.063,1.218,.242,.094,.211)
        trim(sun,.07,[(.112,2.712),(.663,2.778),(1.214,2.823),(1.87,2.713)],.143)
        gem(1,.649,.216,'2ae0ef',.243)
    if k=='A05':
        box(wood,.534,.965,.78,1.575,.045,.43,.125)
        box('cd6e37',1,1.545,1.691,.566,.071,.415,.189)
        box(umber,.993,1.809,1.796,.216,.043,.487,.071)
        box('ae5224',.504,.273,.92,.381,.104,.42,.133)
        box('fbecbb',.499,.169,.929,.213,.179,.395,.071)
        for j in range(3):oval(light,.357+j*.043,.58+j*.154,.318,.102,.345+j*.033,.074,.541)
        gem(.614,1.088,.169,'e04b21',.311)
    if k=='A06':
        for j,s in enumerate([1,-1]):
            glove(.54+j*.912,.431,cream,s=s)
            box(blue,.54+j*.912,.757,.626,.262,.123,.224,.067)
            pin(gold,.54+j*.912,.751,.089,.262)
    if k=='A07':
        cut('a11822',[(.237,.214),(.162,1.936),(.58,1.853),(.999,1.922),(1.238,2.591),(1.831,2.887),(1.739,.317),(.994,.078)],.044,.216,.068)
        cut('ee2b2d',[(.322,.268),(.401,1.629),(.941,1.841),(1.211,1.916),(1.644,2.669),(1.518,.61),(.95,.32)],.115)
        trim('ff725f',.071,[(.592,.473),(.568,1.035),(.68,1.549)],.179)
        trim('f73932',.211,[(.35,.423),(1,.252),(1.648,.398)],.226)
        gem(1,.512,.247,'db2123',.436)
    if k=='R03':
        for j in range(18):
            a=pi*j/17
            loop(gold,.5-.369*cos(a),.124+.917*sin(a),.072,.034)
        loop(sun,.5,1.094,.117,.062,.022)
        gem(.5,1.511,.37,'ef7413',.139)
    if k=='C02':
        oval(di.mat('1a71ec',.257,.137),.5,.604,.389,.357,0,.266)
        oval('99e4ff',.353,.481,.106,.042,.233,.034,-.683)
        oval('ddf9ff',.74,.681,.035,.081,.187,.032,.477)
        box(brass,.5,.158,.373,.234,0,.197,.04)
        bar(.5,.248,.26)
        cut(cream,[(.5,.405),(.632,.647),(.617,.738),(.56,.795),(.434,.791),(.367,.748),(.373,.644)],.26,.066,.043)
    if k=='C06':
        cut('ffe39d',[(.045,.11),(1.948,.11),(1.948,.371),(1.813,.503),(1.948,.651),(1.948,.897),(.045,.897),(.045,.641),(.177,.493),(.045,.369)],.026,.156)
        for j in range(5):pin('bb582a',1.436,.231+.14*j,.043,.123)
        pin(scarlet,.809,.498,.298,.122)
        loop(sun,.809,.498,.226,.031,.157)
        trim(cream,.04,[(.685,.519),(.751,.593),(.953,.407)],.19)
    if k=='M01':
        oval(wood,.5,.622,.391,.324,0,.287)
        cut('d28439',[(.306,.419),(.106,.092),(.359,.13),(.516,.041),(.736,.143),(.891,.096),(.686,.453)])
        bar(.503,.416,.292)
        gem(.5,.693,.182,'ff9b28',.293)
    if k=='M04':
        stick(wood,.5,.2,.5,1.8,.259)
        for y in [.188,1.81]:stick('c56322',.5,y-.115,.5,y+.115,.447)
        for j in range(7):
            stick(gold if j%3 else sun,.5,.337+j*.203,.5,.547+j*.203,.334)
        for j in range(2):stick(sun,.212,.886+j*.142,.811,.578+j*.142,.047,.334)
    if k=='S09':
        pin('112477',.5,.523,.471,.001,.163,10)
        pin('225cc8',.5,.456,.434,.089,.132,10)
        p=[(.239,.365),(.5,.235),(.76,.365),(.72,.584),(.5,.805),(.281,.567)]
        cut(cream,p,.166,.086,.019)
        cut('3b77dd',[(.5+.62*(x-.5),.465+.62*(y-.465)) for x,y in p],.221,.023)
        box(cream,.5,.475,.078,.303,.248,.034,.016)

def studio(k):
    global X,Y
    w,h=tile[k];X=w/2;Y=h/2
    sc=bpy.data.scenes.new('Travel Goods • '+k)
    bpy.context.window.scene=sc
    sc.render.engine='CYCLES'
    sc.cycles.samples=24
    sc.cycles.use_denoising=True
    sc.cycles.max_bounces=5
    sc.render.resolution_x=256*w;sc.render.resolution_y=256*h
    sc.render.resolution_percentage=100
    sc.render.film_transparent=True
    sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
    sc.render.filepath=str(out/(k+'.png'))
    sc.world=bpy.data.worlds.new('Morning light');sc.world.use_nodes=True
    b=sc.world.node_tree.nodes.get('Background')
    b.inputs[0].default_value=di.rgb('e4e5ff');b.inputs[1].default_value=.787
    sc.view_settings.view_transform='Khronos PBR Neutral'
    sc.view_settings.exposure=-.107
    bpy.ops.object.camera_add(location=(.033,-10,.325))
    cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=max(w,h)
    cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
    di.light((-3.941,-4.423,5.461),727,3.85,'ffe8cb',(0,0,0))
    di.light((4.112,-2.574,2.64),193,3.22,'e1ecff',(0,0,0))
    di.light((.293,2.28,3.113),410,2.17,'ffe69f',(0,0,0))
    if k.startswith('W'):weapon(k)
    else:supplies(k)
    assert len(sc.objects)>4,k
    bpy.ops.render.render(write_still=True)
    strip_stamps(sc.render.filepath)
    print('STOCKED',k,flush=True)
    return sc

if __name__=='__main__':
    keys=opts[1:] or 'W01 W02 W05 W06 W07 W10 W11 W12 W13 W14 W15 W16 W19 W20 W21 W22 W23 W24 A02 A03 A04 A05 A06 A07 R03 C02 C06 M01 M04 S09'.split()
    for index,k in enumerate(keys):
        sc=studio(k)
        if not index:first=sc
    if len(opts)==1:
        bpy.context.window.scene=first
        path=out/'Wanderers-Wares.blend'
        if not path.exists():bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)

