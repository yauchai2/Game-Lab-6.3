"""Gloves, boots, shoulder mantles and bands fitted on a turntable.
All height controls are in the drawing's coordinates, even for a tilted cuff.
"""
from turntable import *
from apparel import seam

def belt(s,col,half_w,half_d,top,bottom,b=5):
    s.joint(1,label='Belt')
    z=-s.origin[2]
    seam(s,col,half_w,half_d,z-bottom,z-top,rim=b)

def boots(s,b,colour,band,skin,r,width,depth,cuff,top,bottom,toe,flare=.92):
    # Each foot has a rounded sole and instep. Its heel follows the ankle
    # while the top band rolls with the shin, even on crouching actions.
    j=b-3
    joint_skin(s,j+1,skin,r*1.049,r*.998,r*.939,leg=True)
    sh,mat,scale=s.frames[j+2]
    high=(-top-sh[2])/mat[2,2]
    low=(-bottom-sh[2])/mat[2,2]
    last=s.px*.379*scale
    s.joint(j+2,label='Boot shaft')
    s.profile(colour,[(high+.8,1,1),(high+3,width*.82,depth*.82),
                     (low-2,width*.806,depth*.839),(low+17,width*.828,depth*.85),
                     (last-7,width*.84,depth*.85),(last+1,width*.7,depth*.724),(last+2,.1,.1)],n=22)
    s.name_part('Turned boot cuff')
    with s.local((0,0,high)):
        delta=low-high;d=depth*1.1
        s.profile(band,[[-.3,1,1],[0,cuff*.804,d*.822],[2,cuff*.912,d*.947],
            [9,cuff*.976,d*.989],[delta-9,cuff,d],[delta-3,cuff*.964,d*.963],
            [delta,cuff*.896,d*.914],[delta,.1,.1]],n=26,k=.944)
    s.joint(j,label='Boot')
    h=s.base+s.origin[2]
    s.profile(colour,[
        (-h,.1,.1,toe*.46),(-h+.46,width*.8,depth*.77+toe*.46,toe*.51),
        (-h+2,width*.932,depth*.9+toe*.46,toe*.495),
        (-h+6,width*.982,depth*.968+toe*.48,toe*.486),
        (-h+14,width,depth+toe*.5,toe*.5),(-.21*h,width*.994,depth*.986+toe*.487,toe*.484),
        (.19*h,width*.978,depth*.954+toe*.44,toe*.436),(.57*h,width*.941,depth*.908+toe*.332,toe*.317),
        (h*.871,width*.874,depth*.859+toe*.166,toe*.157),(h*.991,width*.829,depth*.843+toe*.055,toe*.061),(h*1.06,width*.62,depth*.665,0),(h*1.09,1,1,0)],n=27,k=flare)
    rise=np.einsum('ij,j->i',s.data[-1][1]-s.origin,s.mat[:,2])+h
    leather=hexcol(colour)
    s.shade(blend(leather*[.69,.65,.72],leather,ease((rise-5)/3.5)[:,None]))

def arms(s,b,skin,r,m,cuff,mitt,band,start,stop,shirt=None,edge=0,th=1,lean=0):
    side=1 if b==7 else -1
    joint_skin(s,b,skin,r*1.02,r,r*.942)
    if shirt:
        s.joint(b+4,label='Shoulder')
        s.ell(shirt,(0,0,0),r*1.185)
        s.joint(b,label='Sleeve')
        s.cyl(shirt,(0,0,-6),(0,0,edge),r*1.169,r*1.198,b=5)
    s.joint(b+1,label='Cuff')
    end=.36*s.px*s.frames[b+1][2]
    s.cyl(band,(0,0,end-start),(0,0,end-stop),cuff*.964,cuff,b=min(cuff*.184,9),n=25)
    s.joint(b+3,label='Glove')
    s.cyl(mitt,(0,0,-m*.832),(0,0,.15*m),m*.976,m*.994,b=m*.133)
    s.ell(mitt,(0,0,0),(m*1.01,m,m*1.117),rot(lean*side),n=24,m=15)
    if th:
        s.name_part('Thumb')
        s.ell(mitt,(-m*.372,-m*.633*side,-m*.02),(m*.411*th,m*.42*th,m*.63*th),rot(.15*side),n=18)

def muffler(s,col,y,rx,ry,r,sag,tilt=0,lift=0,n=52):
    a=s.angles(n)[:,None];phi=s.angles(16)[None,:]
    z=y+sag*(cos(a)**2-.5)+tilt*sin(2*a)+lift*cos(a)
    w=r*cos(phi)
    s.sheet(col,mapped((rx+w)*cos(a),(ry+w)*sin(a)+s.cx,-z+r*sin(phi)),closed=True)

def mantle(s,col,inner,rim,shape,h=7,n=84,border=None):
    """Wrap a collar pattern from the brooch, over the arms, down the back.
    Shape rows: abs angle [degrees], depth, width, edge v, curl, puff.
    """
    s.world(1,'Capelet')
    tab=np.array(shape)
    a=s.angles(n)[None,:]
    u=np.degrees(np.minimum(a,TAU-a))
    depth,width,y,tip,puff=np.moveaxis(PchipInterpolator(tab[:,0],tab[:,1:])(u),-1,0)
    marks=np.array([[.02,-.07],[.61,-.55],[.94,-.95],[1,-.49],[1.006,.02],[1.001,.56],[.963,.99],[.725,1],[.39,1],[.1,.49],[.021,.26]])
    t,b=curve(marks,s.steps(2),kind='pchip').T[:,:,None]
    x=blend(inner[0],depth,t)
    w=blend(inner[1],width,t)
    z=blend(inner[2],y,t)+t*t*tip
    sp=sin(P*t)
    p=mapped((x+sp*rim+h*.36*b)*cos(a),(w+sp*rim+h*.36*b)*sin(a)+s.cx,-z+sp*puff+b*h)
    base=hexcol(col)
    if border:
        tone,lo=border
        base=blend(base,hexcol(tone),ease((t-lo)*32)[...,None])
    s.sheet(base,p,closed=True)

def oval(x,y,a,b,k=1,n=12):
    t=np.arange(n)*TAU/n
    return np.stack([x+a*powr(cos(t),k),y+b*powr(sin(t),k)],axis=1)

