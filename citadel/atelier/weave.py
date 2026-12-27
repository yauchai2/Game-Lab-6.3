"""Build the playable meshes, local-space eyelid deltas and hero poses.
Run python3 -B citadel/atelier/weave.py. No photography, network or Blender needed.
"""
from turntable import make
from sculpt import ROOT, Maker, json, base64, np
from artisans import gifts
from finish import dress,runs

ROLES = dict(knight='sword', warrior='axe', mage='wand', ranger='longbow', assassin='daggers')
EXTRA = 'lance buckler maul fist orb codex shortbow crossbow stars crescent'.split()
# Sample the authored rings at their native density. Folds, iris edges
# and the visor have additional control stations at silhouette changes.
QUALITY = 1.0


def arrow(target):
    donor=Maker('longbow')
    gifts(donor)
    target.data.extend(block for block in donor.data if block[0]==25)


def wink(s):
    blocks=[]
    for i,(j,v,_,_,_) in enumerate(s.data):
        if j!=21:continue
        assert not s.bind[i]
        n=np.einsum('ij,jk->ik',s.motion.get(i,np.zeros_like(v)),s.frames[0][1])/s.px
        blocks.append(n)
    if not blocks:return ''
    delta=np.concatenate(blocks,axis=0)
    assert np.isfinite(delta).all() and np.abs(delta).max()<4
    data=np.rint(delta*8192).astype('<i2').tobytes()
    return base64.b64encode(data).decode()


def pack(thing,finishes=()):
    # Vertex supports in 350 directions keep long props and boots above
    # the local floor even when a stance was authored for another character.
    # The live rig already received a pose-independent bake in dress().
    # Keep the original local bake for the supplemental equipment only.
    packet=thing.pack(shade=not finishes)
    surface=runs(thing,finishes)
    if surface:packet['finish']=surface
    support={}
    t=np.arange(350)
    z=(t+.5)/175-1
    a=t*(np.pi*(3-np.sqrt(5)))
    d=np.sqrt(1-z*z)
    sphere=np.column_stack([d*np.cos(a),d*np.sin(a),z])
    for j in [0,1,2,3,4,12]:
        groups={0:(0,21,22,23,28,31),1:(1,29,32,33,34),2:(2,24,26,27),3:(3,30)}
        blocks=[v for b,v,*_ in thing.data if b in groups.get(j,(j,))]
        if not blocks:continue
        pts=np.concatenate(blocks)
        extreme=np.unique(np.argmax(np.einsum('ij,kj->ik',sphere,pts),axis=1))
        support[j]=base64.b64encode(np.rint(pts[extreme]*8192).astype('<i2').tobytes()).decode()
    if support:packet['support']=support
    return packet


def wardrobe(quality=QUALITY):
    archive={}
    poses={}
    for role,key in ROLES.items():
        s=make(role,quality)
        s.check()
        coats=dress(s)
        bind=s.pose()
        assert np.isfinite(bind).all()
        poses[role]=dict(kit=key,stand=s.stand.round(7).tolist(),plan=s.plan,bind=bind.round(7).tolist(),center=int(s.center[1]),base=int(s.base),px=int(s.px))
        for prop in dict.fromkeys(s.bind):
            target=s.split(prop)
            if prop=='longbow':arrow(target)
            blob=pack(target,[kind for p,kind in zip(s.bind,coats) if p==prop])
            if not prop and s.motion:blob['wink']=wink(s)
            archive[prop or role]=blob
    for key in EXTRA:
        a=Maker(key)
        gifts(a)
        archive[key]=pack(a)
    return archive,poses


def main():
    archive,poses=wardrobe()
    js=lambda obj:json.dumps(obj,separators=(',',':'),allow_nan=False)
    (ROOT.parent/'wardrobe.js').write_text("const Wardrobe="+js(archive)+";\nconst Gallery="+js(poses)+";\n")
    print(sum(a['count'] for a in archive.values()),'vertices in',len(archive),'kits')
    print(', '.join(f"{k} {v['count']}" for k,v in archive.items()))


if __name__=='__main__':main()
