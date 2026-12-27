"""Original modular cast for the four outlying realms.
Y recedes from the viewer. +Z is up. Each performer has a maximum of 12 joints.
Run through forge.py in Blender's --factory-startup session.
"""
from critters import *
from math import radians
names=[
 ['Bubble puffer','Conch courier','Rockpool crab','Captain Claw','The cobalt shark','King of the tides','Tern'],
 ['Dew bun','Morel scout','Gloam bat','Elder toadstool','Empress luna','Dreamweaver','Lantern moth'],
 ['Snow bun','Penguin','Snow troll','Glacier ram','Warden of the north','Aurora fox','Snow owl'],
 ['Nimbus','Halo seed','Brass courier','Daybreak guard','Tempest engine','The summer sun','Wind swift']
]
ink='202039';light='fff7e3';ice='90faff';lagoon='1bb8bb';shade='302044';berry='ec2f65';coral='ff5630';amber='ffac1c'
surf='1a81d9';navy='193463';brass='df7320';mint='46edb2';lilac='b96cfd'
signs=(-1,1)
class Doll:
    def __init__(self,root,kind='walk',floatHeight=0):
        self.root=root;self.kind=kind;self.floatHeight=floatHeight;self.pitch=-.248;self.cant=0
        self.legs=[];self.paws=[];self.wings=[];self.bob=[]
        self.head=self.crown=self.tail=self.ring=None
    def kick(self,hips=.54,heel=.167,color=ink,sep=.237,size=.195):
        for s in signs:
            x=s*sep
            foot=pivot('Heel',(x,0,hips),self.root)
            bind(foot,rod((x,0,hips),(x*1.16,0,heel),size*.64,color,.017,10,end=size*.57),
                 ball((x*1.16,-.094,heel),(size,size*1.44,heel*.92),color))
            self.legs.append((s,foot))
    def face(self,z,y=.0):
        self.head=pivot('Face',(0,y,z),self.root)
        return self.head
    def fin(self,s,x,y,z):
        wing=pivot('Fin',(x*s,y,z),self.root);self.wings.append((s,wing))
        return wing
    def hand(self,s,x,y,z):
        p=pivot('Hand',(s*x,y,z),self.root);self.paws.append((s,p))
        return p
    def crest(self,z):
        self.crown=pivot('Crest',(0,0,z),self.head or self.root);return self.crown
    def train(self,z,y):
        self.tail=pivot('Tail',(0,y,z),self.root);return self.tail
    def animate(self,a,state):
        prep,contact=state=='ready',state=='hit'
        flying=self.kind in ('fly','swim','hover')
        rear=.119*sin(a*2)+.037*cos(a)
        if self.kind=='hop':
            hop=max(0,sin(a))
            b=max(0,-sin(a+.52))
            self.root.scale=(1+.132*b-.075*hop,1+.095*b-.079*hop,.734 if prep else 1-.162*b+.167*hop)
            lift=.22*hop**1.25
        elif flying:
            lift=.114*sin(a+.2) if self.kind=='fly' else .081*sin(a)
        else:
            lift=.11*abs(sin(a)) if self.kind!='scuttle' else .042*abs(sin(a))
        self.root.location.z=lift+self.floatHeight-(.134 if contact and flying else 0)
        self.root.rotation_euler=(.29 if contact else -.182 if prep else .054+rear*.22,.089*sin(a) if flying else .062*cos(a),.084*sin(a) if self.kind=='swim' else .017*cos(a))
        if self.head:
            self.head.rotation_euler=(self.pitch+.051*sin(a*2+.26)-.15*prep,.043*cos(a),.087*sin(a-.87))
        if self.crown:
            self.crown.rotation_euler=(self.cant+.098*cos(a-.73),.135*sin(a-.4),0)
            self.crown.scale.z=1+.034*cos(a*2)
        for s,p in self.legs:
            p.rotation_euler.x=0 if prep else s*sin(a)*(.54 if self.kind=='scuttle' else .85)
            p.rotation_euler.y=.16*s*sin(a) if self.kind=='scuttle' else .039*s*cos(a)
        for s,p in self.paws:
            p.rotation_euler.x=1.09 if prep else -.35 if contact else -.63*s*sin(a)
            p.rotation_euler.y=.18*s*cos(a+.2)
        for s,p in self.wings:
            f=1.0 if self.kind=='fly' else .52
            p.rotation_euler.y=s*f*(.64*sin(2*a)-.08)
            p.rotation_euler.z=s*(.207+.27*cos(a*2+.45))
        if self.tail:
            self.tail.rotation_euler.z=.45*sin(a-.48)
            self.tail.rotation_euler.x=.136*sin(a-.98)
        if self.ring:self.ring.rotation_euler.z=.32*sin(a-.22)
        for s,p in self.bob:p.rotation_euler.y=.233*s*sin(a)
