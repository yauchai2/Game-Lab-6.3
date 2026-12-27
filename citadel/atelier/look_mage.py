"""Moonwort • tilted bell hat, rose bob, lilac mantle."""
from turntable import *
from faces import Face
from fittings import boots,belt,muffler,mantle,oval
SKIN='ffccab'
CAPE='dca1de'
TRIM='ffcb42'
BASE='864499'
BAND='72357b'
BOOT='79418a'
FRINGE='ff86a2'
HAT='9f49af'
GLOVE='dfa8df'

def head(s):
    f=Face(s,[(189,313,1,1,11),(212,313,69,65,14),(253,315,104,95,22),
        (304,316,114,111,15),(347,316,111,110,15),(385,316,100,96,31),
        (408,316,82,75,39),(421,316,62,56,43),(429,316,32,39,47),(431.5,316,.4,.3,48)],
        SKIN,[(227,391,21,19,.51),(406,391,21,19,.51)],blush='ff805b',power=2.286)
    for side in (-1,1):
        def m(x):return x if side<0 else 632-x
        def mirror(points):return [(m(x),y)for x,y in points]
        a=(230,286,352,350,5) if side<0 else (346,402,350,352,5)
        f.white(mirror([(231,347),(237,326),(253,316),(270,318),(283,333),(286,352),
            (281,369),(270,377),(251,378),(237,369)]),a,'fff6f0')
        f.iris(mirror(oval(269,347,16.8,28.3)),a,'40292a')
        f.liner([(m(x),y,m(u),v) for x,y,u,v in [(231,347,231,346),(227,332,233,337),
                (224,317,239,327),(235,317,245,322),(246,310,252,317),(260,309,261,317),
                (274,314,271,319),(282,324,280,325),(285,331,285,331)]],a)
        f.brow(mirror([(238,296),(243,289),(251,285),(260,284),(271,287),(276,292),(274,293),(259,290),(248,293)]),'f57998')
    f.dot('ff715f',(319,365),(6.4,9.8,6.6),-.02)
    s.world(23,'Smile')
    s.lock('f56654',[(x,y,f.f(x,y)+.6,r,1.45)for x,y,r in [(299,382,.1),(300,382.2,1.75),
        (306,387,1.9),(317,389.8,2),(329,387.4,2),(336,382,1.8),(337,381,.4)]],n=11)
    # Hair is a complete ring of overlapping locks with a scalloped back.
    s.world(0,'Rose bob')
    s.ell('d9567c',D(315,339,-61),(77,127,99),k=.785,n=29,m=17)
    s.ell('f77597',D(315,272,0),(101,131,68),n=29,m=18)
    s.world(31,'Petal curls')
    for i in range(-3,4):
        a=i*.532
        u=sin(a);d=-cos(a)
        t=abs(i)
        col=['ff87a6','fd81a0','f77d9b','f77598'][t]
        rows=[(241,59,24,21),(291,84,42,36),(341,111,47,42),(396,121,47,43),
            (427,120,43,41),(447,115,34,32),(457,111,21,19),(461,111,.5,.5)]
        s.arc(col,[(v-(t/3)**3*5*(v/461)**3,315+w*u,r,w*d-1,h,a*-1)for v,w,r,h in rows],
            n=22,step=3,kind='pchip')
    for side in (-1,1):
        k=lambda x:x if side<0 else 632-x
        s.tuft('ff89a4',[(k(x),y,k(u),v,z,r,roll)for x,y,u,v,z,r,roll in [
            (176,265,220,270,27,29,0),(186,320,218,313,48,36,1),(174,367,217,367,57,42,2),
            (181,414,222,404,60,40,-4),(202,436,231,419,58,32,-4),(222,444,241,430,57,21,-6),(236,444,244,436,54,10,-2),(243,441,244,437,54,4,-1),(244,439,244,439.2,54,.7,0)]],n=24)
    s.world(0,'Swept bangs')
    s.tuft('ff88a6',[(167,341,169,343,93,1),(179,304,207,334,98,30),
        (201,271,238,315,104,39),(233,240,274,283,109,43),(268,220,290,245,96,35),(278,222,279,223,82,1)],n=23)
    s.tuft('ff88a5',[(344,216,366,214,77,14),(353,243,409,227,89,46),(372,269,433,263,99,46),
        (412,313,452,289,96,36),(439,326,456,319,94,16),(454,326,455,324,94,1)],n=22)
    s.tuft('ff8eac',[(271,211,344,207,96,13),(273,247,365,247,108,42),(279,282,363,285,120,33),
        (300,326,336,326,127,19),(314,340,321,342,128,7),(317,342,318,343,128,.25)],n=26)
    hat(s)

