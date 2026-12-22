'use strict'
for(const [id,t] of Object.entries(classAbilities))magicColors[id]=t[5]
function taint(s,m,scale=1){
 lingering(m,s.v*scale*.35,'#bafa66',3,'蝕月毒鏢',s)
}
function schoolContact(s,m,scale){
 const id=s.i.id
 if(id==='G13')spellWard(4,3,s)
 if(id==='G15')shove(m,hero,38,.2)
 if(id==='G25')taint(s,m,scale)
}
function specialCast(s,scale,anchor,context,a){
 const id=s.i.id,colour=magicColors[id],from=loc(hero),destination=anchor||targetAt(a)
 if(id==='G16'){
  const d=anchor?direction(anchor.x-from.x,anchor.y-from.y):a
  for(let j=0;j<3;j++){
   const p=anchor?castSpot(anchor,d,j*83):castSpot(from,d,69+j*83)
   later(.117*j,()=>{
    effect('fissure',p.x,p.y,.5,{r:s.r,color:colour})
    burst(s,p,s.r,s.v*scale,colour);impact(.6);sound('crash',p.x);strikeScene(p,d,s.r,PI)
   })
  }
 }else if(id==='G17'){
  const p=anchor||from
  burst(s,p,s.r,s.v*scale,colour)
  effect('rune',p.x,p.y,.64,{r:s.r,color:colour})
  for(const m of nearest(p))if(m.k!==3&&dist(m,p)<=s.r)shove(m,p,20,.8)
  if(scale===1)focusGain(2)
 }else if(id==='G24'){
  arrowRain(s,destination,s.v*scale,s.r,true)
 }else if(['G21','G27'].includes(id)){
  if(!context.jump)context.jump={start:from,end:blinkSpot(hero,a,bound(a.range||188,8,188))}
  const {start,end}=context.jump
  if(scale===1){
   hero.inv=Math.max(hero.inv,.31)
   Object.assign(hero,end)
   if(id==='G27')focusGain()
   else effect('fold',start.x,start.y-43,.33,{tx:end.x,ty:end.y-43})
  }
  if(id==='G27')SpellStage.mirror.begin(start,end,a,scale)
  for(const [j,q] of [start,end].entries()){
   later(j*.18,()=>{
    if(id==='G27')SpellStage.mirror.cut(s,q,j,a,scale)
    burst(s,q,s.r,s.v*scale,colour,id!=='G27')
    if(id==='G21')effect('rune',q.x,q.y,.42,{r:s.r,color:colour})
   })
  }
 }else return false
 return true
}
function arrowRain(s,p,power,r,gale=false){
 const target=loc(p),color=magicColors[s.i.id],flight=.29
 if(gale)SpellStage.area.loose(target)
 for(let j=0;j<3;j++){
  let arrows
  later(.148*j,()=>{
   if(gale)arrows=SpellStage.area.rain(target,r,j,flight)
   else effect('rain',target.x,target.y,.36,{r,color,offset:j*PI*.48})
  })
  later(.148*j+flight,()=>{
   burst(s,target,r,power,color,!gale)
   strikeScene(target,{x:1,y:0},r,PI)
   if(gale)SpellStage.area.gust(target,r,j,arrows)
   else sound('release-shortbow',target.x)
  })
 }
}
function classPulse(s,center,r){
 const id=s.i.id
 if(id==='G14'&&dist(hero,center)<r&&nearest(center).some(m=>dist(center,m)<=r))spellWard(6,3,s)
 if(id==='G20'){
  for(const m of nearest(center)){
   const d=dist(m,center)
   if(m.k!==3&&d<r+60&&d>12)shove(m,center,-Math.min(d*.8,74),.13)
  }
  effect('pull',center.x,center.y,.48,{r:r+60})
 }
 if(id==='G23'){
  if(s.ensnared?.cast!==s.casts)s.ensnared={cast:s.casts,targets:new Set()}
  for(const m of nearest(center))if(m.k!==3&&dist(center,m)<=r&&!s.ensnared.targets.has(m.uid)){
   if(m.stun<.98)Techniques.root(m)
   m.stun=Math.max(m.stun,.98);s.ensnared.targets.add(m.uid)
  }
 }
}
function prepareMagic(s,a){
 const id=s.i.id,h=hero,path=signaturePath()
 if(job==='mage'&&tagged(s.i,'傷害')&&useFocus()){
  const p=targetAt(a)
  effect('meteor',p.x,p.y,.38,{r:106,color:'#c58cff'})
  later(.38,()=>{burst({damage:0,slow:0,source:'祕法輪轉'},p,106,68,'#c58cff');sound('crash',p.x)})
  if(h.paths.glyph&&profession().signature.includes(id)){
   for(const t of skills)t.cd=Math.max(0,t.cd-1)
   procPath('glyph',h)
  }
 }
 if(h.paths[path]&&profession().signature.includes(id)&&job!=='mage'){
  if(job==='assassin')h.dash=Math.max(0,h.dash-1)
  focusGain(job==='ranger'?2:1);procPath(path,h)
 }
 const bond=guildBonds.find(b=>b.key===s.pair),mate=related(s)
 if(!bond||!mate)return
 // A bond needs two distinct casts. Echoing never arms or consumes it.
 if(mate.weaveUntil>elapsedFight){
  s.weaveUntil=mate.weaveUntil=0
  const focus=mate.weaveAt,place=id==='G26'?loc(h):targetAt(a)
  later(.067,()=>resolveBraid(bond.weave,s,a,bond.a===id?focus:place))
 }else{
  s.weaveUntil=elapsedFight+4
  s.weaveAt=id==='G26'?loc(h):targetAt(a)
  sparkle(h.x,h.y-58,'#ffbc52',5)
 }
}
function resolveBraid(kind,s,d,target){
 const p=loc(hero),color=profession().glow
 const q=target||targetAt(d)
 const e={from:p,key:skillPairs.find(r=>r.key===s.pair).name,color}
 proc(s,hero)
 if(kind==='ring'){
  spellWard(22,4,s);burst(s,p,148,40,color)
  for(const m of nearest(p))if(dist(m,p)<=148)shove(m,p,55,.4)
 }else if(kind==='fork'){
  for(const angle of [-.19,.19])dart(e,turned(d,angle),56,'sun',{length:474,pierce:true})
 }else if(kind==='quake'||kind==='shade'){
  const v=kind==='quake'?p:nearest(p).find(m=>dist(m,p)<304&&clearShot(p,m))||q
  for(let j=0;j<3;j++)later(j*.18,()=>{
   burst(s,v,125,32,color)
   effect(kind==='quake'?'fissure':'spin',v.x,v.y,.48,{r:118,color,reach:124,angle:j*PI/3})
  })
  if(kind==='quake')focusGain(3)
  else hero.dash=0
 }else if(kind==='nova')barrage(e,d,47,'sun',6,{pierce:true,length:342})
 else if(kind==='ice'){
  for(const m of nearest(q))if(dist(m,q)<141&&m.k!==3)m.frozen=1.35
  burst(s,q,141,73,'#91edff');effect('rune',q.x,q.y,.42,{r:136,color:'#80c8ff'})
 }else if(kind==='prism'||kind==='hunt'){
  const n=kind==='hunt'?4:3
  const foes=nearest(p).filter(m=>dist(m,p)<485&&clearShot(p,m))
  for(let j=0;j<n;j++){
   const m=foes[j%foes.length]
   if(m)missile({x:p.x,y:p.y-42},m,color,'G03',()=>hit(m,27,color,.25,s))
   else dart(e,turned(d,(j-n*.5+.5)*.24),27,'longbow',{pierce:true,length:453})
  }
 }else if(kind==='rain')arrowRain(s,q,25,125)
 else if(kind==='venom'){
  burst(s,q,139,46,'#e396fa')
  for(const m of nearest(q))if(dist(m,q)<139)taint(s,m)
  focusGain()
 }
}