def eyes(o,dx,y,z,k=1,pupil=ink,rim=None,brow=False,glow=False):
    for s in signs:
        x=s*dx
        if rim:
            bind(o,ball((x,y+.046*k,z),(.185*k,.076*k,.23*k),rim,(0,-s*.12,0)))
        bind(o,ball((x,y,z),(.103*k,.073*k,.16*k),pupil,(-.111,-s*.11,0)))
        if not glow:
            bind(o,ball((x-.028*k,y-.067*k,z+.055*k),(.034*k,.018*k,.043*k),light))
        if brow:
            bind(o,ball((x,y-.022*k,z+.183*k),(.195*k,.056*k,.055*k),brow,(0,-s*.366,0)))
def cheek(o,x,y,z,k=1,c='ff8179'):
    for s in signs:bind(o,ball((s*x,y,z),(.103*k,.043*k,.048*k),c,(0,.06*s,.49*s)))
def jewel(o,p,size=.13,c=ice):
    x,y,z=p
    bind(o,ball(p,(size,size*.57,size),gold),rune(x,y-size*.64,z,size*.74,c))
def fin_crown(o,z,r,k=1,c=coral):
    bind(o,ring((0,0,z),r,.094*k,gold))
    for j in range(8):
        a=j*pi*.25
        dx,dy=sin(a),-cos(a)
        h=(.475 if j%2 else .741)*k
        p=(dx*r,dy*r,z-.064*k);q=(dx*(r+.139*k),dy*(r+.139*k),z+h)
        bind(o,rod(p,q,.164*k,gold,.018,8,end=.036*k),ball(q,.093*k,lemon))
    jewel(o,(0,-r-.059,z+.052),.174*k,c)
def ribbon(o,z,r,c=red):
    bind(o,ring((0,0,z),r,.109,c))
    bind(o,tube([(.094,r,z),(.527,r+.241,z+.061),(.917,r+.362,z+.029),(1.1,r+.502,z+.185)],[.078,.138,.112,.019],c,.61))
def puff(root,big=False):
    m=Doll(root,'swim' if big else 'hop',.37 if big else 0)
    m.pitch=-.282 if big else -.321
    h=m.face(1.12 if big else .55)
    # Body and belly meet on a curved meridian, with a fan tail.
    z=1.226 if big else .575
    r=1.16 if big else .742
    blue='1664be' if big else '12aaec'
    bind(h,ball((0,.021,z),(r,r*1.11,r*.81),blue),
         ball((0,-r*.276,z-.216*r),(r*.921,r*.912,r*.612),'fff0b5'))
    for s in signs:
        w=m.fin(s,r*.69,0,z)
        bind(w,tube([(r*.61*s,0,z),(r*1.021*s,-.13*r,z+.111*r),(1.379*r*s,.034*r,z+.25*r),(r*1.48*s,.44*r,z+.178*r)],
                    [r*.11,r*.298,r*.216,.017],coral,.75))
        for j in range(3):bind(h,ball((s*r*(.96-.036*j),r*(.16-j*.23),z+r*(.056+.157*j)),(.059*r,.112*r,.112*r),navy))
    t=m.train(z,r*.737)
    bind(t,tube([(0,.61*r,z),(0,r,z),(0,1.389*r,z)], [.406*r,.326*r,.124*r],blue,.81))
    for s in signs:
        bind(t,tube([(0,r*1.274,z),(s*.213*r,r*1.516,z+.086*r),(s*.564*r,r*1.817,z+.356*r)],[r*.094,r*.207,.015],blue if big else coral,.68))
    if big:
        bind(h,tube([(0,.08,z+.64*r),(0,.35,z+1.04*r),(0,.88,z+1.375*r)],[.395,.306,.008],blue,.58))
        bind(h,ball((0,-r*1.09,z-.08*r),(.739,.176,.507),'792548'),ball((0,-r*1.144,z-.293*r),(.456,.112,.22),coral))
        for j in range(-2,3):
            x=.249*j;d=.046*j*j
            bind(h,rod((x,-1.399,z+.333-d),(x,-1.435,z+.075-d*.7),.139,light,.032,9,end=.042))
            if j:bind(h,rod((x,-1.391,z-.496+d),(x,-1.41,z-.278+d),.104,cream,.025,8,end=.022))
        eyes(h,.403,-1.052,z+.44,1.24,ink,cream,navy)
        for sign in signs:bind(h,ball((.126*sign,-1.197,z+.471),(.034,.036,.061),navy))
        fin_crown(h,z+.889,.419,.66,coral)
    else:
        eyes(h,.279,-.727,z+.153,.78,navy,light,navy)
        bind(h,ring((0,-.893,z-.054),.091,.049,coral,(0,1,0)),ball((0,-.87,z-.054),(.115,.045,.095),ink))
        for j in [-1,0,1]:
            bind(h,rod((.16*j,0,z+.45),(.283*j,.04,z+.834-.091*abs(j)),.099,'ff9351',.023,8,end=.018))
    return m.animate


