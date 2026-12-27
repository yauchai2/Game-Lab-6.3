"""Surface finishes and short-range occlusion for FARBOUND's moving rigs.

The bake runs only in weave.py. Keep it in each attachment's frame so that a
sword cannot leave a baked silhouette on a face after the player puts it away.
"""
from collections import defaultdict
import numpy as np
from scipy.spatial import cKDTree
from sculpt import unit

# These IDs are shared with renderer.js. Cloth and hide use the base shader.
SKIN, HAIR, PORCELAIN, METAL, STONE, IRIS, GLINT, ENAMEL = range(1, 9)


def finish(role, label, colors):
    if label in ('Complexion','Nose','Ear','Neck'):return SKIN
    if label=='Iris':return IRIS
    if label=='Catchlight':return GLINT
    if label=='Eyes' or (label=='Smile' and colors[0,1]>.61):return ENAMEL
    if label in ('Copper hair','Cresting flame','Petal curls','Rose bob','Swept bangs',
                 'Chestnut hair','Locks','Lavender','Lilac fringe','Twin plumes'):return HAIR
    if label in ('Silver sword','Lunar fang','Silver guard','Crescent','Golden ribbon',
                 'Star emblem','Shield studs','Plume socket','Moon crescent','Buckle','Golden moon'):return METAL
    if label in ('Suspended aquamarine','Teardrop topaz','Crescent with suspended aqua stone'):
        return STONE if colors[0,2]>colors[0,0] else METAL
    if role=='knight' and label in ('Visored helm','Pauldron','Gauntlet','Elbow','Knee','Boot'):return PORCELAIN
    if label in ('Forged copper buckle','Lunar staff','Walnut','Fern leaf pin','Yew'):
        if colors[0,0]>.85 and colors[0,1]>.50:return METAL
    return 0


def dress(s):
    """Sample neighbouring surfaces across the folds of a single garment.

    Each probe is a sphere touching the vertex. Empty space at the normal
    and four off-axis directions is unoccluded. Do not cast from blinking
    surfaces, pose-dependent elbows or equipment onto other groups.
    """
    groups=defaultdict(list)
    coats=[]
    for i,(bone,_,_,color,_) in enumerate(s.data):
        kind=finish(s.name,s.labels[i],color)
        if kind==HAIR:
            # Brush colour into the ends of the locks in the joint frame.
            # This moves with the head, including the wind-tossed strands.
            z=s.data[i][1][:,2]
            tone=np.clip((z-z.min())/max(1.,np.ptp(z)),0,1)[:,None]
            color*=.902+.108*tone
            if s.name=='warrior':color[:,1]+=.074*tone[:,0]**2
            np.minimum(color,1.,out=color)
        coats.append(kind)
        if bone in (21,22,23) or bone>=35:continue
        groups[s.bind[i],s.parent(bone)].append(i)
    for (prop,parent),indices in groups.items():
        if len(indices)<2:continue
        p=np.vstack([s.data[i][1] for i in indices])/s.px
        n=np.vstack([s.data[i][2] for i in indices])
        tree=cKDTree(p)
        a=unit(np.cross(n,np.where(np.abs(n[:,2:])>.9,(1,0,0),(0,0,1))))
        b=np.cross(n,a)
        depth=np.zeros(len(p))
        for r,weight in ((.065,.55),(.196,.45)):
            for direction in (n,.79*n+.613*a,.79*n-.613*a,.79*n+.613*b,.79*n-.613*b):
                d=tree.query(p+direction*r,distance_upper_bound=r*.787)[0]
                depth+=weight*.2*np.clip(1-d/(r*.787),0,1)
        offset=0
        for i in indices:
            c=s.data[i][3]
            shadow=depth[offset:offset+len(c),None]
            # Warm the recesses where hair meets the cheek. Cloth holds
            # a little more of the blue bounce from the sky.
            hue=(.30,.47,.51) if coats[i]==SKIN else (.45,.42,.35)
            if s.labels[i]=='Nose':shadow=shadow*.27
            c*=1.-shadow*hue
            offset+=len(c)
    return coats


# The alternate weapons are made in artisans.gifts. Their named paints
# are still uniform here, before the contact bake darkens each vertex.
HARD={'ffb632','ffcf2e','fff072','ffce4b','ffb836','e69a1a','f2bc59',
      'ffe985','ffcc3d','ffc935','f58924','bd5b18','ee5f27','ffe777','c4ecff',
      '3c4261','7987ae','465578','415575','d4edfc','e0f2ff','68caff'}
JEWELS={'75f9ff','7affdb','57dffa','8559ea','ff91cd','8b6ded','76c6ff'}


def runs(target,kinds=()):
    """Encode whole surfaces. Include the projectile appended to the bow."""
    out=[]
    count=0
    for i,(_,vertices,_,colors,_) in enumerate(target.data):
        if i<len(kinds):
            kind=kinds[i]
        else:
            ink=bytes(round(v*255) for v in colors[0]).hex()
            kind=METAL if ink in HARD else STONE if ink in JEWELS else 0
        count+=len(vertices)
        if out and out[-1][1]==kind:out[-1][0]=count
        else:out.append([count,kind])
    return out if any(kind for end,kind in out) else []
