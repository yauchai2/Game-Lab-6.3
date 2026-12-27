"""Fine shapes for the playable cast. Executed in Blender by forge.py.

Local +Z is up, the face looks toward -Y. Thin creases and eyebrows get
separate geometry, but tiny details need far fewer sides than a silhouette.
"""
from math import sin, cos
import critters as c


def meridians(d):
    size = max(d) if not isinstance(d, (int,float)) else d
    if size < .06: return 8, 5
    if size < .136: return 10, 7
    if size < .245: return 12, 8
    if size < .43: return 14, 9
    if size < .66: return 18, 11
    return 22, 14


# The slot byte carries a 4-bit joint and a 4-bit material. The game splits
# them before uploading the geometry. Only the former drives combat tells.
BRASS, GLASS, FLAME, PEARL, JELLY = range(1,6)


def material(o, colour):
    if 'surface' in o:
        return o['surface']
    if colour in ('ffad17','ffcf19','df7320','ffac1c'):
        return BRASS
    if colour in ('90faff','78eff9','1ae9ec','079de9','a5fff7','0cc1ea','c1faff','69fff2'):
        return GLASS
    if colour in ('ef2e16','ff4217','ff5217','ff9c0f'):
        return FLAME
    if colour in ('fff7e3','defbfb','fff0c0'):
        return PEARL
    return 0


def sprout(head,z):
    bud=c.pivot('Bud',(0,0,z-.16),head)
    c.bind(bud,c.tube([(0,0,z-.097),(0,0,z+.02),(0,0,z+.081)],
                      [.062,.043,.031],'48972e',1,7))
    for s in [-1,1]:
        lift=.058 if s==1 else 0
        c.bind(bud,c.tube([(s*.006,0,z-.006),(s*.109,0,z+.104),(s*.254,.014,z+.164+lift),
                          (s*.394,.045,z+.223+lift),(s*.506,.083,z+.248+lift),(s*.542,.105,z+.259+lift)],
                          [.021,.089,.135,.114,.054,.004],'8abc22' if s==1 else 'a0ca26',1.18,9))
        c.bind(bud,c.tube([(s*.059,-.03,z+.061),(s*.161,-.061,z+.202+lift*.57),
                          (s*.257,-.064,z+.269+lift),(s*.396,-.037,z+.299+lift)],
                          [.009,.014,.011,.002],'d3e954',1,5))
    return bud


def puddle(root):
    # One real water-drop volume with its eyes set into the tangent plane.
    head=c.pivot('Jelly',(0,0,.067),root)
    body=c.ball((0,0,.558),(.813,.76,.548),c.mat('109be3',.12,.236))
    body['surface']=JELLY
    for v in body.data.vertices:
        q=v.co.z
        scale=1-.248*q-.076*q*q
        v.co.x*=scale
        v.co.y*=scale
        v.co.z=max(-.926,q)+.15*max(0,q)**14
    c.bind(head,body)
    for s in [-1,1]:
        # Tilt toward the 38° game camera, retaining the frown and the
        # readable direction of the charge while avoiding floating brows.
        x=.264*s
        face=(-.435,-s*.094,s*.295)
        c.bind(head,c.ball((x,-.639,.703),(.174,.076,.183),'defbfb',face))
        c.bind(head,c.ball((x-.037*s,-.706,.735),(.097,.048,.123),'14305d',face))
        c.bind(head,c.ball((x-.037*s-.021,-.741,.795),(.026,.016,.036),'fff7e3',face))
        c.bind(head,c.tube([(.079*s,-.683,.814),(.204*s,-.633,.869),
                           (.352*s,-.535,.912),(.463*s,-.406,.945)],
                           [.024,.052,.044,.012],'1f316d',1,8))
        c.bind(head,c.ball((s*.416,-.668,.526),(.089,.036,.042),'6bcbfe',(-.175,0,s*.522)))
    c.bind(head,c.tube([(-.132,-.758,.521),(-.048,-.772,.554),(.066,-.775,.547),(.141,-.752,.507)],
                       [.008,.015,.017,.007],'185481',1,6))
    bud=sprout(head,1.138)
    def animate(a,state):
        leap=max(0,sin(a))**1.07
        squeeze=max(0,-sin(a+.56))
        head.scale=(1+squeeze*.145-leap*.087,1+squeeze*.148-leap*.067,1-.21*squeeze+.135*leap)
        head.location.z=.067+.21*leap
        head.rotation_euler.x=-.073+.066*cos(a)
        bud.rotation_euler.y=.231*sin(a-.66)
        bud.rotation_euler.x=.071*cos(a)
        if state=='ready':
            head.scale=(1.13,1.09,.69)
            head.location.z=.08
        if state=='hit':head.rotation_euler.x=-.26
    return animate