def shell_cap(o,z,x=0):
    for j in range(-3,4):
        t=.347*j
        bind(o,ball((x+.29*sin(t),.08,z-.124+.28*cos(t)),(.145,.537,.497),'f88967' if j%2 else 'ffb797',(0,t,0)))
    bind(o,ring((0,0,z),.515,.086,'fff5cc'))
    jewel(o,(0,-.531,z+.027),.113,lagoon)
def crab(root,captain=False):
    m=Doll(root,'scuttle')
    h=m.face(.841)
    bind(h,ball((0,0,.866),(.843,.665,.577),coral),
         ball((0,-.119,.74),(.707,.556,.413),'ff983f'))
    for s in signs:
        for j in [-1,0,1]:
            p=pivot('Toe',(.52*s,.254*j,.54),root)
            bind(p,tube([(.481*s,.227*j,.581),(.729*s,.276*j,.405),(.786*s,.359*j,.081)],
                        [.136,.096,.034],red,.96,7))
            m.legs.append((s if j else -s,p))
        # Large articulated claw with a smaller movable-looking upper lip.
        hand=m.hand(s,.64,-.046,.78)
        r=1.224 if captain else .997
        x=1.074*s
        bind(hand,rod((.425*s,-.033,.751),(x,-.396,.943),.127,'cd2f18',.056,end=.154),
             ball((x,-.437,1.03),(.356*r,.328*r,.289*r),red),
             tube([(x,-.441,.931),(x+s*.194*r,-.51,1.22),(x+s*.23*r,-.495,1.451),(x+.044*s,-.56,1.644)],[.146*r,.228*r,.166*r,.018],coral),
             tube([(x,-.476,.96),(x-.193*s*r,-.516,1.121),(x-.153*s*r,-.548,1.454)],[.162*r,.165*r,.012],'fc6325'))
        bind(h,ball((.366*s,-.45,1.174),(.239,.193,.296),coral))
    eyes(h,.363,-.581,1.209,1,ink,cream,red)
    bind(h,ball((0,-.673,.89),(.137,.048,.06),'802437'))
    if captain:
        bind(h,ball((0,.061,1.54),(.951,.742,.348),navy),ring((0,0,1.49),.823,.066,amber))
        brim=[(-1.141,-.104),(-1.016,.372),(-.594,.246),(-.28,.586),(0,.701),(.28,.586),(.594,.246),(1.016,.372),(1.141,-.104)]
        bind(h,emboss(0,-.417,1.604,brim,.468,navy,.072),path([(x,-.434,z+1.604) for x,z in brim],.036,gold))
        jewel(h,(0,-.62,1.896),.238,cream)
        bind(h,ball((-.354,-.696,1.24),(.234,.117,.235),ink),path([(-.73,-.189,1.305),(-.379,-.762,1.235),(.053,-.609,1.478)],.046,ink))
        for s in signs:bind(h,ball((.14*s,-.673,.864),(.176,.068,.119),light,(0,-s*.29,0)))
    else:shell_cap(h,1.354)
    return m.animate
def dragon(root):
    m=Doll(root,'swim',.31)
    h=m.face(1.49,-.076)
    bind(root,ball((0,.118,.9),(.683,.813,.819),'12668e'),ball((0,-.339,.878),(.559,.49,.667),'f6c47e'))
    for j in range(3):bind(root,ball((0,-.729,.459+j*.209),(.411,.107,.149),cream))
    t=m.train(.75,.478)
    bind(t,tube([(0,.346,.785),(.512,.912,.613),(1.179,1.376,.568),(1.517,1.608,1.138),(1.273,1.681,1.608)],
        [.501,.401,.302,.196,.079],'1eb7bc'))
    for s in signs:bind(t,tube([(1.317,1.654,1.473),(1.225+s*.211,1.684,1.803),(1.012+s*.579,1.864,2.047)],[.114,.261,.008],coral,.67))
    bind(h,ball((0,0,1.833),(.915,.781,.784),lagoon),
         ball((0,-.624,1.628),(.576,.623,.42),mint),
         ball((0,-.771,1.427),(.563,.482,.222),'ffce84'))
    for s in signs:
        arm=m.hand(s,.446,-.012,.954)
        bind(arm,ball((s*.675,-.278,.793),(.198,.353,.201),lagoon,(.38,0,-s*.41)),ball((s*.79,-.529,.741),(.256,.189,.114),gold))
        w=m.fin(s,.62,0,1.844)
        for j in range(4):
            x=1.45-.071*j
            bind(w,tube([(.593*s,0,1.712),(.994*s,.195,2.132-.236*j),(x*s,.641,2.614-.38*j)],[.214,.198,.008],coral if j%2 else 'ffc129',.61))
        bind(h,tube([(.54*s,.012,2.214),(.79*s,.096,2.489),(.739*s,.149,2.782),(.95*s,.247,3.02)],[.139,.169,.083,.006],cream),
             tube([(.42*s,-.89,1.553),(.836*s,-1.131,1.418),(1.256*s,-1.112,1.607),(1.216*s,-1.02,1.933)],[.062,.071,.045,.009],gold),
             ball((s*.21,-1.159,1.792),(.059,.036,.075),navy))
    eyes(h,.395,-.681,1.989,1.106,navy,light,'086786')
    fin_crown(h,2.52,.479,.8)
    return m.animate


