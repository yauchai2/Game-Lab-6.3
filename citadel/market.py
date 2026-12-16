"""Market props shared by the live stall, light bake and scene exporter.

The cart travels in the X/Y plane. The customer sees the -Y side.
The moving pack hangs from two loops on the valance and swings about the top rail.
"""
from diorama import ball, cube, rod, ring, path, emboss, new, gold, cream, wood, oak, lemon

def rune(x,y,z,r,colour):
    shape=[(-.43,.52),(0,1),(.43,.52),(.72,.15),(.6,-.33),(0,-1),(-.6,-.33),(-.72,.15)]
    return emboss(x,y,z,[(u*r,v*r) for u,v in shape],.25*r,colour,.065*r)

def counter():
    # Plaid picnic runner, two leather cases and a hanging coin purse.
    for i in range(7):
        x=(i-3)*.154
        cube((x,-1.039,.859),(.157,.063,.551),['e08638','fff0bd'][i%2],.017)
        ball((x,-1.044,.575),(.078,.039,.098),'df7235' if i%2==0 else 'ffe3a8')
    for z in [.712,.774,1.082]:
        cube((0,-1.079,z),(1.082,.027,.035),'b23725' if z==.712 else 'b3522c',.008)
    for i in [-1,1]:
        for x in [.633,1.184]:
            cube((x*i,-.897,.79),(.095,.104,.444),oak)
            ball((x*i,-.964,.812),.039,gold)
    path([(-.14,-1.132,1.1),(.03,-1.151,.872),(.139,-1.126,1.104)],.023,oak)
    ball((0,-1.154,.786),(.244,.139,.212),'a14c24')
    ball((0,-1.146,.968),(.155,.094,.082),wood)
    rod((0,-1.239,.779),(0,-1.31,.779),.136,'eda214',.021)
    ring((0,-1.308,.779),.099,.021,lemon,(0,1,0))
    cube((0,-1.327,.779),(.06,.017,.06),'bc6316',.009)
    # A folded roll and bindings tied to one side.
    rod((-1.362,.535,1.505),(-.534,.535,1.505),.247,'32816c',.027)
    for x in [-1.219,-.674]:
        ring((x,.535,1.505),.25,.046,'be6529',(1,0,0))

def sign():
    # No solid plaque behind the pack. The outline casts its own shadow.
    for x in [-.25,.25]:
        path([(x,-1.35,2.83),(x,-1.48,3.103),(x,-1.598,2.9)],.026,oak)
    path([(-.153,-1.526,2.902),(-.116,-1.535,3.061),(.112,-1.535,3.061),(.156,-1.526,2.902)],.047,'773521')
    cube((0,-1.534,2.591),(.826,.22,.772),'683023',.104)
    cube((0,-1.649,2.582),(.76,.193,.7),'d97827',.088)
    for s in [-1,1]:
        cube((s*.41,-1.568,2.514),(.162,.204,.369),'ad542a',.067)
        cube((s*.412,-1.636,2.6),(.166,.139,.15),'f6b241',.047)
    cube((0,-1.745,2.704),(.798,.119,.342),'ffbd4b',.059)
    cube((0,-1.803,2.62),(.69,.026,.065),'f59522',.022)
    for x in [-.228,.228]:
        cube((x,-1.843,2.564),(.092,.052,.418),'974028',.021)
        cube((x,-1.872,2.552),(.162,.063,.129),lemon,.025)
        cube((x,-1.901,2.552),(.08,.026,.054),oak,.007)
    # Rolled green mat with brass end caps.
    rod((-.469,-1.561,2.963),(.469,-1.561,2.963),.129,'1c926e',.038)
    for x in [-.294,.294]:ring((x,-1.561,2.963),.13,.034,cream,(1,0,0))

def waypost():
    new('Trailhead',(0,0,0),(0,-10,1.27),6.54,672,368)
    for x in [-.677,.677]:
        cube((x,0,-.3),(.241,.239,2.342),oak,.037)
        for z in [.603,-.776]:cube((x,0,z),(.29,.277,.098),gold)
    for s,z,c in [(1,.32,'167d75'),(-1,-.34,'b3532c')]:
        outline=[(-1.448,.338),(1.06,.338),(1.446,0),(1.06,-.338),(-1.448,-.338)]
        emboss(0,-.158,z,[(u*s,v) for u,v in outline],.23,c,.046)
        for x in [-.706,.706]:ball((x,-.291,z),.051,gold)
        path([(-.447*s,-.309,z),(.428*s,-.309,z)],.043,cream)
        path([(.273*s,-.313,z+.156),(.469*s,-.313,z),(.273*s,-.313,z-.158)],.049,cream)

