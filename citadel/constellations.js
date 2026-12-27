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
    effect('fissure',p.x,p.y,.55,{r:s.r,color:colour,angle:Math.atan2(d.y,d.x),lane:j})
    burst(s,p,s.r,s.v*scale,colour,false);impact(.6);sound('crash',p.x);strikeScene(p,d,s.r,PI)
   })
  }
 }else if(id==='G17'){
  const p=anchor||from
  burst(s,p,s.r,s.v*scale,colour,false)
  effect('cry',p.x,p.y,.56,{r:s.r,color:colour})
  for(const m of nearest(p))if(m.k!==3&&dist(m,p)<=s.r)shove(m,p,20,.8)
  if(scale===1)focusGain(2)
 }else if(id==='G24'){
  arrowRain(s,destination,s.v*scale,s.r,true)
 }else if(['G21','G27'].includes(id)){
  if(!context.jump)context.jump={start:from,end:blinkSpot(hero,a,bound(a.range||188,8,188))}
  const {start,end}=context.jump
  if(window.Tide?.flight())TideRelay.blink(s,start,end)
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
    burst(s,q,s.r,s.v*scale,colour,false)
    if(id==='G21')effect('refraction',q.x,q.y,.42,{r:s.r,color:colour,exit:!!j})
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
  effect('pull',center.x,center.y,.48,{r:r+60,color:magicColors[id]})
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

// A sustained spell reads its actual zone and lifetime every frame. Removing
// the zone (including a refresh or a cancelled slide) removes its footprint.
function createGuildArt(b){
 const {v,foot,floor,offset,screen,stroke,facet,crescent,glow,quad,light,noise,soft,sat,rim,patch}=b
 const {sin,cos,PI}=Math
 function windup(p,id,u){
  const c=b.color(magicColors[id]),k=soft(u)
  // Draw energy toward the held socket until the actual release key.
  const r=.24+.52*(1-u)
  for(let j=0;j<2;j++){
   stroke(8,x=>{
    const a=PI*j+u*2.1+x*1.66
    const q=screen(p,a,r*(1-.46*x))
    q.w=sin(PI*x);return q
   },.062,c,k,0xfff8c6)
  }
  quad(p,.119*k,.127*k,.25,c,k,.86,5)
  glow(p,.7*k,c,.47*k)
  light(p,.33*k,c)
 }
 function seal(o,r,t,k,pulse){
  // Open on the front, a row of translucent ramparts rises with each blessing.
  const n=b.busy?5:7
  for(let j=0;j<n;j++){
   const a=j*TAU/n+.22,h=(.58+.68*pulse)*(.83+.17*cos(3*a))
   const side=PI*.75/n
   for(let i=0;i<4;i++){
    const t=a+side*(i*.5-1),u=t+side*.5
    const top=x=>floor(o,x,r*.87,.08+h*(1-.32*((x-a)/side)**2))
    const p=top(t),q=top(u)
    patch(floor(o,t,r*.91),p,floor(o,u,r*.91),q,0xc35912,0xffca28,.81*k,.51*k,.94)
    patch(p,v().copy(p).addScaledVector(b.up,.065),q,v().copy(q).addScaledVector(b.up,.065),0xffdc68,0xfffccf,.79*k,.86*k)
   }
   if(!b.quiet){
    const u=(t*.72+noise(j))%1,p=floor(o,a,r*.84,h+u*.82)
    quad(p,.032,.087,a*.19,0xfff6a0,k*sin(u*PI),.8,5)
   }
  }
  for(let s of [-1,1]){
   stroke(14,u=>floor(o,-PI*.5+s*PI*u,r*(.23+.26*sin(PI*u)**2+.23*u)),.065,0xd87312,.88*k,0xfffbc2)
  }
 }
 function vortex(o,r,t,k,pulse){
  const n=b.busy?3:4
  const core=offset(o,0,0,.09)
  quad(core,r*.39,r*.23,0,0x291546,.83*k,1,10)
  for(let j=0;j<n;j++){
   const a=TAU*j/n+t*1.54
   stroke(21,u=>{
    const p=floor(o,a+u*3.7,r*(1-.88*u),.112+.21*u*u+.06*sin(u*6+t*3))
    p.w=sin(PI*u)**.66*(.92+.36*pulse)
    return p
   },r*.092,j%2?0x825af2:0x4729a0,.93*k,0xccacff)
   if(!b.quiet)for(let i=0;i<3;i++){
    const u=(i/3+noise(j)+t*.67)%1
    const p=floor(o,a+u*3.7,r*(1-.85*u),.43-.19*u)
    facet(p,offset(p,a+u*3.7+2,.17),.047,0x8651dc,0xe3ceff,k*sin(PI*u))
   }
  }
  glow(core,.91,0x9843ff,.37*k)
 }
 function briar(o,r,t,k,pulse){
  // Off-centre serpentine canes weave across the patch. Staggered shoots
  // curl up out of the soil instead of meeting at a hub.
  const n=b.busy?3:4
  for(let i=0;i<n;i++){
   const angle=.35+(i>1?1.1:0)+(i%2?PI:0),phase=i*3.5
   const reach=.77+.095*noise(i+8),curl=.28+.12*sin(phase+t*1.57)
   const vine=(u,shadow=false)=>{
    const bend=soft((u-.72)/.28)
    const along=(2*u-1)*reach-curl*bend*bend
    const side=.26+.16*sin(phase+u*8.1+.18*sin(t*2.04))-.29*bend
    const q=offset(o,angle,r*along)
    const lift=.119+.085*sin(phase+u*9)**2+.13*pulse+.035*sin(phase+t*2)
    const p=floor(q,angle+PI/2,r*side,shadow?.055:lift+bend*(.55+.39*noise(i+6)+.16*pulse))
    p.w=.25+sin(PI*u)**.46*(1.39-.89*u)
    return p
   }
   if(!b.busy)stroke(16,u=>vine(u,true),.165,0x423721,.32*k)
   let side,crest,base
   const steps=b.busy?13:20
   for(let j=0;j<=steps;j++){
    const u=j/steps,p=vine(u),w=p.w*.082
    const dir=v().subVectors(vine(Math.min(1,u+.025)),vine(Math.max(0,u-.025)))
    const normal=dir.cross(b.eye).normalize()
    const lo=v().copy(p).addScaledVector(normal,-w)
    const hi=v().copy(p).addScaledVector(normal,w)
    const mid=v().copy(p).addScaledVector(normal,.28*w).addScaledVector(b.eye,w)
    if(j){
     patch(base,crest,lo,mid,0x3c5a21,0xb2ce37,k*.89,k)
     patch(crest,side,mid,hi,0xb2ce37,0x538628,k,k*.96)
    }
    base=lo;crest=mid;side=hi
   }
   for(let j=0;j<4;j++){
    const u=.16+.188*j+.054*noise(i*7+j),p=vine(u),side=j%2?-1:1
    const dir=angle+side*(.81+.74*noise(i+j*4))
    const q=offset(p,dir,.44+.2*noise(j+1),.18+.16*sin(t*2+u*6+i))
    if(j!==1||!b.busy)facet(p,q,.136,0x278038,0x8fc92c,k*.94,.47)
    if(j%2===0)facet(p,offset(p,angle-side*1.17,.13,.26+.21*pulse),.083,0x952b11,0xffb238,k,.18)
   }
   const p=vine(.982)
   facet(p,offset(p,angle-.22,-.29,.22),.12,0x952511,0xffc24b,k,.17)
  }
 }
 function mist(o,r,t,k,pulse){
  const n=b.busy?8:15
  for(let j=0;j<n;j++){
   const u=(t*.53+noise(j+3))%1,a=j*2.4+.44*t
   const d=r*(.43+.41*noise(j+7)),p=floor(o,a,d,.12+.62*u)
   const s=r*(.25+.19*u),f=sin(PI*u)*k
   quad(p,s*1.31,s*.68,.29*sin(a),0x342351,f*.69,1,10)
   quad(offset(p,a,.1,.16),s,s*.62,.2,0xb395f7,f*.32,.94,10)
  }
  for(let j=0;j<3;j++){
   const a=j*TAU/3+.5*t
   stroke(15,u=>{
    const q=floor(o,a+1.97*u,(.88-.24*u)*r,.16+.16*u+.16*sin(u*6+t+2*j))
    q.w=sin(u*PI);return q
   },.078+.062*pulse,0xbda2ff,.68*k,0xf6dbff)
  }
 }
 const zones={G14:seal,G20:vortex,G23:briar,G26:mist}
 function field(s,z){
  const id=s.i.id,o=foot(z.center),r=z.r/METRE,age=Math.max(0,s.t-z.life)
  const t=b.quiet?.58:age,pulse=b.quiet?.22:1-soft((1-sat(z.tick))/.56)
  const k=(b.quiet?1:.44+.56*soft(age/.22))*(.17+.83*soft(z.life/.39))*(z.lane||b.busy?.7:1)
  const c=b.color(z.color)
  // The boundary is active immediately, even as the central shape opens.
  rim(o,r,c,.82*k,.073,36,.036)
  if(!b.busy)rim(o,r*.992,0xfffadd,.72*k,.084,36,.014)
  const a=b.danger?.75:1,size=b.quiet?1:.32+.68*soft(age/.25)
  zones[id](o,r*size,t,k*a,pulse)
  if(id!=='G20')b.step(o,r,1-pulse,c,k*a)
  if(pulse>.03)light(o,.52*pulse*k*a,c)
 }
 function summon(s){
  for(const pet of s.zone.pets){
   const t=elapsed-pet.born
   if(t<0||t>=.72||pet.hp<=0||b.quiet)continue
   const o=foot(pet),k=1-soft((t-.18)/.54),green=pet.id==='G09'
   const r=(pet.giant?1.17:.66)*(.5+.5*soft(t/.24))
   const c=green?0xa3dc38:0x589aff
   for(let j=0;j<3;j++){
    const a=TAU*j/3+3*t
    const p=floor(o,a,r*.89,.2+t*.86)
    if(green)facet(p,offset(p,a+.5,.27,.26),.092,0x288c39,0xdef873,k)
    else crescent(o,a,1.84,r,.12,t*.93+.19,.24,c,0xdefdff,k,9)
   }
   glow(offset(o,0,0,.49),r*1.45,c,.38*k)
  }
 }
 // These are timed world positions, not inventory icons. The leading end of
 // the arc reads from the same clock that allows detonation or a return.
 function clock(o,r,fraction,c,rimColor,k){
  rim(o,r,c,k*.82,.075,32,.071)
  if(fraction<=.002)return
  const end=TAU*fraction
  stroke(Math.ceil(32*fraction),u=>floor(o,-PI/2+end*u,r,.099),.043,rimColor,k)
  const tip=floor(o,-PI/2+end,r,.116)
  quad(tip,.084,.084,0,0xfffffc,k,.91,5)
 }
 function sealGem(s){
  const {center,life}=s.mine,o=foot(center)
  const t=b.quiet?0:6-life,c=b.color(magicColors[s.i.id])
  const mirror=s.form==='T05',r=mirror?1.17:.915
  const k=(b.danger?.69:.96)*(.59+.41*soft(life/.24))
  clock(o,r,sat(life/6),c,mirror?0xb8ffff:0xfff4be,k)
  if(mirror){
   // Two small, inclined panes rotate at opposite shoulders.
   for(let j=0;j<2;j++){
    const a=j*PI+t*1.78,p=offset(o,a,r,.95+.12*sin(t*3))
    const rot=PI/2+.22*sin(a),q=screen(p,rot,.44),d=screen(p,rot,-.44)
    const l=screen(p,rot+1.44,.26),h=screen(p,rot-1.36,.26)
    patch(q,h,l,d,0xa3ffe8,0x269ed0,k*.73,k*.36,.92)
    stroke(4,(_,i)=>[q,l,d,h,q][i],.039,c,k,0xf3ffff)
    facet(screen(p,rot,-.13),screen(p,rot,.21),.069,0x2dbaa6,0xfbffe3,k)
   }
   return
  }
  const p=offset(o,0,0,.47+.066*sin(t*3.3))
  glow(p,.85,c,.57*k)
  for(const sign of [-1,1]){
   const a=t*1.37+sign*PI/2
   crescent(o,a,2.63,.62,.133,.082,.074,c,0xffe8bb,k)
   const q=offset(p,a,.135,.013)
   facet(offset(q,a,.046,-.23),offset(q,a,-.108,.339),.133,c,0xffebba,k,.59)
  }
  quad(p,.092,.113,0,0xfff4c8,k,1,5)
 }
 function returnGate(trace){
  const f=sat(Math.min(trace.expires-elapsedFight,hero.dash)/1.2)
  const o=foot(trace),k=b.danger?.69:.96
  clock(o,.751,f,0x6236ba,0x91fdf9,k)
  const w=b.quiet?0:.069*sin(elapsed*4)
  for(const sign of [-1,1]){
   stroke(18,u=>{
    const phase=PI*u,p=offset(o,0,sign*.351*sin(phase),.74-.67*cos(phase)+w)
    p.w=.54+.72*sin(phase);return p
   },.075,sign===1?0x7352e4:0x397fc6,k,0xabffff)
  }
  glow(offset(o,0,0,.63),.83,0x7327ee,.47*k)
 }
 function spring(bloom){
  // The original spring heals actors within 106 simulation units on tick.
  const o=foot(bloom.p),r=106/METRE
  const t=b.quiet?0:4-bloom.life,k=soft(bloom.life/.32)*(b.danger?.52:.96)
  rim(o,r,0x37b153,k,.082,32,.044)
  rim(o,r-.019,0xe6ff95,k*.88)
  for(let j=0;j<7;j++){
   const a=j*2.4+.32,rise=.29+.21*noise(j)
   const p=floor(o,a,j===0?.1:r*(.47+.38*noise(j+8)))
   facet(p,offset(p,a,.29,rise),.103,0x1e9636,0xc2e83c,k)
   facet(p,offset(p,a+2.23,.25,rise*.66),.089,0x339d31,0xecff81,k)
   const u=(noise(j)+t*.64)%1
   const q=offset(p,a,.081*sin(t*3+j),.23+u*.94)
   if(!b.quiet)quad(q,.056,.078,a,0xeeffa2,sin(PI*u)*k,.85,5)
   if(j%2===0){
    const bud=offset(p,a,.08,.37+.06*sin(j+t*3))
    // Overlapping petal cups and a warm centre, at each head of the stem.
    for(let n=0;n<3;n++){
     const m=screen(bud,2.06*n+a,.084)
     quad(m,.13,.102,a+n,n===2?0xffbea3:0xffe6cf,.95*k,1,5)
    }
    quad(bud,.087,.068,0,0xffab12,k,1,5)
   }
  }
  glow(offset(o,0,0,.36),1.31,0x8ff024,k*.29)
 }
 function fold(f,t){
  const a=foot(f,1.02,43),d=foot({x:f.tx,y:f.ty},1.02,43)
  const alpha=1-soft(t)
  if(f.role==='assassin'){
   const angle=Math.atan2(d.z-a.z,d.x-a.x)
   for(let j=0;j<(b.quiet?1:3);j++){
    const h=j-.92
    stroke(12,u=>{
     const p=v().lerpVectors(a,d,u)
     const q=offset(p,angle+PI/2,.56*h*sin(PI*u),.45*h+.24*sin(u*PI+h+t*2))
     q.w=sin(PI*u)**.58;return q
    },.168,0x582152,alpha,0xff74c4)
   }
   for(let i=0;i<2;i++){
    const p=i?a:d
    crescent(p,angle+PI*i-1,1.82,.71,.31,-.18,1.39,0xb21d87,0xffdaec,alpha)
    if(!b.quiet)quad(p,.52,.93,-.29,0x281837,.59*alpha,1,10)
   }
   return
  }
  for(let i=0;i<2;i++){
   const p=i?d:a
   stroke(23,u=>{
    const angle=u*TAU
    const q=screen(p,0,cos(angle)*(.38+.18*t))
    q.addScaledVector(b.up,sin(angle)*1.06)
    q.w=.68+.32*cos(2*angle);return q
   },.071,0x6061d8,alpha,0xdcffff)
  }
  if(f.role==='mage'){
   for(let j=0;j<(b.quiet?1:5);j++){
    const p=v().lerpVectors(a,d,noise(j+1))
    const q=offset(p,j*.89,.34,.66*sin(j*2.7)+(b.quiet?0:.63*t))
    facet(q,offset(q,.13,.14,.32),.11,0x5559c4,0xb1ffff,alpha)
   }
  }
  for(let j=0;j<(b.quiet?1:3);j++){
   stroke(13,(u,i)=>{
    const q=v().lerpVectors(a,d,u)
    q.y+=sin(PI*u)*(b.quiet?0:(j-1)*.69+.16*sin(4*PI*u+t*5+j))
    q.w=.39+sin(PI*u)*.63;return q
   },.062,j===1?0x9963fe:0x67baf9,alpha,0xffffff)
  }
 }
 function zoneHit(f,t){
  const o=foot(f),r=f.r/METRE,u=b.quiet?.7:1-(1-t)**3,k=1-soft(t)
  if(f.type==='pull'){
   for(let j=0;j<5;j++)crescent(o,j*TAU/5+u*2,.95,r*(1-.73*u),.205,.12+.26*u,.29,f.color?0x805fea:0x169684,0xe8faff,k,9)
  }else if(f.type==='cry'){
   // The sound front opens outwards, leaving the centre and feet clear.
   for(let j=0;j<3;j++){
    const wave=sat((t-j*.127)*1.42)
    if(!wave||wave>=1)continue
    const reach=r*(1-(1-wave)**2.3)
    for(let s=0;s<3;s++){
     const a=s*TAU/3+.46*j
     const force=1-soft((wave-.32)/.68)
     crescent(o,a,2.04,reach,.8*(1-wave),.21+.36*j,.25,0xdc3e0d,0xfff4a6,force,14,.28)
     if(!b.busy)stroke(14,x=>{
      const p=offset(o,a+2.04*x,reach*.958,.33+.35*j+.26*sin(PI*x))
      p.w=sin(PI*x);return p
     },.082,0xd44610,.82*force,0xffca44)
     if(j===0&&!b.quiet)for(let i=0;i<4;i++){
      const p=floor(o,a+i*.51,reach,.16+.47*wave)
      quad(p,.64,.31,.25*sin(i),0xeab475,.51*k,1,10)
     }
    }
   }
   b.debris(o,r,16,t,0xb9581c,0xffdc79,k,11)
  }else{
   const c=f.exit?0x40c9ff:0x6361ff
   for(let j=0;j<4;j++){
    const a=j*PI/2+.91*u
    crescent(o,a,1.4,r*u,.27,.25,.33,c,0xe1ffff,k,12)
    const p=floor(o,a,r*u)
    facet(p,offset(p,a,.16,(1-t)*(.5+noise(j))),.109,c,0xd9feff,k)
   }
  }
 }
 return {windup,field,summon,sealGem,returnGate,spring,owns:id=>Object.hasOwn(zones,id),fold,zoneHit}
}