def cap(h,z,r,col,high=.61,magic=False):
    bind(h,ball((0,0,z),(r,r*.914,r*high),col),ball((0,0,z-.104*r),(r*.964,r*.873,r*.36),'ffcbaf'))
    for j in range(10):
        a=j*tau/10;t=.67+.147*sin(j*3.17)
        c=ice if magic else cream
        bind(h,ball((r*t*sin(a),r*t*.914*cos(a),z+high*r*math.sqrt(1-t*t)),(.169*r,.138*r,.055*r),c,(t*-.51*cos(a),t*.51*sin(a),0)))
    bind(h,ball((-.197*r,-.19*r,z+high*r*.954),(.161*r,.133*r,.05*r),ice if magic else cream))
    bind(h,ring((0,0,z-.177*r),r*.929,.061*r,'df5d6e' if not magic else '55ebf9'))
def moon(root,royal=False,bat=False):
    m=Doll(root,'fly',.681 if royal else .505);h=m.face(.946)
    paint='a742bb' if not bat else '492677'
    bind(root,ball((0,.206,.587),(.454,.552,.511),paint),ball((0,-.277,.575),(.341,.177,.319),berry))
    bind(h,ball((0,-.093,1.139),(.66,.586,.569),shade))
    eyes(h,.235,-.627,1.133,.891,ice if not royal else 'ffda38',None,False,True)
    cheek(h,.395,-.552,1.003,.649,'ce63cd')
    for s in signs:
        wing=m.fin(s,.267,.096,.777)
        if bat:
            bind(h,tube([(.357*s,.018,1.234),(.547*s,.033,1.624),(.683*s,.049,2.05)],[.227,.249,.016],paint),
                 tube([(.401*s,-.194,1.42),(.546*s,-.179,1.637),(.68*s,-.022,1.935)],[.075,.13,.004],berry))
            pts=[(.287,.805),(.76,1.459),(1.632,1.732),(1.959,.722),(1.531,.747),(1.219,.477),(.82,.639),(.659,.366)]
            bind(wing,emboss(0,.175,0,[(s*a,b) for a,b in pts],.086,paint,.037),
                 tube([(s*x,.15,z) for x,z in pts[:4]],[.076,.091,.084,.012],berry))
            bind(h,rod((s*.104,-.618,.963),(s*.104,-.623,.822),.062,cream,.014,8,end=.006))
            continue
        c1='6421ae' if royal else '147c99';c2='c359fc' if royal else '58edc1'
        for j in [0,1]:
            r=.9 if royal else .67
            x=(1.02 if not j else .921)*s;z=1.33 if not j else .572;tilt=-s*.664 if not j else s*.48
            bind(wing,ball((x,.204,z),(r,.152,.465),c1,(0,tilt,0)),
                 ball((x,.096,z),(.819*r,.079,.366),c2,(0,tilt,0)),
                 ball((x+s*.124,.016,z+(.148 if not j else -.034)),(.227,.079,.216),shade),
                 ball((x+s*.124,-.037,z+(.148 if not j else -.034)),(.142,.056,.139),ice if j else 'ffcf43'))
        bind(h,path([(s*.177,-.057,1.499),(s*.424,-.103,1.946),(s*.701,-.192,2.055)],.032,amber),
             ball((s*.704,-.182,2.059),(.088,.075,.129),ice if royal else mint))
        if royal:
            bind(wing,tube([(.852*s,.194,.751),(s*1.31,.154,.339),(s*1.45,.499,-.096),(s*1.11,.571,-.497)],[.157,.182,.115,.026],lilac),
                 ball((s*1.093,.574,-.51),.131,ice))
    if royal:
        fin_crown(h,1.659,.38,.685,lilac)
        bind(root,rod((0,.04,.914),(0,.14,-.322),.331,'581078',.091,end=.587))
        jewel(root,(0,-.444,.677),.195,ice)
    else:
        jewel(root,(0,-.401,.677),.122,gold)
    return m.animate
