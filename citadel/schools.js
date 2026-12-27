'use strict'
// All secondary damage passes through hit without an attack event. No proc can generate a second proc.
const Schools=(()=>{
 const list={
 knight:[
 ['盾反','精準格擋震飛敵人，重擊獲盾，重擊或格擋後推開近敵。','T05','S09'],
 ['飛盾','轉換目標、施法或重擊後擲出跳盾，彈射兩次再回到身旁。','T01','S03'],
 ['聖火','施法後下一擊點燃地面，持續灼燒敵人。','T02','S01'],
 ['槍陣','位移或格擋後沿瞄準方向貫穿敵陣，重擊可提早觸發。','T07','S04'],
 ['堡壘','停步命中三次構築護盾，翻滾時釋放衝擊。','T08','S12']],
 warrior:[
 ['旋風','走動約兩米或重擊時繞身掃兩圈。','T07','S03'],
 ['震地','重擊或施法後擊出延伸的三段裂隙。','T08','S09'],
 ['狂怒','連續命中累積怒氣，五次後爆發並加速。','T02','S02'],
 ['流血','同一目標累積三道傷口後撕裂，向附近敵人濺射。','T04','S01'],
 ['重拳','重擊或翻滾後追加兩段向前的拳風。','T07','S07']],
 mage:[
 ['冰霜','擊中減速目標、施法後命中或重擊引爆冰環，短暫凍結小怪並緩速。','T04','S05'],
 ['連雷','施法後首次命中或轉換目標引出跳躍閃電。','T02','S03'],
 ['隕石','遠距命中、施法後命中或重擊在目標位置召來延遲隕石。','T10','S09'],
 ['召喚','施法召喚跟隨身邊的光靈，自動追擊四次。','T07','S08'],
 ['黑洞','施法在最近的敵人腳下形成吸力場，最後坍縮。','T03','S06']],
 ranger:[
 ['穿透','四米外命中或重擊沿箭路貫穿，再朝你目前位置折返。','T01','S03'],
 ['散射','翻滾或近距命中，向前射出扇形箭。','T02','S04'],
 ['毒箭','箭矢施毒，帶毒目標倒下時散出毒霧。','T04','S01'],
 ['陷阱','施法在近敵腳下、翻滾在原地留下捕獸陷阱，第一個踏入的敵人會被定身。','T03','S05'],
 ['回旋','移動兩米或施法後繞向附近敵人再折返，重定位可改變回程。','T01','S07']],
 assassin:[
 ['背刺','翻滾後首次命中或重擊從敵人身後追斬。','T07','S04'],
 ['分身','位移、重擊或施法後留下殘影，延遲模仿橫斬。','T07','S07'],
 ['飛鏢','換目標、重擊或施法後射出五道放射飛鏢，可擊中身後敵人。','T02','S03'],
 ['暗影','翻滾記住起點，下次命中時影線掃過兩點之間。','T08','S06'],
 ['毒爆','三次命中標記同一目標後爆炸，擊殺可提早引爆。','T04','S01']]
 }
 const hues=['#a1ecff','#ffd667','#ff9471','#96f39b','#dd9bff']
 const at=()=>Number.isInteger(run.school9)?run.school9:profile.schools9?.[job]??[0,1,2][run.stance||0]
 const info=()=>list[job][at()]
 // Two easy entrances for each weapon, not a restriction on builds. One
 // leans on weapon timing, one on position or alternating skills.
 const matches={
  sword:[0,2],lance:[3,0],buckler:[1,4],
  axe:[3,0],maul:[1,4],fist:[2,4],
  wand:[4,0],orb:[1,3],codex:[2,1],
  longbow:[0,3],shortbow:[4,1],crossbow:[2,0],
  daggers:[0,3],stars:[4,2],crescent:[1,3]
 }
 const fit=(id=discipline().id)=>matches[id]
 function pick(n){
  if(!Number.isInteger(n)||!list[job]?.[n]||!prep()||drag||lab||trial||modal)return
  if(atHome()){profile.schools9??={};profile.schools9[job]=n}
  else {run.school9=n;for(const h of historyStack)h.run.school9=n}
  FieldNotes.mark('school',{n});saveGame();sound('pick')
 }
 function begin(){
  if(trial||lab&&!lab.practice)return
  run.school9=at()
  hero.legend9=Object.keys(Relics.gifts).find(tag=>inventory.some(i=>i.mods?.includes(tag)||i.socketBonus?.mods?.includes(tag)))||null
  hero.school={readyLegend:0,id:job+at(),c:hues[at()],n:0,ready:0,cast:false,marks:[],last:loc(hero),combo:0,boost:0}
  const kit=hero.school.kit=Weave.equip()
  hero.power*=kit.boost
  if(kit.ward)grantShield(hero.shield+kit.ward,6)
  const weight={
   knight:[1.19,.9,.98,1,.9],warrior:[1,1.12,1,.82,.95],mage:[1.13,.87,1,1,.94],
   ranger:[1,.94,.85,1,.83],assassin:[.94,.95,1.06,1.16,.97]
  }
  hero.school.p=hero.power*weight[job][at()]*(.405+.046*Math.min(3,inventory.filter(i=>i.cut||i.extra).length))
 }
 function units(p,r){
  return nearest(p).filter(m=>m.hp>0&&!m.practiceHidden&&dist(m,p)<r&&clearShot(p,m,.1))
 }
 function pulse(p,r,mult=1,kind='',motif='',beat=0){
  const a=hero.school
  if(!a)return
  burstVisual(p,r,a.c,motif,beat)
  for(const m of units(p,r)){
   if(kind==='pull')shove(m,p,-22,0)
   if(kind==='push')shove(m,p,32,.16)
   if(kind==='ice'&&m.k!==3)m.frozen=Math.max(m.frozen,.45)
   hit(m,a.p*mult,a.c,kind==='ice'?.37:0,null,info()[0])
  }
 }
 function ray(from,to,mult,width=43,motif="",beat=0){
  const a=hero.school
  if(!a)return
  const end=loc(to);stopAtWall(from,end)
  effect('bolt',from.x,from.y-28,.26,{tx:end.x,ty:end.y-28,color:a.c,lift:28,targetLift:28,motif,beat})
  for(const m of units(from,dist(from,end)+width))if(along(m,from,end)<width)hit(m,a.p*mult,a.c,0,null,info()[0])
 }
 function fan(p,d,circle=false){
  for(let j=-2;j<=2;j++){
   const t=Math.atan2(d.y,d.x)+j*(circle?TAU/5:.34)
   ray(p,{x:p.x+Math.cos(t)*262,y:p.y+Math.sin(t)*262},circle?.96:.58,28,hero.school?.id,j)
  }
 }
 function chain(m,n,home,motif=""){
  const a=hero.school,banned=new Set([m])
  let p=loc(m)
  for(let i=0;i<n;i++){
   const next=units(p,216).find(o=>!banned.has(o))
   if(!next)break
   banned.add(next);const u=p,v=loc(next)
   later(.09*(i+1),()=>ray(u,v,.74,26,motif,i));p=v
  }
  if(home)later(.45,()=>ray(p,hero,1.12,43,motif,-1))
 }
 function zone(p,type,duration,delay=0){
  const a=hero.school
  a.marks.push({p:loc(p),type,until:elapsedFight+duration,at:elapsedFight+delay})
 }
 function attack(e,m){
  const a=hero.school
  if(!a||m.crystal)return
  if(a.id==='knight0'&&e.heavy)schoolShield(7,1.6)
  if(m.wet>0&&a.id==='mage1')chain(m,1,false,a.id)
  const now=elapsedFight,p=loc(m),h=loc(hero),d=direction(p.x-h.x,p.y-h.y),end={x:h.x+d.x*380,y:h.y+d.y*380}
  const third=++a.n%3===0,close=a.cast
  const spaced=dist(h,a.step||h)>76
  const newTarget=a.target!==m.uid
  const release=(key,time)=>{
   if(a[key]>now)return false
   a[key]=now+time;return true
  }
  if(spaced||!a.step)a.step=h
  a.target=m.uid
  a.cast=false
  const {has,shape}=a.kit
  if(!a.bell||now>=a.bell){
   a.bell=now+3
   if(has(0))zone(p,'fall',2.01,2)
   if(has(3)){chain(m,3,true);later(.46,()=>schoolShield(12,2))}
   if(shape.fire)zone(p,'fire',1.25)
   if(shape.arc)chain(m,1,false)
   if(shape.line)ray(h,end,1.5)
   if(shape.frost)pulse(p,96,1,'ice')
   if(shape.twins)later(.18,()=>ray(p,hero,1))
  }
  if(has(1)&&a.net&&dist(p,a.net)>48)ray(a.net,p,.59,25)
  a.net=p
  if(e.heavy&&has(4))for(let i=-1;i<=1;i++)ray(h,{x:end.x+i*d.y*95,y:end.y-i*d.x*95},.87,36)
  if(e.heavy&&has(6)&&a.past?.length&&now>=(a.rewind||0)){
   const pos=a.past[0]
   if(now-pos.t>=2.95&&!Dungeons.out(pos.x,pos.y)&&walkmap.canWalk(pos.x/METRE,pos.y/METRE,.45)){
    a.rewind=now+15;hero.x=pos.x;hero.y=pos.y;healPlayer(Math.max(0,pos.hp-hero.hp));sound('resonance')
   }
  }
  if(third&&hero.legend9&&now>=a.readyLegend){
   a.readyLegend=now+4
   const power=hero.legend9
   if(power==='sun')zone(p,'fall',.42,.41)
   if(power==='rime')pulse(h,130,.73,'ice')
   if(power==='leaf')healPlayer(7)
   if(power==='tide')ray(p,h,1.4)
   if(power==='moon')for(const s of skills)s.cd=Math.max(0,s.cd-.8)
  }
  switch(a.id){
   case 'knight0':if(e.heavy||a.counter){a.counter=false;pulse(h,130,.88,'push',a.id)};break
   case 'knight1':if((newTarget||close||e.heavy)&&release('disc',1.4))chain(m,2,true,a.id);break
   case 'knight2':if(close)zone(p,'fire',2.8);break
   case 'knight3':if(e.heavy||spaced||a.counter){a.counter=false;ray(h,end,1.36,43,a.id)};break
   case 'knight4':
    a.still=dist(h,a.last)<45?(a.still||0)+1:1;a.last=h
    if(a.still===3){a.still=0;schoolShield(10,3);a.wall=true}break
   case 'warrior0':if((spaced||e.heavy)&&release('spin',.8)){pulse(h,151,.6,'',a.id);later(.21,()=>pulse(hero,155,.65,'',a.id,1))}break
   case 'warrior1':if(e.heavy||close)for(let j=1;j<=3;j++)later(j*.1,()=>{const q={x:h.x+d.x*68*j,y:h.y+d.y*68*j};stopAtWall(h,q);pulse(q,72,.73,"",a.id,j)});break
   case 'warrior2':
    a.combo=now<a.ready?a.combo+1:1;a.ready=now+2.8
    if(a.combo>=5){a.combo=0;pulse(h,175,1.8,"",a.id);a.boost=now+1.5}break
   case 'warrior3':m.wound=(m.wound||0)+1;if(m.wound===3){m.wound=0;later(.08,()=>pulse(p,95,1.82,"",a.id))}break
   case 'warrior4':if(e.heavy||a.punch){a.punch=false;for(const t of [.12,.25])later(t,()=>ray(h,{x:h.x+d.x*205,y:h.y+d.y*205},.78,56,a.id,t===.12?0:1))}break
   case 'mage0':if((m.slow>0||close||e.heavy)&&release('chill',1.3))pulse(p,110,1.03,'ice',a.id);break
   case 'mage1':if(close||newTarget&&release('zap',.85)){chain(m,3,false,a.id);pulse(p,55,.61,'',a.id)}break
   case 'mage2':if((close||e.heavy||dist(h,p)>210)&&release('rain',1.5))zone(p,'fall',.55,.54);break
   case 'ranger0':if(dist(h,p)>180&&release('snipe',1.12)||e.heavy){stopAtWall(h,end);ray(h,end,.66,43,a.id);later(.43,()=>ray(end,hero,.74,43,a.id,-1))}break
   case 'ranger1':if(dist(h,p)<150&&release('spread',1))fan(h,d);break
   case 'ranger2':m.venom=now+2.1;lingering(m,a.p*.24,a.c,2,'毒箭');break
   case 'ranger4':if((spaced||close)&&release('loop',.85))chain(m,2,true,a.id);break
   case 'assassin0':if(a.back||e.heavy){a.back=false;later(.14,()=>ray({x:p.x+d.x*60,y:p.y+d.y*60},p,1.8,43,a.id))}break
   case 'assassin1':if((close||spaced||e.heavy)&&release('copy',1)){effect('ghost',h.x,h.y,.52,{d,id:anim.id,dir:anim.dir,index:anim.index});later(.29,()=>pulse(p,115,1.41,'',a.id))}break
   case 'assassin2':if((newTarget||close||e.heavy)&&release('star',1.25))fan(h,d,true);break
   case 'assassin3':if(a.anchor){ray(a.anchor,p,2,60,a.id);a.anchor=null}break
   case 'assassin4':m.toxic=(m.toxic||0)+1;if(m.toxic>=3){m.toxic=0;later(.13,()=>pulse(p,112,1.54,'',a.id))}break
  }
  if(third&&hero.school===a)Resonance.start(a,h,p,d,m.uid)
 }
 function roll(){
  if(window.Tide?.flight())TideRelay.dodge(hero.rollStart||hero)
  const a=hero.school
  if(!a)return
  a.punch=true
  if(a.kit.has(5))zone(hero.rollStart||hero,'fall',.62,.61)
  if(a.kit.shape.ice)pulse(hero,105,.56,'ice')
  if(a.id==='ranger1')fan(hero,vector(hero.dir))
  if(a.id==='ranger3')zone(hero.rollStart||hero,'trap',6,.23)
  if(a.id==='knight4'&&a.wall){pulse(hero,163,1.3,'push',a.id);a.wall=false}
  if(a.id==='assassin0')a.back=true
  if(a.id==='assassin3')a.anchor=loc(hero.rollStart||hero)
 }
 function cast(){
  const a=hero.school
  if(!a)return
  a.cast=true
  if((a.kit.epic||a.kit.shape.echo)&&!(a.spirit>elapsedFight)){zone(hero,'spirit',1.7,.25);a.spirit=elapsedFight+4}
  if(a.id==='mage3')zone(hero,'spirit',3.15,.25)
  if(a.id==='ranger3')zone(nearest()[0]||hero,'trap',4,.35)
  if(a.id==='mage4')zone(nearest()[0]||hero,'well',1.49)
 }
 function death(m){
  const a=hero.school
  if(!a||m.crystal)return
  if(a.kit.has(2)&&!(a.column>elapsedFight)){a.column=elapsedFight+1;zone(m,'pillar',.87,.85)}
  if((a.id==='ranger2'&&m.venom>elapsedFight)||m.toxic){const p=loc(m);later(.15,()=>pulse(p,110,1.1,'',a.id))}
 }
 function tick(){
  const a=hero.school
  if(!a)return
  const now=elapsedFight
  Resonance.tick(a)
  if(a.kit.has(6)&&now>=(a.nextFrame||0)){
   a.nextFrame=now+.1;a.past=(a.past||[]).filter(p=>now-p.t<3.15)
   a.past.push({...loc(hero),hp:hero.hp,t:now})
  }
  for(const z of a.marks){
   if(now<z.at)continue
   const p=z.p
   if(z.type==='pillar'){pulse(p,144,1.45,'ice');z.until=0}
   else if(z.type==='trap'){
    if(!units(p,76).length)continue
    pulse(p,98,1.75,'ice','ranger3');z.until=0
   }else if(z.type==='fall'){pulse(p,112,1.77,'','mage2');z.until=0}
   else if(z.type==='spirit'){
    const m=units(hero,340)[0];if(m)ray(hero,m,.99,43,'mage3')
    z.at=now+.8
   }else if(z.type==='well'){
    pulse(p,156,z.until-now<.4?1.05:.19,'pull','mage4',z.until-now<.4?1:0);z.at=now+.4
   }else{pulse(p,104,.45,'','knight2');z.at=now+.62}
  }
  a.marks=a.marks.filter(z=>z.until>now)
 }
 // School procs use the same world-space pass as the equipped spells.
 // Read the running timer rather than advancing it with the render clock.
 function draw(b){
  const a=hero.school
  if(!a)return
  SchoolArt.active(b,a)
  if(!a.marks?.length)return
  const {foot,floor,offset,screen,facet,stroke,quad,rim,glow,soft,noise,crescent}=b
  const tone=b.color(a.c),t=b.quiet?0:elapsedFight
  const alpha=b.danger?.51:.93
  for(const z of a.marks){
   b.rewind()
   if(z.type==='spirit'){
    const p=offset(foot(hero,2.36),.35,.62,Math.sin(t*4)*.149)
    const remaining=soft((z.until-elapsedFight)/.38)
    glow(p,.51,tone,alpha*.57*remaining)
    quad(p,.149,.17,0,tone,alpha*remaining,1,5)
    quad(p,.074,.099,0,0xfffcd4,alpha*remaining,.91,5)
    if(!b.quiet)stroke(9,u=>screen(p,t*4+u*3.7,.31),.027,tone,alpha*remaining)
    continue
   }
   const o=foot(z.p),r=({trap:76,well:156,fire:104,pillar:144,fall:112}[z.type]||105)/METRE
   if(z.type==='pillar')rim(o,r,tone,alpha,.064,32,.046)
   else if(z.type!=='trap')for(let i=0;i<3;i++)
    stroke(9,x=>floor(o,TAU*i/3+x*1.32,r,.058),.047,tone,alpha*.67)
   if(z.type==='well'){
    for(let i=0;i<3;i++)stroke(16,u=>{
     const p=floor(o,t*2+i*TAU/3+u*3.48,r*(1-.91*u),.12+.19*u)
     p.w=Math.sin(PI*u);return p
    },.165,tone,alpha,0xbeedff)
   }else if(z.type==='trap'){
    // Two curved jaws make the trigger area distinct from the wider
    // pulse on detonation. Keep the hairline trip cord between the tips.
    for(let i=0;i<2;i++){
     const a=PI*i-.71
     crescent(o,a,2.45,r*.84,.24,.096,.08,0x4d663a,tone,alpha)
     for(let j=0;j<4;j++){
      const x=a+.34+j*.52,q=floor(o,x,r*.76,.12)
      facet(q,floor(o,x,r*.58,.39),.081,tone,0xfff4ac,alpha)
     }
    }
    stroke(2,u=>offset(o,-.74,(u-.5)*r*1.48,.103),.023,0xffe5ab,alpha)
   }else if(z.type==='fire'){
    for(let i=0;i<(b.busy?5:9);i++){
     const x=i*2.4,d=r*(.34+.43*noise(i))
     stroke(7,u=>{
      const p=floor(o,x+u*.44,d,.12+u*(.65+.27*Math.sin(t*7+i)))
      p.w=(1-u)*(.77+.42*Math.sin(u*PI));return p
     },.19,0xf15217,alpha,0xffda54)
    }
   }else{
    const u=b.quiet?.91:1-soft((z.at-elapsedFight)/.55)
    if(z.type==='fall'){
     const p=offset(o,-.16,(1-u)*1.36,.35+2.76*(1-u))
     quad(o,(.63-.23*u),.22,0,0x37152d,alpha*(.44+.41*u),.94,5)
     facet(p,offset(p,-.16,.41,1.16),.19,0xff7135,0xffe891,alpha)
     for(let j=0;j<5;j++){
      const x=t*2+j*TAU/5
      facet(screen(p,x,.31),screen(p,x+.36,.11),.19,0x842834,0xffca58,alpha)
     }
    }else for(let i=0;i<3;i++){
     const q=floor(o,i*TAU/3,r*.21)
     facet(q,offset(q,i*TAU/3,.18,.22+u*(.61+.62*noise(i))),.165,0x3b91ef,0xe8ffff,alpha)
    }
   }
  }
 }
 function choice(){
  const [, ,fav,support]=info()
  const preferred=offers.findIndex(id=>id===fav&&Adventure8.host(id)&&!equippedCut(id))
  if(preferred>=0)return preferred
  if(offers.includes(support)&&!active(support)||offers.some(id=>Adventure8.pair(id)))return -1
  return offers.findIndex(id=>cuts[id]&&Adventure8.host(id)&&!equippedCut(id))
 }
 return {choice,at,list,info,fit,pick,begin,attack,roll,cast,tick,death,draw,pulse}
})()
