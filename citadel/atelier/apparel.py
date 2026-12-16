"""Patterns cut to each character's measurements, in their signature pose."""
from sculpt import *
from flex import skin as joint_skin

def seam(s,col,width,depth,zlo,zhi,rim=6,n=32,warp=None):
    h=zhi-zlo
    rr=min(rim,h*.4)
    s.profile(col,[[zlo,1,1],[zlo,width-rr,depth-rr],[zlo+.28*rr,width-.36*rr,depth-.36*rr],[zlo+rr,width,depth],[zhi-rr,width,depth],[zhi-.28*rr,width-.36*rr,depth-.36*rr],[zhi,width-rr,depth-rr],[zhi,.3,.3]],n=n,step=1,warp=warp)

def booted(s,left,hip,knee,ankle,leg,w,h,boot,cuff,calf,sideways=.46,rest=.379,sole=None,fat=.99):
    # Ankle controls foot roll. The cuff sits on the shin and turns with it.
    bi=4 if left else 12
    side=1 if left else -1
    a=s.chain(bi+1,hip,knee,rest,'Upper leg')
    b=s.chain(bi+2,knee,ankle,rest,'Lower leg')
    joint_skin(s,bi+1,leg,w*1.066,w*.979,w*.87,leg=True)
    s.joint(bi+2)
    s.name_part('Boot shaft')
    seam(s,boot,w*1.241,w*1.25,b-h*.846,b+27,rim=14,n=23)
    s.name_part('Rolled boot cuff')
    hh=h*.508
    wide=calf
    with s.local((0,0,b-h)):
        s.profile(cuff,[[-1,.26,.26],[-1,.87*wide,.875*wide],[0,.934*wide,.942*wide],[5,.976*wide,.981*wide],
            [14,.99*wide,.998*wide],[hh-16,wide,wide],[hh-4,wide*.96,wide*.967],[hh,wide*.88,wide*.88],[hh-1,.2,.2]],step=2,n=25,k=.956)
    s.joint(bi,ankle,rot(0,0,side*sideways),label='Boot toe')
    offset=s.base+ankle[2]
    # Toe cap grows towards +X with a small lift at the instep.
    def warp(v,a):
        v[:,:,0]*=fat
        v[:,:,2]*=offset/58
        v[:,:,1]*=calf/97
        v[:,:,0]*=calf/97
        return v
    s.profile(boot,[[-58,.1,.1,26],[-57,62,91,27],[-54,83,106,28],[-41,89,117,30],[-19,89,118,29],[3,86,113,22],[28,81,97,15],[49,74,78,3],[66,59,61,1],[77,35,37,0],[79,.1,.1,0]],k=.844,n=26,step=2,warp=warp)
    if sole:
        s.profile(sole,[[-58,1,1,27],[-57,66,88,27],[-54,82,106,27],[-48,86,111,27],[-46,82,105,27]],k=.836,n=26,step=2,warp=warp)

def sleeves(s,left,sh,elbow,hand,shirt,skin,mitt,band,w=48,extra=.97,sleeves=.38,rest=.36):
    b=7 if left else 15
    s.joint(b+4,sh,label='Shoulder')
    if shirt:s.ell(shirt,(0,0,0),w*1.1,n=20)
    a=s.chain(b,sh,elbow,rest,'Upper arm')
    if shirt:
        s.name_part('Short sleeve')
        s.cyl(shirt,(0,0,-23),(0,0,a*sleeves),w*1.12,w*1.168,b=8)
    s.joint(b+2,elbow,label='Elbow')
    d=s.chain(b+1,elbow,hand,rest,'Forearm')
    joint_skin(s,b,skin,w,w*.96,w*extra)
    s.joint(b+1)
    s.name_part('Glove cuff')
    s.cyl(band,(0,0,d-1.73*w),(0,0,d-.35*w),w*1.204,w*1.24,b=w*.246,n=24)
    s.joint(b+3,hand,axis(hand-elbow),label='Mitten')
    s.ell(mitt,(0,0,0),(w*1.12,w*1.109,w*1.246),n=21,m=14)

def cloth(s,col,keys,ring,n=42,k=1.,step=3):
    # Vertical coordinates are in the picture, local to the torso.
    center=s.origin[2]
    s.profile(col,[[-q[0]-center,*q[1:]] for q in keys[::-1]],n=n,k=k,step=step,warp=ring)

def bowtie(s,x,y,d,r,mat=None):
    s.world(1,'Star clasp')
    s.roundstar('ffcc27',D(x,y,d),r,mat,pad=.54,loft=.208)