def forest(root,king=False):
    m=Doll(root,'hover' if king else 'walk',.17 if king else 0)
    if not king:m.kick(.647,.226,'69355b',.279,.253)
    m.pitch=-.349;m.cant=-.124
    h=m.face(1.21)
    bind(root,rod((0,.013,.318),(0,0,1.286),.579,'564087' if king else 'b64962',.155,end=.409),
         ring((0,0,.495),.54,.047,gold),ring((0,0,.88),.499,.119,'7a588d' if king else 'e89134'))
    bind(h,ball((0,-.011,1.449),(.672,.571,.588),shade if king else 'ffe29e'))
    for s in signs:
        hand=m.hand(s,.427,0,1.079)
        bind(hand,ball((s*.594,-.114,.91),(.222,.331,.227),'ad63d6' if king else 'f07631',(.44,0,-s*.57)),
             ball((s*.752,-.371,.855),.199,cream))
        if king:
            for j in range(3):
                ax=s*(.55+.31*j)
                bind(root,tube([(.365*s,0,.473),(ax,.183,.233),(ax+s*.173,-.075,.049),(ax+s*.297,-.27,.287)],[.181,.146,.072,.009],lilac if j%2 else mint))
            bind(hand,ball((s*.764,-.343,1.411),.179,ice),
                 ring((s*.764,-.342,1.416),.252,.026,gold))
        elif s==-1:
            bind(hand,path([(-.858,-.362,.071),(-.784,-.396,.883),(-1.114,-.365,1.667)],.068,oak))
            bind(hand,ball((-1.134,-.365,1.751),.207,lagoon))
    eyes(h,.236,-.562,1.481,1.012,ice if king else ink,None,False,king)
    if not king:
        bind(h,tube([(0,-.473,1.225),(-.031,-.552,.996),(.112,-.515,.779)],[.292,.252,.016],cream))
        for s in signs:
            bind(h,ball((s*.181,-.574,1.243),(.212,.126,.112),light,(0,s*.41,0)))
    top=m.crest(1.741)
    cap(top,2.143,1.245 if king else 1.104,'813fdb' if king else 'f74746',.62 if king else .741,king)
    if king:
        fin_crown(top,2.786,.498,.792,mint)
        for s in signs:
            for j in range(3):
                p=(s*(.73+j*.196),-.854+.124*j,1.865)
                bind(top,rod(p,(p[0],p[1],1.54-.131*j),.025,'efabea',0,6),
                     ball((p[0],p[1],1.527-.131*j),(.104,.104,.157),ice))
    jewel(root,(0,-.624,.878),.158,'f65076')
    return m.animate


def bird(root,ch):
    m=Doll(root,'fly',.44);h=m.face(.932)
    c=coral if ch==1 else navy if ch==3 else '9d60e2'
    d='ffd34b' if ch==1 else 'a6daff' if ch==3 else gold
    bind(root,ball((0,.151,.635),(.467,.621,.425),c),ball((0,-.099,.572),(.421,.459,.371),light))
    bind(h,ball((0,-.313,1.098),(.597,.546,.541),light),
         ball((0,-.295,1.284),(.566,.528,.431),c))
    for s in signs:
        wing=m.fin(s,.392,.063,.842)
        for j in range(3):
            x=(.881-j*.042)*s
            bind(wing,ball((x,.165+j*.196,1.095-j*.198),(.656-j*.093,.182,.169),light if j!=1 else d,(.017,-s*(.53-j*.193),.026)))
        bind(h,ball((s*.217,-.677,1.204),(.248,.116,.234),cream))
        if ch==3:bind(h,ball((s*.399,-.361,1.621),(.117,.157,.218),light,(0,-.467*s,0)))
    eyes(h,.239,-.789,1.24,.867,ink)
    bind(h,rod((0,-.738,1.08),(0,-1.169,1.027),.142,'ff921d',.031,8,end=.016))
    if ch==1:bind(h,ring((0,-.294,1.589),.286,.062,light),ball((0,-.269,1.676),(.349,.354,.144),navy),rune(0,-.595,1.694,.132,gold))
    if ch==4:bind(h,ring((0,-.338,1.911),.461,.054,gold))
    return m.animate
