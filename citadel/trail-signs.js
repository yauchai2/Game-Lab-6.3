'use strict'
// The small thief is scenery on the approach. Only enterClearing can turn
// it into a combatant. A missing side path never blocks the common road.
const TrailSigns=(()=>{
 let portrait,trail,card,side,spawned,exit,hot=false
 // Give skill keys back as soon as the fork leaves view or combat resumes.
 const walking=()=>phase==='fight'&&!leg.active&&!leg.danger&&!currentDetour()&&Pursuit.ticket()&&!Pursuit.ticket().entered&&
  gap(toMetres(hero),leg.start)<=10
 const shown=()=>!modal&&!FieldTools.playing&&((phase==='shop'&&!bagOpen&&bought&&Pursuit.ticket())||walking())
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function locate(p){
  const to=destination(),way=walkmap.field()
  way.find(to.x,to.z)
  const axis=way.steer(p.x,p.z,5),d=gap(p,axis)
  if(d<.8)return null
  const u=(axis.x-p.x)/d,v=(axis.z-p.z)/d
  const path=way.path(p.x,p.z)
  // A walked footprint must be off the route that a player would have
  // followed without touching any of the new controls.
  let best=null,loss=Infinity
  for(const f of [3.15,4.25,5.3])for(const s of [1,-1])for(const r of [2.72,3.32]){
   const q={x:p.x+f*u-s*r*v,z:p.z+f*v+s*r*u}
   if(gap(to,q)<to.r*.78||!walkmap.canWalk(q.x,q.z,.69)||!walkmap.direct(p.x,p.z,q.x,q.z,.38))continue
   if(way.length(q.x,q.z)<0||path.some(o=>gap(o,q)<2.24))continue
   const offset=Math.abs(q.x-p.x),above=p.z-q.z
   const score=Math.max(0,offset-2.4)*3+Math.max(0,.9-above)*2+Math.abs(f-4.25)+Math.abs(r-2.72)
   if(score<loss){best=q;loss=score}
  }
  return best
 }
 function prepare(){
  if(!Pursuit.ticket())return
  const q=locate(leg.start)
  if(q)leg.print16=q
 }
 function pick(go){
  if(!Pursuit.choose(go))return false
  if(phase==='shop')TrailUI.sync()
  else say(go?'追'+Pursuit.gearName(Pursuit.held().id)+' · 保留一席':'正路 · 照常抽四件')
  return true
 }
 function step(p){
  if(!walking()||!leg.print16||leg.follow)return
  const at=gap(p,leg.print16)<1.12
  if(at&&!leg.over16&&!Pursuit.ticket().go)pick(true)
  leg.over16=at
 }
 function key(e){
  if(!walking()||modal||FieldTools.playing||!['Digit1','Digit2'].includes(e.code))return false
  e.preventDefault()
  if(!e.repeat)pick(e.code==='Digit2')
  return true
 }
 function hit(p){
  if(!p||!exit||!shown()||Waywind.hit(p)||Wander.onHero(p))return false
  const near=(q,r)=>!!q&&Math.hypot(p.x-q.x,p.y-q.y)<=r
  if(portrait&&near(world3D.project(portrait.x,portrait.z,1),Math.max(29,world3D.units*.97)))return true
  if(near(exit,33))return true
  return exit.dots?.some(q=>near(q,15))||false
 }
 function hover(p){hot=hit(p);return hot}
 function tap(p){
  if(!hit(p))return false
  return pick(!Pursuit.ticket().go)
 }
 function models(actors){
  portrait=exit=null
  if(!shown())return
  const h=Pursuit.ticket(),now=elapsed
  if(phase==='shop'&&(card!==report||side!==h.item)){
   card=report;side=h.item;trail=locate(toMetres(hero));spawned=now;hot=false
  }
  const road=phase==='fight',q=road?leg.print16:trail
  if(!q)return
  const p=road?leg.start:toMetres(hero)
  const moving=prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const age=road?elapsedFight+1.2:now-spawned
  const a=moving?bound(age/1.1,0,1):1,u=.48+.52*(1-(1-a)**2)
  const x=p.x+(q.x-p.x)*u,z=p.z+(q.z-p.z)*u
  const running=a<.9,vanish=road?bound(1-elapsedFight*1.4,0,1):1
  const size=moving?bound(age*5,0,1)*vanish:road?0:1
  if(size>.01){
   const k=1
   actors.push({x,z,k,scale:Players3D.size(terrain.chapter,k)*size,yaw:running?lean({x:x-p.x,y:z-p.z}):lean({x:p.x-x,y:p.z-z}),
    walk:moving?age*(running?22:2.2)%12:0,ready:!running,flying:moving?.18*Math.abs(Math.sin(a*PI*4)):0})
   portrait={x,z,id:h.item.id,size,side:x>p.x?-1:1}
  }
  exit=world3D.project(q.x,q.z,.16)
  if(exit)exit={...exit,from:p,to:q,u}
 }
 function paint(){
  if(!exit||!shown())return
  const h=Pursuit.ticket(),{from:a,to:b,u}=exit
  const c=hot?'#fffbd2':h.go?'#ffda60':'#a0fff2'
  ctx.save()
  exit.dots=[]
  for(let j=3;j<10&&j<=u*10;j++){
   const v=j/10,t=world3D.project(a.x+(b.x-a.x)*v,a.z+(b.z-a.z)*v,.064)
   if(!t)continue
   exit.dots.push(t)
   const x=t.x+(j%2?4:-4),y=t.y
   dot(ctx,x,y,4.6,3.6,'#443020b3');dot(ctx,x,y-.9,3.8,2.4,c)
   for(const dx of [-3.2,0,3.2])dot(ctx,x+dx,y-4.6+Math.abs(dx)*.41,1.3,1.3,c)
  }
  const q=world3D.project(b.x,b.z,portrait?2.6:.61)
  if((hot||!portrait&&h.go)&&q&&q.x>64&&q.x<1136&&q.y>47&&q.y<580&&(!portrait||u>.84))
   label(ctx,(h.go?'改走正路':'追'+Pursuit.gearName(h.item.id)),q.x,q.y,16,c,'#38260f',4)
  ctx.restore()
 }
 function prop(w,place){
  if(!portrait)return
  const {x,z,id,size,side}=portrait
  place(id,x+side*.59,w.data.height(x,z)+1.14*size,z+.44,(id[0]==='W'?.78:.52)*size,-w.angle+.2,.19,-.12)
 }
 return {locate,prepare,pick,step,key,hover,tap,models,paint,prop,walking}
})()