def hat(s):
    # A tilted brim sweeps up in front. It is solid all the way under
    # the crown, including the deep plum underside and rounded edge.
    s.world(0,'Velvet brim')
    a=s.angles(54)[None,:]
    rings=[(.008,199),(.42,211),(.55,229),(.721,258),(.925,282),(.98,295),
           (.999,302),(1,310),(.98,316),(.93,312),(.786,292),(.524,253),(.1,232),(.009,215)]
    r,v=curve(rings,s.steps(3),kind='pchip').T[:,:,None]
    slant=-r*(65*cos(a)+17*sin(a))+ease((.894-r)/.38)*(23*cos(a)-17)
    # The crown pulls up one side of the brim. A narrow turn in the
    # felt takes the key light, while the inside stays plum coloured.
    lift=(5.1*sin(3*a-.38)+1.92*cos(4*a+.14))*r*r
    points=mapped(-2+207*r*cos(a),317+245*r*sin(a),-v-slant+lift)
    col=blend(hexcol(HAT),hexcol('77317e'),ease((np.arange(len(points))-s.steps(3)*6.8)/5)[:,None,None])
    roll=ease((r-.928)/.071)*ease((7*s.steps(3)+2-np.arange(len(r))[:,None])/3.7)
    s.sheet(blend(col,hexcol('ce76cd'),roll[...,None]*.72),points)
    # The tip folds away from both the face and the right shoulder.
    s.world(31,'Bent crown')
    # One continuous surface, from the underside of the band to the
    # rounded tip. At the base the two horizontal axes are independent,
    # towards the tip the ellipse stands on end, across the diagonal.
    stations=[
      # x, depth, v, horizontal radius along bend, across, vertical, tilt
      (309,-13,226,3,3,0,1),(309,-13,221,118,122,0,1),
      (309,-18,212,127,128,0,1),(307,-22,176,122,121,0,1),
      (296,-36,144,108,108,14,.78),(279,-58,110,89,88,34,.63),
      (257,-88,83,68,76,48,.38),(236,-113,79,35,67,56,.14),
      (196,-144,89,.1,57,54,0),(166,-169,109,-14,49,45,0),
      (141,-191,133,-17,33,31,0),(127,-198,148,-14,23,21,0),
      (118,-202,155,-9,14,11,0),(115,-204,157,-3,5,4,0),(114,-204,158,-.2,.3,.4,0)]
    x,d,v,r,w,h,t=curve(stations,s.steps(4)).T[:,:,None]
    ax=.7071*r*cos(a);ay=.7071*w*sin(a)
    depth=(ax-ay)*.945
    z=v-h*cos(a)-t*(.249*depth+.037*(ax+ay))
    pinch=1.-.045*(.62+.38*cos(5*a+.62))*np.exp(-((v-136.)/28.)**2)*ease((r-40)/56)
    lining=blend(hexcol('864090'),hexcol('ae52b8'),ease((192-v)/114)[...,None])
    s.sheet(lining,mapped(d+depth*pinch,x+(ax+ay)*pinch,-z))
    s.world(0,'Golden ribbon')
    rings=[(177,118,109),(177,124,114),(181,128,118),(191,130,122),(215,136,128),
           (219,136,128),(222,132,124),(223,122,107),(207,102,101),(180,113,101)]
    v,x,d=curve(rings,s.steps(2),kind='pchip').T[:,:,None]
    g=.249*d*cos(a)+.037*x*sin(a)
    silk=blend(hexcol('e6922f'),hexcol('ffd855'),ease((223-v)/31)[...,None])
    s.sheet(silk,mapped(d*cos(a)-15,x*sin(a)+309,-v+g),closed=True)
    s.name_part('Crescent brooch')
    s.clasp(D(346,167,112),54,rot(.01,-.329,.226))


