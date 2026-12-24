'use strict'
// A bell bee hovers at the edge of melee. The amber sight line locks at the
// start of its cue. After release the droplet flies straight, even if the
// knight moves. Only an intentional perfect block can send one back.
let droplets=[]
function hoverBee(m,dt){
 const h=Duet.aim(m),d=dist(m,h)||1
 m.walk=(m.walk+dt*24)%12
 if(m.draw){
  const cue=m.draw
  cue.t+=dt
  if(cue.t>=cue.life){
   const a=cue.aim,profile=Seasons.profile()
   droplets.push({x:m.x,y:m.y,owner:m,a,t:0,left:494,speed:profile.speed*Math.min(298,207+4*wave),back:false})
   sound('nectar',m.x)
   m.draw=null;m.cast=m.elite?1.34:2.08
  }
  return
 }
 m.cast-=dt
 if(m.cast<=0&&d<=355){
  m.visible15=null;m.draw={aim:direction(h.x-m.x,h.y-m.y),life:m.elite?.78:.96,t:0}
  sound('buzz',m.x)
  return
 }
 const dx=(h.x-m.x)/d,dy=(h.y-m.y)/d
 const f=dt*(m.slow>0?1-m.rate:1),sign=m.uid%2?1:-1
 const speed=d>292?99:d<145?-42:8
 const bank=sign*36*Math.cos(m.seed+elapsedFight*1.6)
 m.x+=(dx*speed-dy*bank)*f;m.y+=(dy*speed+dx*bank)*f
 for(const o of mobs){
  if(o===m||o.hp<=0)continue
  const gap=dist(m,o)||1
  if(gap<54){m.x+=(m.x-o.x)/gap*(54-gap)*dt*3;m.y+=(m.y-o.y)/gap*(54-gap)*dt*3}
 }
 constrain(m)
}
function tickDrops(dt){
 for(const p of droplets){
  if(p.owner.hp<=0){p.finished=true;continue}
  const prev={x:p.x,y:p.y},dest=p.back?p.owner:hero
  if(p.back)p.a=direction(dest.x-p.x,dest.y-p.y)
  const d=Math.min(p.left,p.speed*dt)
  p.t+=dt;p.left-=d;p.x+=p.a.x*d;p.y+=p.a.y*d
  if(Scout.projectile(p,prev)||!walkmap.canWalk(p.x/METRE,p.y/METRE,.175)){
   p.finished=true
   if(prefs.motion)sparkle(prev.x,prev.y-39,p.back?'#8afaff':Seasons.profile().light,5)
   continue
  }
  if(!p.back&&Techniques.shield(prev,p)){p.finished=true;continue}
  if(Duet.drop(p,prev)){p.finished=true;continue}
  if(along(dest,prev,p)<(p.back?31:25)){
   if(p.back){
    p.owner.stun=Math.max(p.owner.stun,.8);p.owner.draw=null
    hit(dest,Math.round(1.45*hero.power+41),'#4fe5fd',0,null,Seasons.profile().shot+'反彈')
    effect('burst',dest.x,dest.y-31,.32,{r:57,color:'#6efaff',lift:31})
    p.finished=true
   }else{
    const h=hero,source={x:h.x-p.a.x*80,y:h.y-p.a.y*80,k:4,type:10,visible15:p.owner.visible15,cool:0,elite:p.owner.elite}
    const before=h.hp+h.shield,result=attackPlayer(source)
    if(p.scout&&stageStats.pursuit){
     if(before>h.hp+h.shield)stageStats.pursuit.hits++
     else stageStats.pursuit.avoided++
     if(result==='perfect')Scout.counter(p.owner,'反彈')
    }
    if(phase!=='fight')return
    if(result==='perfect'&&p.owner.hp>0){
     p.back=true;p.speed=735;p.left=1400;p.x=h.x;p.y=h.y
     p.a=direction(p.owner.x-h.x,p.owner.y-h.y)
     stageStats.reflects++
     sparkle(h.x,h.y-37,'#7ffffc',15);sound('returnBee',h.x)
    }else p.finished=true
   }
  }
  if(p.left<=0){if(p.scout&&!p.finished)stageStats.pursuit.avoided++;p.finished=true}
  if(p.finished&&prefs.motion)sparkle(p.x,p.y-40,p.back?'#8afaff':Seasons.profile().light,4)
 }
 droplets=droplets.filter(p=>!p.finished&&p.owner.hp>0)
}
function paintBeeCue(m){
 const {aim:a,t,life}=m.draw,f=Math.min(1,t/life)
 const p=projectPoint(m,1.05)
 const edge={x:m.x+494*a.x,y:m.y+494*a.y}
 stopAtWall(m,edge,.175)
 const steps=Math.ceil(dist(m,edge)/24),points=[p]
 for(let j=1;j<=steps;j++)points.push(projectPoint({x:m.x+(edge.x-m.x)*j/steps,y:m.y+(edge.y-m.y)*j/steps},1.05))
 ctx.save()
 ctx.setLineDash([7,7])
 if(SpellStage.moving())ctx.lineDashOffset=-t*22
 ctx.beginPath()
 for(const v of points)ctx.lineTo(v.x,v.y)
 ctx.strokeStyle=Seasons.profile().ink+'e3';ctx.lineWidth=4.5;ctx.stroke()
 ctx.strokeStyle='#fff9d9';ctx.lineWidth=2;ctx.stroke()
 ctx.setLineDash([])
 const r=(16+14*(1-f))*world3D.units/METRE
 dot(ctx,p.x,p.y,r,r,Seasons.profile().ink,3)
 ctx.beginPath();ctx.arc(p.x,p.y,r,-PI/2,TAU*f-PI/2);ctx.lineWidth=3.5;ctx.strokeStyle='#fff3a9';ctx.stroke()
 shine(ctx,p.x,p.y,6+9*f,Seasons.profile().light)
 ctx.restore()
}
// Enemy rounds have a closed rim, a shaded belly and a reflected glint.
// The return is cyan and has two short wakes. Rebuild from the distance
// travelled in this direction, so a reflection cannot bridge across a turn.
function paintDrops(b){
 const profile=Seasons.profile()
 for(const p of droplets){
  b.rewind()
  const r=p.back?.29:.265,angle=Math.atan2(p.a.y,p.a.x)
  const travel=Math.max(0,(p.back?1400:p.scout?477:494)-p.left)
  const len=Math.min(b.quiet?.45:p.back?1.72:1.18,travel/METRE)
  const o=b.foot(p,1.05),c=p.back?0x1285c8:b.color(profile.ink)
  const lit=p.back?0x63fdff:b.color(profile.light)
  const base=b.foot(p)
  b.quad(base,r*.98,r*.43,0,0x492b22,.39,1,10)
  if(len>.005){
   b.stroke(6,u=>{
    const q=b.offset(o,angle,-len*(1-u))
    q.w=u**.83;return q
   },.175,c,.83,lit)
   if(p.back&&!b.quiet)for(const side of [-1,1]){
    b.stroke(7,u=>{
     const q=b.offset(o,angle,-len*(1-u))
     q.y+=side*.29*Math.sin(PI*u);q.w=Math.sin(PI*u)
     return q
    },.042,0xd6fffe,.97)
   }
  }
  b.quad(o,r*1.22,r*1.22,0,0x51203a,.82,1,5)
  b.quad(o,r*1.14,r*1.14,0,0xfff8dc,.99,1,5)
  b.quad(o,r,r,0,c,1,1,5)
  b.quad(b.screen(o,1.42,r*.116),r*.87,r*.78,0,lit,.93,1,5)
  b.quad(b.screen(o,2.19,r*.53),r*.277,r*.197,.62,0xfffee1,1,1,5)
  if(!b.quiet)b.glow(o,r*2.42,lit,.26)
 }
}
