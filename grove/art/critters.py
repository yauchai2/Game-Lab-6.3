"""Build and render the seven opponents and two companions as articulated 3D figures.
Blender -b --factory-startup -t 5 -P grove/art/critters.py -- <out> look
Blender -b --factory-startup -t 5 -P grove/art/critters.py -- <out> atlas
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from diorama import *
out=Path(targets[0]);out.mkdir(parents=True,exist_ok=True)
preview='look' in targets
kinds=['puddle','hazel','coal','ember','sprig','wisp','tide','crown','bellbee']
dark=mat('2a2636',.02,.48);noir=mat('1a1823',.08,.46);warm=mat('ffe098',.02,.47)
obsidian=mat('27202c',0,.3);poppy=mat('e6281a',.02,.44)
def tube(pts,rs,c,flat=1,faces=12):
    centers=[Vector(p) for p in pts];vv=[];ff=[]
    for k,p in enumerate(centers):
        tangent=(centers[min(k+1,len(centers)-1)]-centers[max(k-1,0)]).normalized()
        a=tangent.cross(Vector((0,1,0)))
        if a.length<.1:a=tangent.cross(Vector((1,0,0)))
        a.normalize();b=tangent.cross(a)
        for i in range(faces):
            u=tau*i/faces
            vv.append(p+rs[k]*(a*cos(u)+b*sin(u)*flat))
            if k:
                n=k*faces
                f=i+n;g=(i+1)%faces+n
                ff.append((f-faces,g-faces,g,f))
    ff.append(list(range(faces-1,-1,-1)));ff.append(list(range(len(vv)-faces,len(vv))))
    o=mesh(vv,ff,c,0)
    sub=o.modifiers.new('Rounded form','SUBSURF');sub.levels=1;sub.render_levels=1
    return o
def pivot(name,p,parent=None):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.location=p
    if parent:
        o.parent=parent
        o.location=Vector(p)-offsets[parent]
    offsets[o]=Vector(p)
    return o
def bind(pivot,*objects):
    for obj in objects:
        obj.parent=pivot
        obj.location-=offsets[pivot]
def sprout(head,z):
    node=pivot('Bud',(0,0,z-.16),head)
    for s in [-1,1]:
        bind(node,tube([(0,0,z-.09),(.08*s,0,z+.14),(.33*s,0,z+.26),(.53*s,0,z+.32)], [.032,.164,.147,.004],green if s==1 else '96c628',.68))
        bind(node,tube([(0,-.03,z),(.135*s,-.092,z+.156),(.36*s,-.065,z+.26)],[.017,.02,.003],'d0eb47'))
    return node
def drop(root):
    head=pivot('Jelly',(0,0,.075),root)
    c=mat('129be6',.12,.235)
    obj=ball((0,0,.55),(.806,.762,.535),c)
    # Wider base and a flatter contact patch, retaining a rounded top.
    for v in obj.data.vertices:
        v.co.x*=1-v.co.z*.19;v.co.y*=1-v.co.z*.19
        v.co.z=max(-.906,v.co.z)
    bind(head,obj)
    for s in [-1,1]:
        x=.264*s
        bind(head,ball((x,-.694,.571),(.158,.06,.21),'defbfb'),ball((x-.011*s,-.741,.57),(.088,.05,.147),'1b3977'))
        bind(head,ball((x+.019,-.79,.605),(.031,.016,.045),cream))
        bind(head,ball((x,-.741,.746),(.212,.044,.048),'1b3272',(0,-s*.42,0)))
    bind(head,ball((-.28,-.436,.948),(.147,.054,.064),'95f8ff',(.55,.3,0)))
    germ=sprout(head,1.055)
    def anim(a,state):
        leap=max(0,sin(a))**1.07
        squeeze=max(0,-sin(a+.56))
        head.scale=(1+squeeze*.145-leap*.087,1+squeeze*.148-leap*.067,1-.21*squeeze+.135*leap)
        head.location.z=.075+.21*leap
        head.rotation_euler.x=.045+.1*cos(a)
        germ.rotation_euler.y=.24*sin(a-.66)
        if state=='ready':
            head.scale=(1.13,1.09,.69);head.location.z=.08
        if state=='hit':head.rotation_euler.x=-.26
    return anim
def shoes(root,kind):
    legs=[]
    for s in [-1,1]:
        foot=pivot('Stride',(s*.226,0,.636),root)
        c=oak if kind==1 else dark
        bind(foot,rod((s*.226,0,.65),(s*.25,0,.208),.115,c,.029,end=.133))
        bind(foot,ball((s*.246,-.069,.208),(.166,.235,.137),c))
        legs.append((s,foot))
    return legs
def nut(root):
    legs=shoes(root,1)
    head=pivot('Nut',(0,0,.85),root)
    bind(root,ball((0,0,.67),(.356,.31,.34),oak))
    bind(root,ring((0,0,.784),.321,.064,'829d21'))
    for s in [-1,1]:
        bind(root,ball((s*.359,-.075,.627),(.111,.14,.12),'a45724'))
        bind(head,ball((s*.174,-.447,1.053),(.063,.058,.13),'39202a'))
        bind(head,ball((s*.17,-.496,1.087),(.019,.016,.028),cream))
        bind(head,ball((s*.299,-.405,.962),(.068,.029,.038),'f69053'))
    bind(head,ball((0,0,1.17),(.552,.506,.481),'ffcd89'))
    bind(head,ball((0,0,1.48),(.59,.546,.35),'9d5024'))
    for j in range(12):
        t=j*tau/12
        bind(head,ball((.389*cos(t),.347*sin(t),1.59),(.16,.152,.17),'ab5f29',(.0,.47*cos(t),t)))
    bind(head,ring((0,0,1.417),.552,.096,'67321c'),ring((0,0,1.433),.566,.076,'cd7435'))
    germ=sprout(head,1.759)
    def anim(a,state):
        for sign,p in legs:p.rotation_euler.x=sign*sin(a)*.78
        root.location.z=.107*abs(sin(a))
        head.rotation_euler.y=.088*cos(a);head.rotation_euler.x=-.132+sin(2*a)*.048
        germ.rotation_euler.y=.213*sin(a-.6)
        root.rotation_euler.x=.057
        if state=='ready':root.rotation_euler.x=-.19
        elif state=='hit':root.rotation_euler.x=.36
    return anim
def gemShard(p,q,r,c):
    # A cut hexagonal spire. Sharply separated faces remain readable at 100px.
    a,b=Vector(p),Vector(q);d=(b-a).normalized()
    e=d.cross(Vector((0,1,0))).normalized();f=d.cross(e)
    verts=[a,b]
    for h,w in [(.07,.51),(.66,1)]:
        for n in range(6):
            v=n*pi/3
            verts.append(a.lerp(b,h)+r*w*(cos(v)*e+sin(v)*f))
    faces=[]
    for n in range(6):
        i=n+2;j=(n+1)%6+2
        faces.extend([(0,j,i),(i,j,j+6,i+6),(i+6,j+6,1)])
    o=mesh(verts,faces,c,.015)
    for p in o.data.polygons:p.use_smooth=False
    return o
def devil(root,boss,variant=''):
    frost=variant=='tide'
    king=variant=='crown'
    mantle='183c74' if frost else dark
    wingColor='2177ee' if frost else 'ad1033' if king else 'd73023'
    wingEdge='78eff9' if frost else gold if king else 'ff6428'
    accent='1cd9ed' if frost else poppy
    legs=shoes(root,2)
    head=pivot('Coal',(0,-.035,1.52),root);arms=[];wings=[]
    bind(root,rod((0,0,.466),(0,0,1.307),.374,mantle,.095,end=.272))
    bind(root,rod((0,0,.743),(0,0,.93),.346,accent,.025,end=.32))
    bind(root,rod((0,0,1.108),(0,0,1.39),.32,noir,.054,end=.494))
    bind(head,ball((0,-.02,1.692),(.65,.562,.529),noir))
    for s in [-1,1]:
        x=.258*s
        arm=pivot('Paw',(s*.313,0,1.123),root)
        bind(arm,rod((s*.33,0,1.147),(s*.507,-.24,.9),.113,dark,.066,end=.157))
        bind(arm,ball((s*.507,-.262,.889),(.166,.18,.163),dark))
        arms.append((s,arm))
        bind(head,ball((x,-.544,1.696),(.086,.048,.151),'69fff2' if frost else lemon,(.03,-s*.22,0)))
        bind(head,ball((x,-.562,1.858),(.29,.057,.105),dark,(0,-s*.51,0)))
        points=[(.18,.29),(.41,.15),(.81,.44),(1.064,.385),(1.227,-.04),(1.04,.047),(.88,.034),(.8,-.155),(.691,-.062),(.559,-.103),(.489,-.244),(.331,-.065)]
        wing=pivot('Wing',(s*.32,.187,1.065),root)
        if king:points=[(.16,.25),(.55,.33),(1.193,.825),(1.414,.718),(1.736,.112),(1.461,.201),(1.311,.072),(1.263,-.216),(1.01,-.07),(.817,-.093),(.71,-.38),(.41,-.094)]
        if frost:points=[(.15,.2),(.481,.37),(1.37,.78),(1.28,.354),(1.062,.165),(1.416,.238),(1.266,.022),(1.02,-.064),(.737,-.057),(.919,-.27),(.571,-.252),(.367,-.172)]
        pts=[(x*s,z) for x,z in points]
        if s==1:pts=pts[::-1]
        bind(wing,emboss(0,.198,1.036,pts,.113,wingColor,.048))
        if king or frost:bind(wing,tube([(x*s,.176,z+1.036) for x,z in points[:5]],[.032,.061,.078,.042,.009],wingEdge))
        else:bind(wing,tube([(s*.2,.196,1.187),(.75*s,.196,1.62),(1.046*s,.196,1.463),(1.236*s,.196,1.0)],[.032,.061,.046,.003],'ff6428'))
        if frost or king:
            bind(wing,tube([(s*.354,.166,1.168),(.87*s,.166,1.438),(points[7][0]*s,.166,1.036+points[7][1])],[.046,.031,.004],wingEdge))
            bind(arm,ball((s*.397,-.074,1.097),(.241,.225,.201),gold if king else '5acbff'))
            bind(arm,ball((s*.456,-.137,1.143),(.151,.164,.176),'f33e16' if king else 'c1faff'))
        wings.append((s,wing))
        if boss:
            bind(head,tube([(.454*s,-.298,1.895),(.738*s,-.312,2.013),(.826*s,-.326,2.33),((1.19 if king else .957 if frost else .657)*s,-.23,2.635)],[.18 if king else .153,.201 if king else .186,.101,.006],'b5f9ff' if frost else warm))
    if boss:
        # Zigzag smile follows the curvature of the cheek.
        pts=[(-.341,.109),(-.24,.039),(-.162,.107),(-.056,.032),(.044,.1),(.15,.035),(.256,.12),(.361,.136),(.254,-.034),(.051,-.079),(-.139,-.059),(-.258,-.02)]
        bind(head,emboss(0,-.533,1.441,pts[::-1],.062,cream,.011))
        pathobj=path([(0,.115,.736),(.657,.493,.68),(1.01,.612,.98),(.868,.501,1.339)],.057,mantle)
        bind(root,pathobj)
        bind(root,emboss(.862,.513,1.371,[(-.156,-.074),(.138,-.074),(-.077,.207)],.099,accent))
    crest=pivot('Flame',(0,0,1.92),head)
    if frost:
        bind(crest,ball((0,0,2.13),(.723,.58,.441),'2160ac'))
        for j in range(-2,3):
            a=j*.61
            bind(crest,gemShard((.164*j,.055,1.94),(1.14*sin(a),.232,2.37+1.17*cos(a)),.291,'1ae9ec' if abs(j)%2 else '079de9'))
            bind(crest,gemShard((.16*j,-.358,1.98),(.9*sin(a),-.42,2.258+.671*cos(a)),.184,'a5fff7'))
        bind(head,gemShard((0,-.626,1.92),(0,-.672,2.416),.153,'0cc1ea'))
        bind(root,star(0,-.398,1.108,.202,cream))
    else:
        bind(crest,ball((0,.041,2.046),(.68,.574,.438),'ef2e16'))
        for s in [-1,1]:
            bind(crest,tube([(.39*s,-.061,1.99),(.59*s,.012,2.199),(.45*s,.201,2.424),(.63*s,.137,2.693)],[.226,.224,.142,.003],'ff4217'))
        bind(crest,tube([(-.088,.046,1.804),(-.055,-.017,2.282),(.335,.143,2.65),(.404,.264,2.963),(.142,.344,3.11)],[.32,.569,.357,.135,.001],poppy))
        bind(crest,tube([(.049,-.335,1.899),(-.23,-.224,2.289),(-.28,-.105,2.644),(-.14,.063,2.89)],[.222,.294,.224,.005],'ff5217'))
        for k in [-1,0,1]:
            x=k*.268
            bind(crest,tube([(x,-.472,1.88+abs(k)*.093),(x-.053,-.495,2.093),(x+.076,-.453,2.294),(x-.03,-.313,2.621-abs(k)*.181)],[.049,.225,.13,.008],'ff9c0f',.73))
    if king:
        bind(root,star(0,-.397,1.096,.225,gold))
        bind(root,star(0,-.462,1.102,.148,'ed1123'))
        bind(head,ring((0,0,2.13),.643,.099,gold))
        for i in range(8):
            a=i*pi/4;h=3.1 if not i%2 else 2.711
            x,y=sin(a),-cos(a)
            bind(head,gemShard((x*.624,y*.621,2.031),(x*.851,y*.849,h),.177 if i%2 else .211,gold))
            if not i%2:bind(head,ball((x*.85,y*.85,h),(.077,.077,.077),lemon))
        bind(head,ball((0,-.691,2.307),(.193,.077,.173),gold))
        bind(head,star(0,-.853,2.34,.137,'dc1534'))
        bind(crest,tube([(-.029,.001,2.491),(-.184,.059,2.968),(-.408,.139,3.335),(-.311,.125,3.577)],[.376,.317,.186,.007],'f54c15'))
    if boss:
        bind(root,ring((0,0,.79),.332,.022,gold))
        bind(root,ball((0,-.344,.82),(.108,.044,.12),gold))
        bind(root,ball((0,-.381,.82),(.068,.024,.074),poppy))
    if not boss:
        head.scale=(1.1,1.1,1.1);head.location.z-=.179
    def anim(a,state):
        for s,p in legs:p.rotation_euler.x=s*.84*sin(a)+.06
        for s,p in arms:p.rotation_euler.x=-s*.81*sin(a)
        for s,w in wings:
            w.rotation_euler.z=s*(.38+.38*sin(a*2+.7))
            w.rotation_euler.y=s*.15*cos(a*2+.6)
        root.location.z=.105*abs(sin(a))+.064
        root.rotation_euler.x=.132
        head.rotation_euler.x=-.23+.069*cos(a*2)
        head.rotation_euler.y=.069*cos(a)
        crest.rotation_euler.x=-.22+.141*cos(2*a)
        crest.rotation_euler.y=.124*sin(a)
        crest.scale.z=1+.058*cos(a*2)
        if state=='ready':
            root.rotation_euler.x=-.187
            for _,p in arms:p.rotation_euler.x=1.31
        elif state=='hit':
            root.rotation_euler.x=.35
            for _,p in arms:p.rotation_euler.x=-.64
    return anim

def companion(root,guard=False):
    # A seed with petal sleeves and a small celestial sentinel. Their moving
    # wings and the seedling crown are independently hinged at the stem.
    body=pivot('Lantern',(0,0,.83),root)
    bluebell=mat('1b78e4',.15,.31)
    jade=mat('6eca20',.03,.33)
    milk=mat('ffebbd',.02,.56)
    gem=bluebell if guard else jade
    bind(body,ball((0,0,.82),(.486,.436,.526),gem))
    bind(body,ball((0,-.206,.788),(.422,.326,.387),dark if guard else milk))
    for sign in [-1,1]:
        bind(body,ball((sign*.145,-.513,.838),(.055,.054,.12),lemon if guard else '113d36'))
        bind(body,ball((sign*.15,-.564,.883),(.018,.012,.029),cream))
        if not guard:
            bind(body,ball((sign*.256,-.459,.737),(.066,.036,.042),'ff8b54'))
    if guard:
        bind(body,ring((0,0,1.057),.433,.06,gold))
        bind(body,star(0,-.551,1.207,.189,lemon))
        halo=ring((0,0,1.504),.355,.04,gold)
        bind(body,halo)
    else:
        germ=sprout(body,1.265)
        bind(body,ball((0,-.419,1.168),(.114,.069,.114),lemon))
    wings=[]
    for sign in [-1,1]:
        w=pivot('Wing',(sign*.333,0,.86),body)
        wings.append((sign,w))
        for j in range(2):
            bind(w,tube([(.31*sign,.031,.76),(.556*sign,.071,.858-j*.109),(.777*sign,.141,.97-j*.24),(.969*sign-j*.061*sign,.227,1.255-j*.35)],[.06,.17,.127,.017],milk if guard else ('bfe639' if j==0 else '4ea92c'),.44))
        bind(body,ball((sign*.182,.04,.427),(.167,.199,.136),gold if guard else '32682a'))
        bind(body,ball((sign*.378,-.174,.572),(.117,.135,.15),milk))
    def anim(a,state):
        body.location.z=.85+.083*sin(a)+.042*cos(a*2)
        body.rotation_euler.x=-.194+.084*sin(a-.27)
        body.rotation_euler.y=.09*cos(a)
        for s,w in wings:
            w.rotation_euler.y=s*.41*sin(a*2+.3)
            w.rotation_euler.z=s*.33*sin(a*2)
        if guard:halo.rotation_euler.x=.11+.126*cos(a)
        else:germ.rotation_euler.y=.159*sin(a+.26)
        if state=='ready':body.rotation_euler.x=.19
        if state=='hit':body.rotation_euler.x=-.43
    return anim

def bellbee(root):
    body=pivot('Bee chest',(0,0,1.17),root)
    amber=mat('ffb30a',.035,.32)
    cacao='41203b'
    bind(body,ball((0,.16,1.07),(.595,.708,.52),cacao),
         ball((0,.43,1.085),(.544,.595,.469),amber),
         ball((0,.58,1.083),(.471,.553,.41),cacao),
         ball((0,.8,1.103),(.358,.43,.312),amber),
         ball((0,1.127,1.134),(.157,.267,.135),cacao))
    head=pivot('Bee mask',(0,-.397,1.18),body)
    bind(head,ball((0,-.377,1.225),(.67,.59,.612),amber),
         ball((0,-.686,1.165),(.587,.397,.47),'51203a'),
         ball((0,-.915,.946),(.162,.134,.116),'ffc14a'),
         ball((0,-1.034,.945),(.078,.038,.056),'b84120'))
    wings=[]
    for s in [-1,1]:
        x=s*.227
        bind(head,ball((x,-1.06,1.24),(.115,.056,.174),'fff0a2'),
             ball((x+.012,-1.097,1.22),(.061,.038,.105),'361532'),
             ball((x-.014,-1.124,1.265),(.03,.018,.046),'fffde8'),
             ball((x,-1.044,1.419),(.179,.083,.043),cacao,(0,-s*.37,0)),
             ball((s*.43,-.96,1.097),(.1,.035,.061),'ff6347',(0,0,.32*s)))
        bind(head,path([(.23*s,-.44,1.71),(.34*s,-.45,1.972),(.55*s,-.49,2.12)],.043,cacao),
             ball((.55*s,-.49,2.12),.12,'ff6d24'))
        wing=pivot('Flight',(s*.36,.069,1.33),body)
        bind(wing,ball((s*.889,.225,1.695),(.619,.123,.283),'e1fffe',(.22,-.62*s,.28*s)),
             ball((s*.816,.484,1.31),(.456,.122,.233),'a3e4ff',(.12,s*.075,.63*s)))
        wings.append(wing)
        for z,y,x in [(1,-.29,.58),(.758,.07,.43),(.8,.49,.39)]:
            bind(body,ball((s*x,y,z),(.127,.105,.176),cacao,(.19,s*.48,0)))
    # An apricot bell flower makes the silhouette recognisable at combat scale.
    for i in range(5):
        a=tau*i/5
        bind(head,ball((.148*sin(a),-.858,1.697+.148*cos(a)),(.102,.083,.149),'fff5c9',(.11,a,0)))
    bind(head,ball((0,-.95,1.697),(.133,.104,.134),'ef6819'))
    def anim(a,state):
        body.location.z=1.17+.098*sin(a)
        body.rotation_euler.x=.06-.07*cos(a)
        body.rotation_euler.y=.073*sin(a)
        head.rotation_euler.x=.05*sin(a-.9)
        for wing,s in zip(wings,[-1,1]):
            wing.rotation_euler.y=s*(.33*sin(2*a)-.04)
            wing.rotation_euler.z=s*(.33+.32*cos(2*a))
        if state=='ready':
            body.rotation_euler.x=-.15
            head.rotation_euler.x=-.08
        if state=='hit':
            body.rotation_euler.x=-.39;body.location.z=1.064
    return anim

for idx,name in enumerate(kinds):
    if len(targets)>2 and name not in targets[2:]:continue
    scale=[2.38,2.65,3.985,4.12,2.48,2.48,4.79,4.84,3.45][idx]
    h=[.816,1.138,1.488,1.513,.91,.91,1.755,1.779,1.18][idx]
    count=1 if preview else 5
    side=452 if preview else [188,197,224,364,166,166,420,436,234][idx]
    sc=new(name,(0,0,h),(0,-10,4.67),scale,side,side)
    sc.cycles.samples=20 if preview else 6
    sc.render.image_settings.file_format='WEBP'
    sc.render.image_settings.quality=94 if preview else 87
    sc.render.use_persistent_data=True
    offsets={}
    rootnode=pivot('Body',(0,0,0))
    animate=bellbee(rootnode) if idx==8 else drop(rootnode) if idx==0 else nut(rootnode) if idx==1 else devil(rootnode,idx==3) if idx<4 else companion(rootnode,idx==5) if idx<6 else devil(rootnode,True,name)
    for direction in range(count):
        # Three-quarter side view keeps both the face and the wing silhouette legible.
        rootnode.rotation_euler.z=(.59 if preview else [0,41,67,130,180][direction]*pi/180)
        for j in range(1 if preview else 14):
            state='ready' if j==12 else 'hit' if j==13 else 'run'
            a=1.196 if preview else j*tau/12
            animate(a,state)
            png=out/(name+'-'+str(direction)+'-'+str(j)+'.webp')
            if not preview and png.exists():continue
            sc.render.filepath=str(png)
            bpy.ops.render.render(write_still=True)