def ram(root,little=False):
    m=Doll(root);m.kick(.73,.237,navy,.343,.254)
    h=m.face(1.212)
    bind(root,ball((0,.019,1.04),(.762,.589,.754),'82c0fc'),ball((0,-.323,1.044),(.585,.382,.611),light))
    bind(h,ball((0,-.056,1.637),(.785,.691,.711),'e9f4ff'),ball((0,-.448,1.539),(.647,.394,.496),navy))
    for s in signs:
        arm=m.hand(s,.567,-.054,1.333)
        bind(arm,ball((s*.787,-.15,1.013),(.298,.29,.567),'bbdbfc',(0,-.31*s,0)),
             ball((s*.923,-.275,.647),(.282,.369,.291),'4370c5'),
             ring((s*.891,-.194,.902),.278,.092,amber if not little else surf))
        for j in range(3):bind(h,ball((s*(.256+j*.167),-.393,1.955-.257*j),(.265,.248,.213),'eefbff'))
        bind(h,tube([(.195*s,-.698,1.322),(.319*s,-.843,1.306),(.321*s,-.877,1.497)],[.116,.087,.01],cream))
        if not little:
            bind(h,tube([(.559*s,-.011,1.86),(1.011*s,-.061,2.393),(1.301*s,-.296,2.181),(1.264*s,-.527,1.775),(.984*s,-.661,1.827),(.994*s,-.664,2.107)],[.183,.294,.234,.186,.101,.009],'397bce'),
                 ball((1.02*s,-.126,2.405),(.23,.237,.142),ice))
            bind(arm,gemShard((s*.767,-.14,1.22),(s*1.139,-.114,1.836),.193,'4cd5f8'))
        else:bind(h,gemShard((s*.579,-.197,1.848),(s*.949,-.248,2.428),.246,ice))
    eyes(h,.268,-.827,1.624,.837,'ffd844',None,'3067ad',True)
    bind(h,ball((0,-.854,1.418),(.124,.071,.081),'151d41'))
    ribbon(root,1.231,.69,'fb4336' if little else 'e27619')
    for j in range(-2,3):bind(h,ball((.237*j,-.058,2.208-.042*j*j),(.209,.429,.252),light))
    if not little:jewel(h,(0,-.606,2.075),.198,ice)
    return m.animate
def fox(root):
    m=Doll(root,'hover',.167);h=m.face(1.334)
    bind(root,rod((0,0,.215),(0,0,1.456),.634,'4454ac',.1,17,end=.317))
    bind(root,ring((0,0,.311),.612,.076,ice),ball((0,-.315,.938),(.291,.18,.568),light))
    bind(h,ball((0,0,1.641),(.793,.674,.732),'f4f2ff'),ball((0,-.513,1.464),(.383,.298,.284),cream))
    fan=m.train(.6,.36)
    for j in range(-2,3):
        x=j*.733
        bind(fan,tube([(0,.24,.432),(.719*x,.577,.402),(x*1.1,.861,1.019),(.967*x,1.114,1.588),(.674*x,1.191,2.438-.24*abs(j))],
            [.143,.271,.397,.299,.025],['6e63df','45b6e4','54efc0','45b6e4','6e63df'][j+2],.813))
    for s in signs:
        bind(h,tube([(.382*s,.047,1.913),(.617*s,.039,2.241),(.851*s,.132,2.834)],[.286,.314,.009],light),
             tube([(.527*s,-.19,1.995),(.694*s,-.169,2.299),(.839*s,.029,2.682)],[.126,.14,.01],'c657ab'),
             ball((s*.459,-.204,1.464),(.442,.371,.226),light,(0,-s*.226,0)))
        bind(h,ball((s*.269,-.627,1.823),(.218,.056,.083),navy,(0,-s*.321,0)),
             ball((s*.281,-.675,1.788),(.102,.033,.072),ice,(0,-s*.321,0)))
        a=m.hand(s,.34,-.061,1.039)
        bind(a,rod((s*.32,-.049,1.191),(s*.681,-.391,.785),.187,'6285ea',.057,end=.296),
             ball((s*.708,-.396,.781),.194,cream),gemShard((s*.733,-.449,.983),(s*.818,-.375,1.457),.145,ice))
    bind(h,ball((0,-.805,1.538),(.085,.05,.066),navy))
    jewel(h,(0,-.615,2.023),.158,berry)
    fin_crown(h,2.246,.366,.602,ice)
    return m.animate


