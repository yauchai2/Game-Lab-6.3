"""One surface from shoulder to wrist, or hip to ankle.

A pair of intersecting caps looks convincing at game scale, but leaves a
sharp line across a studio portrait. These lofts use a moving bend plane
and a quadratic fillet, driven by the two actual lengths. The roll of the
forearm does not twist the elbow. Rest profile along +Z, in metres.
"""
import numpy as np

PARENTS={35:7,36:15,37:5,38:13,39:5,40:13}
def flexion(j,p,a,b,dir):
    # a,b (frames,1), dir (frames,3) is the distal bone's local direction.
    pivot=.379 if j in (37,38) else .36
    half=.231 if j in (35,36) else .137
    x,y,z=p.T[None].transpose(1,0,2)
    ix,iy,iz=dir.T[:,:,None]
    radial=np.maximum(np.hypot(ix,iy),.00001)
    vx,vy=ix/radial,iy/radial
    d=z-pivot
    u=np.clip(.5+.5*d/half,0.,1.)
    t=np.maximum(d-half,0.)+half*u*u
    # Centre follows two straight segments with a C1 blend inside the bend.
    arc=np.arctan2(u*b*radial,(1.-u)*a+u*b*iz)
    cs=np.cos(arc)
    sn=np.sin(arc)
    reach=x*vx+y*vy
    # Offset the outside of a deep bend to preserve the silhouette.
    dd=reach*(cs-1.)
    bend=np.sin(np.pi*u)**2*(1-iz)*half*.129
    dx=t*b*ix+dd*vx-bend*vx
    dy=t*b*iy+dd*vy-bend*vy
    dz=(t*(b*iz-a)-sn*reach)/a
    return np.stack([dx,dy,dz],axis=-1)

def skin(s,b,skin,r0,r1,r2,leg=False,armour=False,shorten=0.):
    from sculpt import P,cos,sin,mapped,unit
    channel=(39 if armour else 37) if leg else 35
    j=channel+int(b>10)
    hinge=.379 if leg and not armour else .36
    assert PARENTS[j]==b
    src,mat,upper=s.frames[b]
    dest,dist,lower=s.frames[b+1]
    z0=-r0*.90/s.px
    # The end ring disappears inside the hand or the boot cuff.
    angle=np.linspace(.0004,P*.5,s.n(5))
    tip=np.linspace(0,P*.5-.001,s.n(4))[1:]
    a=s.angles(21)[None,:]
    m=s.n(12)
    t=np.r_[z0*cos(angle),np.linspace(.036,.113,3),
            np.linspace(.151,2*hinge-.14,m),2*hinge-.059,
            2*hinge,2*hinge+.041*sin(tip)]
    radii=np.interp(t,[0,hinge*.88,hinge*1.44,2*hinge],[r0,r1,r1*.65+r2*.35,r2])/s.px
    radii[:len(angle)]*=sin(angle)
    radii[-len(tip):]*=cos(tip)
    if shorten:
        # Stop flared sleeves inside the turned cuff, before the glove.
        end=2*hinge-shorten/(s.px*lower)
        t=t*np.minimum(1,end/(2*hinge))
    original=mapped(radii[:,None]*cos(a),radii[:,None]*sin(a),t[:,None])
    flat=original.reshape(-1,3)
    direction=np.dot(mat.T,dist[:,2])
    off=flexion(j,flat,np.array([[upper]]),np.array([[lower]]),direction[None])[0]
    v=np.einsum('ij,kj->ki',mat,(flat+off)*np.array([1.,1.,upper]))*s.px+src
    s.world(j,'Knee' if leg else 'Elbow')
    s.sheet(skin,v.reshape(original.shape),flip=1)
    # The game and pose baker use the rest surface, while static presentation
    # and Cycles stills use the actual curvature of the signature pose.
    dr=np.gradient(radii,t)
    n=unit(mapped(cos(a),sin(a),-dr[:,None]))
    s.extras[j]=(flat,n.reshape(-1,3))
