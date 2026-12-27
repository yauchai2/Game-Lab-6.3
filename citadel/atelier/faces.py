"""Rounded faces. Eyelids, eyebrows and smiles follow the cheek surface.
Contours are drawn in portrait coordinates and ray fitted, with an additional
set of positions for blinking. Nothing is projected at run time.
"""
from sculpt import *

class Face:
    def __init__(self,s,keys,skin,cheeks,blush='ff7654',power=2.24):
        self.s=s
        self.unit=s.px/364. if hasattr(s,'profile_x') else 1.
        self.skin=skin
        self.power=power
        s.world(0,'Complexion')
        keys=np.asarray(keys)
        self.fn=PchipInterpolator(keys[:,0],keys[:,1:],axis=0)
        self.lims=keys[0,0],keys[-1,0]
        # Sample densely along both sides of the jaw arc.
        v=curve(keys[:,0],s.steps(3),kind='pchip')[::-1][:,None]
        az=np.linspace(-P*.48,P*.48,s.n(52),endpoint=False)
        yaw=np.r_[az,np.linspace(P*.48,TAU-P*.48,s.n(19),endpoint=False)][None,:]
        u,w,depth,extra=self.fn(v[:,0]).T[:,:,None]
        d,x=ellipse(yaw,2/self.power)
        surface=mapped(extra+d*depth,u+w*x,-v)
        s.sheet(skin,surface)
        pts=s.data[-1][1]
        soft=np.zeros(len(pts))
        for x,y,w,h,amt in cheeks:
            r=np.hypot((pts[:,1]-x)/w,(pts[:,2]+y)/h)
            soft+=amt*ease((1.21-r)/.49)*ease((pts[:,0]-5)/61)
        s.shade(blend(hexcol(skin),hexcol(blush),soft[:,None]))
    def f(self,x,y):
        u,w,d,c=np.moveaxis(self.fn(np.clip(y,*self.lims)),-1,0)
        return c+d*np.maximum(1-abs((x-u)/w)**self.power,.002)**(1/self.power)
    def patch(self,col,pts,z,part=21,arc=None,fat=0.,label='Eyes',mid=None,step=3):
        # Smooth tangency and a tiny rolled edge. The backing layer sinks
        # just below the surrounding face. Dark lids have a raised rim.
        s=self.s
        s.world(part,label)
        bd=curve(pts,s.steps(step),loop=True)
        if mid is None:mid=bd.mean(0)
        else:mid=np.asarray(mid)
        roll=np.linspace(.001,.91,max(4,s.n(7)))
        span=np.r_[roll,.976,1.,1.][...,None,None]
        uv=mid+(bd[None]-mid)*span
        x,y=np.moveaxis(uv,-1,0)
        height=(fat*(1-span[:,:,0]**2)+z)*self.unit
        height[-3:,0]-=[.03,.36,max(2.1,z*self.unit+.44)]
        p=mapped(self.f(x,y)+height,x,-y)
        area=np.sum(bd[:,0]*np.roll(bd[:,1],-1)-bd[:,1]*np.roll(bd[:,0],-1))
        s.sheet(col,p,flip=1 if area>0 else -1)
        if arc is not None:
            # Eyelids curl down to a shallow arc and lashes keep a slim line.
            left,right,v0,v1,curve_rise,visible=arc
            factor=np.clip((x-left)/(right-left),0,1)
            v=v0+(v1-v0)*factor+4*curve_rise*factor*(1-factor)
            if visible:
                v+=(y-np.mean(bd[:,1]))*.19
                push=height*.68
            else:
                v+=.009*(y-mid[1])
                push=-5.2
            blink=mapped(self.f(x,v)+push,x,-v)
            s.motion[len(s.data)-1]=(blink-p).reshape(-1,3)
    def dot(self,col,pt,r,spin=0.,z=2,part=0,label='Nose'):
        u,v=pt
        s=self.s;s.world(part,label)
        dzdx=(self.f(u+1,v)-self.f(u-1,v))*.5
        dzdy=(self.f(u,v+1)-self.f(u,v-1))*.5
        def surface(p):
            a=p@rot(spin).T
            a[:,:,0]+=a[:,:,1]*dzdx-a[:,:,2]*dzdy
            return a
        s.ell(col,D(u,v,self.f(u,v)+z*self.unit),r,n=21,m=12,warp=surface)
    def ear(self,x,y,d,w,h,side=1,slant=0):
        s=self.s
        s.world(0,'Ear')
        # Shallow shell with a warm recess.
        with s.local(D(x,y,d),rot(slant,0,.41*side)):
            s.profile(self.skin,[[-w*.75,.01,.01],[-w*.5,h*.83,w*.82],[0,h,w],[w*.42,h*.83,w*.81],[w*.57,h*.68,w*.67],[w*.55,h*.49,w*.5],[w*.37,h*.35,w*.34],[w*.31,.08,.08]],spin=rot(0,P*.5),step=2,n=21)
            _,p,_,_,_=s.data[-1]
            a=np.einsum('ij,jk->ik',p-s.origin,s.mat)
            s.shade(blend(hexcol(self.skin),hexcol('eb7744'),(.43*ease((.68-np.hypot(a[:,1]/w,a[:,2]/h))/.47)*ease(a[:,0]/12))[:,None]))
    def white(self,pts,arc,col='fff5ee',**kw):
        self.patch(col,pts,1.85,arc=(*arc,False),fat=.68,**kw)
    def iris(self,pts,arc,col='392729',**kw):
        self.patch(col,pts,3.23,arc=(*arc,False),fat=.69,label='Iris',**kw)
        # Keep highlights attached to the moving iris. The same lid
        # contour carries both shapes under the skin during a blink.
        s=self.s
        x,y=np.asarray(pts).T
        u=.5*(x.max()+x.min());v=.5*(y.max()+y.min())
        height=-s.data[-1][1][:,2]
        bottom=ease((height-v+3)/(y.max()-v+4))[:,None]
        s.shade(hexcol(col)+bottom*np.array([.106,.072,.049]))
        r=min(np.ptp(x),np.ptp(y))*.114
        a=np.arange(8)*TAU/8.
        light=np.stack([u-1.45*r+r*cos(a),v-1.16*r+r*sin(a)],axis=1)
        self.patch('ffeedd',light,4.39,arc=(*arc,False),fat=.25,label='Catchlight',step=1)
    def lid(self,pts,arc,col='2e2021',**kw):
        self.patch(col,pts,4.71,arc=(*arc,True),fat=.41,label='Eyeliner',**kw)
    def brow(self,pts,col,arc=None,**kw):self.patch(col,pts,6.22,22,arc=(*arc,True) if arc else None,fat=1.18,label='Brow',**kw)
    def mouth(self,col,pts,z=1.78,**kw):self.patch(col,pts,z,23,fat=.54,label='Smile',**kw)


    def liner(self,contours,arc,col='2f2021'):
        # An eyelash can be non-convex. Span each pair of curves directly
        # so the underside stays clean and the white remains visible.
        s=self.s
        s.world(21,'Eyeliner')
        a,b,c,d=curve(contours,s.steps(4)).T[:,:,None]
        theta=s.angles(12)[None,:]
        k=.5+.5*powr(sin(theta),.59)
        x=blend(a,c,k);y=blend(b,d,k)
        h=(.27+5.24*powr(cos(theta),.46))*self.unit
        p=mapped(self.f(x,y)+h,x,-y)
        s.sheet(col,p)
        l,r,y0,y1,rise=arc
        u=np.clip((x-l)/(r-l),0,1)
        v=blend(y0,y1,u)+4*rise*u*(1-u)+4.6*self.unit*sin(theta)+.054*(y-y.mean())
        blink=mapped(self.f(x,v)+h*.72,x,-v)
        s.motion[len(s.data)-1]=(blink-p).reshape(-1,3)