def metal(root,cold=False,lord=False,lightning=False):
    m=Doll(root,'hover' if lord or lightning else 'walk',.14 if lord or lightning else 0)
    h=m.face(1.255)
    if not (lord or lightning):m.kick(.653,.201,navy,.29,.238)
    trim='83dafe' if cold else gold
    base='4366bc' if cold else '435285' if lightning else 'a4522f'
    shine=ice if cold or lightning else 'ffdb47'
    bind(root,rod((0,0,.356),(0,0,1.45),.565,base,.13,16,end=.421),ring((0,0,.467),.562,.064,trim),
         ball((0,-.291,1.091),(.503,.271,.51),light),ring((0,0,1.16),.547,.094,trim))
    bind(h,ball((0,0,1.771),(.721,.638,.688),light),
         ball((0,-.283,1.739),(.719,.506,.538),ink),ball((0,-.077,2.13),(.781,.713,.374),'96c0ef' if cold else 'f7c169'),
         ring((0,-.062,2.045),.748,.068,trim))
    eyes(h,.259,-.751,1.751,.984,shine,None,False,True)
    bind(h,emboss(0,-.781,2.066,[(-.323,.116),(.323,.116),(.126,-.094),(0,-.356),(-.126,-.094)],.115,trim,.033))
    jewel(h,(0,-.798,2.148),.147,'15d9fe' if cold or lightning else coral)
    jewel(root,(0,-.55,1.001),.246,shine)
    for s in signs:
        a=m.hand(s,.548,0,1.204);r=1.29 if lightning else 1
        x=.869*s
        bind(a,ball((.612*s,-.086,1.223),(.336,.354,.258),light),ring((.612*s,-.086,1.205),.328,.052,trim),
             rod((.577*s,0,1.167),(x,-.285,.688),.141,navy,.04,end=.213),
             cube((x,-.339,.685),(.541*r,.608*r,.616*r),base,.147),
             ring((x,-.31,.925),.342*r,.076,trim),rune(x,-.678-(r-1)*.33,.727,.166,shine))
        if cold:
            for j in range(3):
                bind(h,gemShard((.473*s,.06-.19*j,1.95),((1.169-.093*j)*s,.099-.19*j,2.481+.22*j),.194,'52cdff' if j%2 else '149edf'))
            if s==1:
                bind(a,cube((x,-.679,.991),(.752,.235,1.292),navy,.116),rune(x,-.84,.99,.273,ice))
            else:
                bind(a,rod((x,-.615,.033),(x,-.615,1.92),.049,trim,.03),
                  gemShard((x,-.61,1.776),(x,-.56,2.54),.203,ice))
        elif lightning:
            bind(a,ball((x,-.111,1.233),(.277,.246,.269),navy),
                 ring((x,-.127,1.271),.266,.034,trim),gemShard((x,-.127,1.241),(s*1.169,-.127,1.908),.171,ice))
            bind(h,tube([(.548*s,-.149,2.106),(.871*s,-.148,2.31),(1.074*s,-.138,2.792)],[.186,.211,.009],gold))
        else:
            wing=m.fin(s,.423,.196,1.423)
            for j in range(4):
                height=2.549-j*.365 if lord else 2.367-j*.386
                length=(1.953 if lord else 1.537)-j*.147
                bind(wing,tube([(.368*s,.095,1.212),(.93*s,.286,1.597-j*.164),(length*.85*s,.349,height-.191),(length*s,.351,height+.173)],
                         [.153,.193,.137,.013],light if j%2==0 else 'ffce60',.641))
    if lightning:
        m.ring=pivot('Lightning',(0,.031,.6),root)
        for j in [-1,1]:
            bind(m.ring,ring((0,0,.333),.967,.036,ice,(j*.39,0,1)),
                 gemShard((j*.15,0,.481),(j*.37,0,-.088),.181,'abdfff'))
        bind(h,gemShard((0,0,2.173),(0,.031,3.29),.384,'16cdff'))
    elif lord:
        halo=m.crest(1.939)
        bind(halo,ring((0,.664,1.899),1.237,.133,gold,(0,1,0)),
             ring((0,.647,1.899),.926,.061,lemon,(0,1,0)))
        for j in range(14):
            a=j*tau/14;r=1.58 if j%2 else 1.782
            bind(halo,rod((1.241*sin(a),.671,1.899+1.241*cos(a)),(r*sin(a),.671,1.899+r*cos(a)),.126,'ff8a25',.026,8,end=.013))
        fin_crown(h,2.371,.454,.863,coral)
    elif not cold:
        bind(h,ring((0,.061,2.619),.517,.058,gold))
        bind(h,tube([(0,-.041,2.333),(0,.031,2.691),(0,.354,2.906),(0,.833,2.715)],[.124,.259,.233,.01],coral))
    else:bind(h,gemShard((0,-.146,2.319),(.068,.032,3.133),.232,'24c2e6'))
    return m.animate
def runner(root,ch):
    m=Doll(root);m.kick(.539,.149,'ff9938' if ch==3 else ink,.22,.157)
    h=m.face(.831)
    body=['f78037','f3d79e',navy,'9e562d'][ch-1]
    head=['ffb966','ffe6b9',navy,light][ch-1]
    bind(root,ball((0,0,.638),(.381,.366,.423),body),ball((0,-.15,.644),(.333,.278,.38),cream))
    bind(h,ball((0,-.01,1.157),(.578,.542,.55),head))
    for s in signs:
        hand=m.hand(s,.269,0,.788)
        bind(hand,ball((s*.434,-.049,.633),(.114,.211,.222),body,(.31,-s*.45,0)))
    if ch==3:
        for s in signs:bind(h,ball((s*.155,-.318,1.131),(.294,.266,.337),light))
        bind(h,rod((0,-.486,1.074),(0,-.783,1.032),.141,'ff9432',.036,9,end=.027))
        bind(h,ball((0,0,1.569),(.491,.47,.259),red),ring((0,0,1.499),.447,.077,light),ball((.126,0,1.841),.124,cream))
        ribbon(root,.788,.411,coral)
        eyes(h,.189,-.565,1.216,.752)
    else:
        eyes(h,.206,-.49,1.117,.826);cheek(h,.338,-.416,1.042,.71)
        if ch==1:
            shell_cap(m.crest(1.494),1.436)
            bind(root,ball((0,.315,.828),(.517,.37,.577),'f56952'))
            ribbon(root,.856,.39,lagoon)
        if ch==2:cap(m.crest(1.381),1.507,.733,'fb396c',.714)
        if ch==4:
            bind(h,ring((0,0,1.795),.414,.057,gold));jewel(h,(0,-.473,1.469),.086,ice)
            for s in signs:
                w=m.fin(s,.314,.119,1.146)
                for j in [0,1]:bind(w,ball((s*(.653-j*.02),.191,1.374-j*.135),(.401,.123,.133),light if j else gold,(0,-s*(.714-.36*j),0)))
            jewel(root,(0,-.452,.716),.124,coral)
    return m.animate