def dress(s):
    s.joint(1,label='Robe')
    s.bone=34
    def bell(v,a):
        pleat=.026*cos(6*a)*ease((-v[:,:,2]+5)/77)
        v[:,:,:2]*=1.+pleat[...,None]
        v[:,:,2]+=(23*sin(a)**2+2.6*cos(6*a))*ease((-v[:,:,2]+46)/61)
        return v
    s.levels(BASE,[(456,1,1),(464,50,47),(489,65,58),(519,64,63),
        (545,63,63),(569,70,66),(613,93,82),(650,110,94),(674,116,99),
        (681,110,88),(681,1,1)],n=49,k=.968,warp=bell)
    _,p,n,c,_=s.data[-1]
    ang=np.arctan2(p[:,1]-315,p[:,0])
    s.shade(blend(c,hexcol('713483'),(.28*ease((-p[:,2]-538)/29)*ease((.018-abs(cos(ang)-.856))/.017))[:,None]))
    s.name_part('Golden hem')
    s.levels(TRIM,[(655,105,86),(656,111,95),(660,114,98),(679,123,105),
        (685,123,105),(688,118,102),(688,102,81),(684,97,78)],n=51,warp=bell)
    s.world(1,'Neck')
    s.cyl(SKIN,D(315,392,7),D(315,471,7),33,35,b=9)
    belt(s,BAND,66,67,529,561)
    s.world(1,'Buckle')
    s.buckle(TRIM,D(315,545,69),48,36,14,10,7)
    mantle(s,CAPE,(47,47,441),9,[(0,74,106,469,1,0),(26,76,110,499,2,0),
        (45,77,116,501,0,1),(67,76,114,494,0,3),(90,75,108,486,0,3),
        (119,73,108,502,1,2),(154,69,107,515,-4,3),(180,65,101,518,-5,4)],h=7,n=65,border=('eeb8eb',.884))
    muffler(s,CAPE,454,61,51,16,6,4)
    s.world(1,'Golden moon')
    s.ell(TRIM,D(317,466,79),(14,23,23),n=26)
    s.ell('ffcf43',D(317,465,88),(12,17,17),n=24)
    for b in (7,15):
        joint_skin(s,b,BASE,30.5,36,43,shorten=42)
        s.joint(b+1,label='Bell sleeve')
        end=.36*s.px*s.frames[b+1][2]
        with s.local((0,0,end)):
            s.profile(CAPE,[(-63,39,39),(-62,46,46),(-58,51,51),(-52,53,53),(-31,53,53),(-24,51,51),
                (-22,48,48),(-22,44,44),(-26,41,41),(-38,39,39)],n=26)
        s.joint(b+3,label='Glove')
        s.ell(GLOVE,(0,0,-2),(32,30,32),n=22)
        s.cyl(GLOVE,(0,0,-46),(0,0,-8),28.5,30.5,b=7)
        boots(s,b,BOOT,'ca86cd',SKIN,33,48,48,48,737,778,42)
def pose(out,src):
    out.frames[0]=[D(530,564,11),rot(.13,-.026,.354),1]
    out.frames[1]=[D(545,1167,12),rot(.018,-.024,.207),1]

