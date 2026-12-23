'use strict'
// One chapter keepsake costs one accessory slot. Placing it where a
// weapon and a skill meet gives both effects at the cost of other links.
// Follow-up hits are deferred to avoid recursive procs or double kill credit.
const Keepsakes=(()=>{
 const ink=['#ffe356','#6eeaff','#ddff86','#cdf6ff','#ffe284']
 const link=(a,b)=>a.id[0]==='H'&&'WG'.includes(b.id[0])||b.id[0]==='H'&&'WG'.includes(a.id[0])
 function layout(q,bag){
  const parts=bag.filter(b=>b!==q&&link(q,b)&&edge(q,b))
  return {arm:parts.some(i=>i.id[0]==='W'),magic:parts.some(skill)}
 }
 function caption(i,bag=inventory){
  if(i.id[0]!=='H')return ''
  const q=bag.find(o=>o.id===i.id)
  if(!q)return '信物 · 每趟可帶一件飾品'
  const {arm,magic}=layout(q,bag)
  return arm&&magic?'已相鄰 · 武器與技能':arm?'已相鄰 · 武器':magic?'已相鄰 · 技能':'留在背包生效 · 靠近武器或技能可強化'
 }
 function begin(){
  const item=inventory.find(i=>i.id[0]==='H')
  hero.reply18=item&&!trial?{...layout(item,inventory),id:item.id,colour:ink[+item.id[2]-1],until:0,queue:[],lights:0,n:0,side:0,stamp:0}:null
 }
 function queue(a,p,delay=0,extra={}){
  if(a.queue.length>7)return
  a.queue.push({at:elapsedFight+delay,p:loc(p),...extra})
 }
 function dodge(p,danger){
  const a=hero.reply18
  if(!a||a.until>elapsedFight)return
  if(a.id==='H01'){
   a.until=elapsedFight+2.45
   queue(a,p,.57)
   effect('nova',p.x,p.y,.55,{r:a.arm?158:112,inner:a.arm?141:96,color:a.colour})
   sparkle(p.x,p.y,'#ffc828',6)
  }else if(a.id==='H04'&&danger)cold(p)
 }
 function cold(p){
  const a=hero.reply18
  if(a?.id!=='H04'||a.until>elapsedFight)return
  a.until=elapsedFight+5.8;queue(a,p,.06)
 }
 function note(m,s,e){
  const a=hero.reply18
  if(!a||e?.post18||e?.reply18||!leg.active||m.practice)return
  const main=e?.main||e?.duet&&!e.heavy,spell=s?.i||e?.duet&&e.heavy
  if(a.id==='H03'){
   if(a.lights&&main&&a.until<=elapsedFight){
    queue(a,m,.056,{n:a.lights});a.lights=0;a.until=elapsedFight+.88
   }
   if(m.hp<=0&&!m.crystal)a.lights=Math.min(a.arm?4:3,a.lights+1)
  }
  if(!main&&!spell||a.until>elapsedFight)return
  if(a.id==='H02'){
   if(main&&a.mark){
    queue(a,a.mark,0,{to:loc(m)})
    a.mark=null;a.until=elapsedFight+2.6
   }else if(spell&&!a.mark){
    a.mark=loc(m);a.since=elapsedFight
    effect('nova',m.x,m.y,.35,{r:57,inner:42,color:a.colour})
   }
  }
  if(a.id==='H05'){
   if(elapsedFight-a.stamp>4.25)a.n=a.side=0
   const side=main?1:2
   if(side===a.side)return
   a.side=side;a.stamp=elapsedFight
   if(++a.n===3){
    a.n=a.side=0;a.until=elapsedFight+2.15
    queue(a,m,0,{echo:false})
    if(a.arm)queue(a,m,.52,{echo:true})
   }
  }
 }
 function issue(a,q){
  const color=a.colour,id=a.id,p=q.p
  const power=(9+hero.power*.37+wave*1.45)*(1+Math.min(.22,(run.flourish||0)*.021))
  const live=m=>m.hp>0&&!m.crystal
  const damage=(m,k,slow=0)=>hit(m,power*k,color,slow,null,db[id].name,{reply18:true,from:p})
  const arc=(x,y)=>effect('bolt',x.x,x.y-32,.28,{tx:y.x,ty:y.y-32,color})
  function circle(x,r){
   effect('nova',x.x,x.y,.41,{r,inner:r*.74,color});sparkle(x.x,x.y,color,9)
  }
  stageStats.keepsake18=(stageStats.keepsake18||0)+1
  const targets=mobs.filter(live)
  if(id==='H01'){
   const r=a.arm?158:112
   circle(p,r)
   for(const m of targets)if(dist(m,p)<=r&&clearShot(m,p,.14)){
    if(a.magic&&m.k!==3)m.stun=Math.max(.91,m.stun)
    damage(m,1.25,.25)
   }
  }else if(id==='H02'){
   const r=a.arm?102:62
   arc(p,q.to);circle(q.to,r)
   for(const m of targets)if(along(m,p,q.to)<=r&&clearShot(m,q.to,.14)){
    m.wet=2.4;damage(m,1.16,a.magic?.49:0)
   }
  }else if(id==='H03'){
   let from=hero
   for(let j=0;j<q.n+(a.magic?1:0);j++){
    const close=targets.filter(m=>live(m)&&dist(m,p)<328&&clearShot(m,p,.13)).sort((m,n)=>dist(m,p)-dist(n,p))
    if(!close.length)break
    const m=close[j%close.length]
    if(m===from)from=hero
    arc(from,m);damage(m,.58);from=m
   }
  }else if(id==='H04'){
   circle(p,179)
   for(const m of targets)if(dist(m,p)<179&&clearShot(m,p,.14)){
    if(a.arm&&m.k!==3)m.frozen=Math.max(1,m.frozen)
    damage(m,.61,.5)
   }
   if(a.magic){
    if(!Duet.leadDown())grantShield(Math.max(17,hero.shield),Math.max(3,hero.guard))
    const peer=Duet.actor();if(peer?.hp>0)peer.ward=Math.max(peer.ward,3)
   }
  }else if(id==='H05'){
   circle(p,q.echo?245:195)
   for(const m of targets)if(dist(m,p)<(q.echo?245:195)&&clearShot(m,p,.14))damage(m,q.echo?.56:.92)
   if(!q.echo&&a.magic)for(const s of skills)s.cd=Math.max(0,s.cd-.65)
  }
  sound(id==='H04'?'glacial':id==='H02'?'plip':id==='H01'?'pick':'resonance',p.x)
 }
 function tick(){
  const a=hero.reply18
  if(!a)return
  if(a.mark&&elapsedFight-a.since>5)a.mark=null
  for(let i=a.queue.length-1;i>=0;i--)if(a.queue[i].at<=elapsedFight)issue(a,a.queue.splice(i,1)[0])
 }
 function draw(){
  const a=hero.reply18
  if(!a||phase!=='fight'||modal||clearing)return
  if(a.mark){
   const v=world3D.project(a.mark.x/METRE,a.mark.y/METRE,.042)
   dot(ctx,v.x,v.y,16,12,'#aff8ff',2)
   dot(ctx,v.x,v.y,9,6,'#1687bf',2)
  }
  const count=a.lights||a.n
  if(!count)return
  const v=world3D.project(hero.x/METRE,hero.y/METRE,1.1)
  for(let n=0;n<count;n++){
   const u=(prefs.motion?elapsed*2:0)+n*TAU/count
   const x=v.x+Math.cos(u)*43,y=v.y+Math.sin(u)*21
   dot(ctx,x,y,6,6,'#2858489c')
   dot(ctx,x,y,4,4,a.colour)
   dot(ctx,x-1,y-1,2,2,'#fffbe7')
  }
 }
 return {caption,layout,link,begin,dodge,cold,note,tick,draw}
})()