def puffling(root,ch):
    m=Doll(root,'hop');m.pitch=-.278
    h=m.face(.539)
    tint=['','',lilac,'e1efff','ffecbf'][ch]
    bind(h,ball((0,.009,.576),(.763,.708,.541),tint))
    if ch==2:
        cap(m.crest(.947),1.031,.713,'3cbcc7',.596,True)
        bind(h,ball((0,-.326,.581),(.579,.417,.392),shade))
        eyes(h,.243,-.701,.648,.817,ice,None,False,True)
    if ch==3:
        for s in signs:bind(h,ball((.318*s,.012,1.114),(.156,.148,.497),light,(0,-s*.358,0)),
             ball((.318*s,-.118,1.125),(.072,.072,.328),'8ac5fb',(0,-s*.358,0)))
        bind(h,ball((0,-.693,.559),(.064,.046,.059),berry))
        eyes(h,.248,-.646,.663,.793,navy);cheek(h,.356,-.627,.542,.84)
    if ch==4:
        for j in range(7):
            a=j*tau/7
            bind(h,ball((.55*cos(a),.23*sin(a)+.14,.693+.18*sin(a)),(.341,.359,.363),light))
        bind(h,ball((0,.06,.917),(.525,.496,.43),light),ring((0,0,1.296),.442,.052,amber))
        eyes(h,.26,-.655,.63,.789,navy,None,navy)
        for s in signs:bind(h,rune(.54*s,-.47,.626,.116,amber))
    return m.animate
def courier(root):
    # A little brass mail engine carried by a pair of clockwork feather fans.
    m=Doll(root,'hover',.255);m.pitch=-.26
    h=m.face(.868)
    bind(root,rod((0,0,.185),(0,0,.943),.303,brass,.105,end=.537),
         ring((0,0,.327),.346,.075,gold),ball((0,-.42,.68),(.389,.203,.361),light))
    jewel(root,(0,-.609,.721),.169,coral)
    bind(h,ball((0,.014,1.367),(.68,.577,.603),'d4562d'),
         ball((0,-.207,1.311),(.661,.499,.446),navy),
         ring((0,-.037,1.647),.598,.084,gold))
    eyes(h,.242,-.656,1.344,1.058,ice,None,False,True)
    bind(h,ball((0,-.073,1.745),(.595,.546,.328),'dd5d2c'),
         rune(0,-.641,1.75,.16,light),rod((0,0,1.92),(0,0,2.363),.071,brass,.014),
         ball((0,0,2.363),.153,gold))
    fan=m.crest(2.309)
    for s in signs:
        bind(fan,ball((.46*s,0,2.299),(.49,.156,.057),gold,(.491,0,0)))
        w=m.fin(s,.405,0,1.08)
        for j in range(3):
            bind(w,ball(((1.065-j*.109)*s,.137,1.086+.185*j),
                 (.657,.202,.173),cream if j%2 else gold,(0,-s*(.642-.331*j),0)))
        a=m.hand(s,.38,0,.731)
        bind(a,rod((s*.391,0,.848),(s*.594,-.294,.37),.112,ink,.028,end=.146),
             ball((s*.619,-.329,.315),.223,'da532c'),ring((s*.609,-.334,.392),.21,.047,gold))
    def fly(a,state):
        m.animate(a,state)
        fan.rotation_euler.z=3*a
    return fly
def rig(root,ch,k):
    if k==1:return runner(root,ch)
    if k==0:return puff(root) if ch==1 else puffling(root,ch)
    if k==8:return moon(root) if ch==2 else bird(root,ch)
    if ch==1:
        if k==6:return puff(root,True)
        if k==7:return dragon(root)
        return crab(root,k==3)
    if ch==2:
        if k in (2,6):return moon(root,royal=k==6,bat=k==2)
        return forest(root,k==7)
    if ch==3:
        if k==7:return fox(root)
        if k==6:return metal(root,cold=True)
        return ram(root,k==2)
    if k==2:return courier(root)
    return metal(root,lord=k==7,lightning=k==6)

