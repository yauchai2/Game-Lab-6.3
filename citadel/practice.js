'use strict'
// Spring-mounted targets. They're props, never enemies: no HP, resource
// mutation, quest progress, collision, encounter seed or combat clock.
const Practice=(()=>{
 let cache,rows=[],scene,shot,hover=-1,changedAt=0,origin=null
 const flip=button(document.body,'',()=>swap(),'swapPractice')
 flip.hidden=true
 const choosing=()=>Pursuit.enabled()&&window.TrailUI?.active()&&!modal
 const ready=()=>(choosing()||atCamp())&&!modal&&!trial&&!lab&&!drag&&Techniques.enabled()&&(atHome()||!!bought||choosing())
 function anchor(){return atHome()?toGame(Town.where):loc(hero)}
 const visible=()=>ready()&&scene===world3D?.data&&rows.some(r=>!r.hidden)
 function seat(p,x,z,angle,scale){
  p.x=x;p.z=z;p.y=terrain.height(x,z);p.a=angle
  p.sx=p.sy=p.sz=scale;p.hidden=false;p.tilt=0;p.roll=0
  p.matrix.copy(Sculpt.transform(x,p.y,z,angle)).scale(new THREE.Vector3(scale,scale,scale))
 }
 function place(){
  const p=journey.rest,q=destination()
  const angle=Math.atan2(q.z-p.z,q.x-p.x)
  // Prefer side lanes so the label and straw never cover the hero's head.
  const angles=[1.18,-1.18,1.82,-1.82,2.4,-2.4,.7,-.7,PI]
  angles.sort((a,b)=>Math.abs(Math.cos(angle+b))-Math.abs(Math.cos(angle+a)))
  for(const r of rows)r.hidden=true
  // Choose a clear side once. Props stay put when a teammate walks around
  // them. On a narrow bank keep the original legal fallback.
  const mate=Duet.actor(),partner=mate&&toMetres(mate)
  const clearOfPartner=o=>{
   if(Math.abs(o.x-partner.x)<1.52&&Math.abs(o.z-partner.z)<2.72)return false
   return along(mate,toGame(p),toGame(o))>METRE*1.05
  }
  // A walkable spot can still be hidden behind the canopy or a roof.
  // Evaluate the fixed camera's foreground once per deal, before animating.
  const trees=island.dressing.filter(t=>Math.abs(t.x-p.x)<8+t.r&&t.z>p.z-8&&t.z<p.z+8+t.r*3)
  const open=o=>!trees.some(t=>Math.abs(o.x-t.x)<t.r+.43&&t.z-o.z>-.4*t.r&&t.z-o.z<2.62*t.r)
   &&!island.nearby(o.x,o.z+1.3).some(t=>t.r>.62&&!t.prop?.broken&&Math.abs(o.x-t.x)<t.r+.48&&t.z>o.z&&t.z-o.z<.5+2.8*t.r)
  const any=()=>true
  const passes=mate?[o=>clearOfPartner(o)&&open(o),clearOfPartner,open,any]:[open,any]
  const pattern=shot?.preview&&Vanguard.kind()
  if(pattern){
   const shape=Vanguard.group(pattern)
   // Preview the opening line on a bank above the reward pieces. A hit
   // against a target never advances the hero or consumes a skill.
   for(const fits of passes)for(const a of [-.78,-2.38,-.35,-2.81,-1.18,-1.79]){
    const v=Math.cos(a),w=Math.sin(a),distance=shape[0][0]
    const marks=shape.map(([dx,dy])=>{
     const l=3.35+(dx-distance)/79,b=dy/57
     return {x:p.x+l*v-b*w,z:p.z+l*w+b*v}
    })
    if(!marks.every(fits))continue
    if(!marks.every(o=>Math.abs(o.x-p.x)>1.45&&walkmap.canWalk(o.x,o.z,.42)&&walkmap.direct(p.x,p.z,o.x,o.z,.12)))continue
    for(const [j,o] of marks.entries())seat(rows[j],o.x,o.z,-.32,.75)
    return
   }
   return
  }
  // The road can curve immediately around a pond. Reserve space along
  // the actual first stretch of leaves and footprints, not the far gate.
  const thief=Pursuit.ticket()&&TrailSigns.locate(p)
  const lanes=[TrailUI.onward()?.point,thief].filter(Boolean)
  function clear(o){
   return lanes.every(t=>{
    const dx=t.x-p.x,dz=t.z-p.z,x=o.x-p.x,z=o.z-p.z
    const k=bound((x*dx+z*dz)/(dx*dx+dz*dz||1),0,1)
    return Math.hypot(x-k*dx,z-k*dz)>1.78
   })
  }
  // A narrow island may have only one usable pair.
  for(const fits of passes)for(const reserve of [true,false])for(const dry of [true,false])for(const turn of angles){
   const a=angle+turn
   const unit=d=>({x:p.x+d*Math.cos(a),z:p.z+d*Math.sin(a)})
   const one=unit(2.33),two=unit(3.86)
   two.x-=.89*Math.sin(a);two.z+=.89*Math.cos(a)
   if(!fits(one)||!fits(two))continue
   if(reserve&&(!clear(one)||!clear(two)))continue
   if(dry&&[one,two].some(o=>pondAt(toGame(o))>=0))continue
   if(thief&&[one,two].some(o=>Math.hypot(o.x-thief.x,o.z-thief.z)<1.9))continue
   if(![one,two].every(o=>walkmap.canWalk(o.x,o.z,.54)&&walkmap.direct(p.x,p.z,o.x,o.z,.12)))continue
   for(const [j,o] of [one,two].entries())seat(rows[j],o.x,o.z,-.32,.94)
   return
  }
  // A very narrow bank can have no safe pair of points.
  for(const r of rows)r.hidden=true
 }
 function models(data){
  if(!data?.range15||!data.range15[0]?.matrix)return
  const active=atCamp()&&Techniques.enabled()&&(atHome()||!!bought)||!!(shot?.preview&&choosing())
  const key=[atHome(),active,!!bought,wave,job,journey.seed,journey.rest.x,journey.rest.z].join()
  if(cache!==key||data.range15!==rows||scene!==world3D.data){
   cache=key;scene=world3D.data;rows=data.range15;changedAt=elapsed;if(!shot?.preview||!choosing())shot=null;hover=-1;flip.hidden=true
   for(const r of rows){r.hidden=!active;r.unwrapped=elapsed;r.kick=null}
   if(active&&!atHome())place()
   world3D.dirty=true
  }
 }
 function hide(){shot=null;hover=-1;flip.hidden=true;cache=null}
 function hit(p,preview=false){
  if(!visible())return -1
  // After walking around the bank a leaf may graze the extra padding
  // around a target. Only the bullseye wins a tap on a shared edge.
  const road=!atHome()&&bought&&Waywind.hit(p)
  const radius=road?Math.max(12,world3D.units*.44):Math.max(21,world3D.units*.76)
  const i=rows.findIndex(r=>{
   if(r.hidden)return false
   const q=world3D.project(r.x,r.z,.92)
   return Math.hypot(q.x-p.x,q.y-p.y)<radius
  })
  if(preview)hover=i
  return i
 }
 function switchPlan(){
  if(atHome()||!ready())return
  const plan=Techniques.resolve()
  const i=inventory.find(o=>o.id===plan.gem&&!o.extra&&(!plan.from||o.uid===plan.from))
  if(!i||plan.form==='moon')return
  const toBlade=plan.form!=='edge'
  const q=toBlade?Finds.socket(i)?.spot:FirstSteps.suggestion(i,true)?.spot
  if(!q)return
  const after=inventory.filter(o=>o!==i).concat({...i,...q})
  if(toBlade!==(Techniques.resolve(after).form==='edge'))return
  return {i,toBlade}
 }
 function swap(){
  const choice=switchPlan()
  if(!choice||!Finds.change(choice.i,choice.toBlade))return
  resetChoice();sound('socket');demo(0)
 }
 // These are moving diagrams, not simulated DPS. The same shapes, radius,
 // attack rank, off-hand rules and skill stats as the selected loadout are used.
 function path(a,b,delay=0,width=23,kind='arrow'){
  const span=dist(a,b)/560
  shot.pieces.push({a,b,delay,span,width,kind})
 }
 // Share the live floor marks and cast geometry. A rehearsal cannot call
 // magic(), queue a real effect, move anyone or advance the encounter RNG.
 const lingeringMark=kind=>['zone','guard','heal','ally'].includes(kind)
 function spellPaths(s,p,marks){
  const id=s.i.id,mark=marks[0],range=dist(p,mark),d=direction(mark.x-p.x,mark.y-p.y,range)
  const parts=[]
  const add=(a,b,delay,width=23,kind='arrow')=>parts.push({a,b,delay,width,kind,span:dist(a,b)/560})
  const spot=(q,time,kind='pulse',r=s.r)=>add(q,q,time,r,kind)
  const offset=(a,n)=>({x:p.x+a.x*n,y:p.y+a.y*n})
  function cast(t){
   if(id==='G07')return spot(p,t,'guard',66)
   if(id==='G08')return spot(p,t,'heal')
   if(s.n){
    const count=s.form==='T06'?1:s.n
    for(let j=0;j<count;j++)spot(offset(turned(d,(j-(count-1)*.5)*.96),79),t+.048*j,'ally',19)
    return
   }
   if(id==='G16'){
    for(let j=0;j<3;j++)spot(castSpot(p,d,69+83*j),t+.117*j)
    return
   }
   if(id==='G21'||id==='G27'){
    const to=blinkSpot(p,d,bound(range,8,188))
    spot(p,t);add(p,to,t,5,'dash');spot(to,t+.18)
    return
   }
   if(id==='G24'){
    for(let j=0;j<3;j++)spot(mark,t+.148*j+.29)
    return
   }
   if(id==='G06')return spot(mark,t+.55)
   if(s.form==='T04'){
    const q=castSpot(p,d,172)
    for(let j=0;j<4;j++)spot({x:p.x+(q.x-p.x)*j/3,y:p.y+(q.y-p.y)*j/3},t+.06*j,'zone',s.r*.6)
    return
   }
   if(s.r){
    const center=['G02','G14','G20','G23'].includes(id)?mark:p
    return spot(center,t,s.t?'zone':'pulse')
   }
   const returns=s.form==='T01'||id==='G18'&&!s.form
   const through=returns||id==='G15'||id==='G22'
   for(let j=0;j<s.p;j++){
    const v=turned(d,(j-(s.p-1)/2)*.22)
    const end=offset(v,through&&!returns?Math.min(435,range+153):range)
    stopAtWall(p,end,.13)
    add(p,end,t)
    if(returns)add(end,p,t+dist(p,end)/560)
   }
   let at=t+range/560
   for(let k=1;k<marks.length&&k<=s.b;k++){
    add(marks[k-1],marks[k],at)
    at+=dist(marks[k-1],marks[k])/560
   }
  }
  cast(0)
  if(s.echo)cast(.4)
  return parts
 }
 function endPreview(){
  if(shot?.preview){shot=null;cache=null;world3D.dirty=true}
 }
 function tryDrop(candidate){
  if(!choosing())return false
  shot={preview:true}
  models(island)
  if(!visible()){endPreview();return false}
  return demo(0,candidate)
 }
 function demo(j=0,candidate=null){
  if(choosing()&&!candidate)return false
  if(!visible()||!rows[j]||rows[j].hidden)return false
  const p=anchor(),mark=toGame(rows[j])
  const d=direction(mark.x-p.x,mark.y-p.y,dist(p,mark))
  const other=rows.find((r,k)=>k!==j&&!r.hidden)
  const bag=candidate?.bag||inventory
  const plan=candidate?.result||Techniques.resolve(),rank=candidate?Math.min(11,(run.flourish||0)+1):flourishRank()
  const end=(a,v,r)=>({x:a.x+v.x*r,y:a.y+v.y*r})
  const i=bag.find(o=>o.id===plan.gem&&!o.extra)
  const spell=i&&bag.find(g=>supports(i,g,bag))
  const arc=flourishShape(plan.id,rank,rank>=3)
  const edge=plan.form==='edge'||plan.form==='forged'
  const linked=!edge&&spell&&rank
  const useSkill=linked||!rank&&j===1&&orderedSpells()[0]
  const skillItem=candidate?skill(candidate.q)?candidate.q:support(candidate.q)?bag.find(g=>supports(candidate.q,g,bag)):null:
   useSkill&&(spell||orderedSpells()[0])
  if(atHome())Town.halt()
  else if(!candidate)goal=null
  const title=skillItem?nameOf(skillItem):!rank?discipline().name:plan.form==='base'?arc.key:plan.title
  const color=skillItem?magicColors[skillItem.id]:edge?'#ffbd38':'#b7ff92'
  shot={start:elapsed,plan,bag:inventory,preview:!!candidate,target:j,pieces:[],title,color,hit:new Set(),swap:!candidate&&switchPlan()}
  origin=p
  const move=rank>=3&&!skillItem?'D01':'A04'
  if(!candidate)playAimed(move,d)
  const frames=model.moves[move].events
  const cue=Object.keys(frames).find(k=>/hit/.test(frames[k]))
  shot.wind=cue?Number(cue)/20:.19
  const long=['buckler','wand','orb','codex','longbow','shortbow','crossbow','stars'].includes(plan.id)
  const aimedBolt=!skillItem&&edge&&plan.id==='crossbow'
  const len=aimedBolt?Techniques.boltRange(d.range):Math.min(415,Math.max(218,d.range+126))
  const to=end(p,d,len)
  const swing=(a,r,t=0)=>path(a,a,t,r,'pulse')
  const spread=(a,rad,dist,count,delay=0)=>{for(let j=0;j<count;j++){
   const angle=rad===PI?j*TAU/count:(j-(count-1)*.5)*rad
   path(a,end(a,turned(d,angle),dist),delay)
  }}
  if(skillItem){
   const s=stats(skillItem,bag)
   shot.spell=s
   const marks=[mark,...rows.filter((r,k)=>k!==j&&!r.hidden).map(r=>toGame(r))]
   shot.pieces=spellPaths(s,p,marks)
   if(s.p>1)shot.title+=' · '+s.p+' 枚'
  }else{
   const target=long?to:end(p,d,Math.min(arc.reach,188))
   path(p,target,0,long?27:65)
   if(rank){
    const offset=(delta)=>end(p,turned(d,PI/2),delta)
    const arrival=dist(p,mark)/560
    if(plan.form==='wing'||edge&&plan.id==='longbow'){
     Techniques.fan(d,{...arc,wing:plan.form==='wing'},(v,r)=>path(mark,end(mark,v,Math.min(r,235)),arrival))
    }else if(plan.form==='pair'){
     for(const k of [-1,1])path(p,end(p,turned(d,.37*k),len),k<0?0:.16)
    }else if(edge){
     const far=other?toGame(other):mark
     switch(plan.id){
      case 'sword':path(p,to,.1,61);break
      case 'lance':for(const k of [-1,1])path(offset(k*89),end(offset(-k*89),d,arc.reach),0,31);break
      case 'buckler':path(mark,offset(61),arrival,44);path(offset(-79),offset(89),2*arrival,39);break
      case 'axe':swing(mark,93,.14);path(p,to,.14,73);break
      case 'maul':path(mark,far,arrival,60);swing(far,64,arrival+.16);break
      case 'fist':path(mark,end(p,d,88),.1,41);swing(mark,arc.ring?120:72,.23);break
      case 'wand':for(const k of [-1,1])path(end(mark,turned(d,PI/2),k*96),far,arrival,48)
       swing(far,76,arrival+.23);break
      case 'orb':path(mark,offset(90),arrival,40);break
      case 'codex':swing(mark,63,.2);path(mark,far,.35,57);break
      case 'shortbow':for(const k of [-1,1])path(offset(k*48),end(p,turned(d,.26*k),len),k<0?0:.12);break
      case 'crossbow':{
       const stop=dist(p,far)>dist(p,mark)&&along(far,p,to)<=37?far:to
       swing(stop,arc.ring?132:99,dist(p,stop)/560)
       break
      }
      case 'daggers':path(far,p,.12,73);break
      case 'stars':path(mark,far,arrival);break
      case 'crescent':path(target,p,.31,46);swing(p,arc.reach*.63,.48);break
     }
    }else if(arc.kind==='cleave')swing(p,arc.reach,.1)
    else for(let k=0;k<arc.count;k++){
     const tip=end(p,turned(d,arc.angle(k)),Math.min(332,arc.reach))
     if(arc.kind==='mark')swing(tip,arc.r,.12)
     else{
      path(p,tip)
      if(arc.returns)path(tip,p,.32)
      if(arc.chain&&other&&k===0&&dist(mark,toGame(other))<205)path(mark,toGame(other),arrival)
     }
    }
   }
  }
  shot.end=Math.max(...shot.pieces.map(o=>o.delay+o.span+(lingeringMark(o.kind)?1.1:.42)))
  sound(long||useSkill?'release-'+plan.id:'slash',p.x)
  if(shot.swap){
   flip.textContent=(touchMode()||usingPad?'':'R · ')+(shot.swap.toBlade?'改貼武器':'改貼技能')
   flip.hidden=false
  }else flip.hidden=true
  return true
 }
 function tap(p){const j=hit(p);return j>=0&&demo(j)}
 function draw(){
  if(!visible()){flip.hidden=true;return}
  const p=anchor()
  if(shot&&(dist(origin,p)>38||shot.bag!==inventory)){shot=null;flip.hidden=true}
  const age=shot?elapsed-shot.start-shot.wind:Infinity
  if(shot&&age>(shot.preview?Math.max(1.7,shot.end+.25):3.4)){endPreview();shot=null;flip.hidden=true}
  const a=rows[shot?.target??(hover<0?0:hover)],q=world3D.project(a.x,a.z,1.96)
  // The companion can move again after pickup. Float the caption above a
  // passing head and the numbered badge without moving the target itself.
  const key=shot?.preview&&Vanguard.kind()
  const words=shot?(key?Vanguard.caption(key):shot.title||''):(usingPad?'↑  ':touchMode()?'':'K  ')+'試招'
  const half=Math.min(110,words.length*10)
  const slack=narrow?Math.max(0,338*innerWidth/innerHeight-half-10):590-half
  q.x=bound(q.x,600-slack,600+slack)
  const mate=Duet.actor()
  if(mate){
   const head=projectPoint(mate,2.56),base=projectPoint(mate)
   if(Math.abs(head.x-q.x)<half+world3D.units*.85&&q.y>head.y-27&&q.y<base.y+25)q.y=Math.max(30,head.y-30)
  }
  if(!shot){
   if(choosing())return
   const firstBell=prefs.minimal&&atHome()&&!profile.clears&&!pausedJourney
   if(hover>=0||prefs.tips&&!Pursuit.ticket()&&elapsed-changedAt<4.7&&dist(p,toGame(a))<(firstBell?93:216))
    label(ctx,words,q.x,q.y,18,'#fffdd4','#563219',4)
   return
  }
  if(age>=0&&age<=shot.end){
   const moving=prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
   for(const part of shot.pieces){
    const {a,b,delay,span,width,kind}=part
    const u=moving?bound((age-delay)/Math.max(.01,span),0,1):1
    const lasting=lingeringMark(kind)
    if(!u||moving&&age>delay+span+(lasting?1.1:.36))continue
    const v=projectPoint(a,.87),point={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u}
    const w=projectPoint(point,.87)
    ctx.save()
    ctx.lineCap='round'
    if(kind==='zone'){
     const radius=Math.max(24,width*(moving?Math.min(1,(age-delay)*5.5):1))
     atObject(point,o=>paintZone(shot.spell,o,shot.color,radius))
    }else if(kind==='guard'){
     atObject(point,o=>{
      dot(ctx,o.x,o.y-54,66,67,'#70eeff24');dot(ctx,o.x,o.y-54,66,67,'#ceffffdc',2)
      shine(ctx,o.x+46,o.y-102,14,'#25edff')
     })
    }else if(kind==='ally'){
     dot(ctx,w.x,w.y+8,16,6,'#46271147')
     drawSprite(ctx,images[shot.spell.i.id],w.x-18,w.y-24,36,36)
    }else if(kind==='pulse'||kind==='heal'){
     const c=projectPoint(point),r=width/METRE*world3D.units*(moving?Math.min(1,(age-delay)*6):1)
     dot(ctx,c.x,c.y,r,r*world3D.sn,shot.color+'33')
     dot(ctx,c.x,c.y,r,r*world3D.sn,shot.color,3)
     if(kind==='heal'){
      ctx.fillStyle='#edffd7'
      ctx.fillRect(w.x-3,w.y-12,6,24);ctx.fillRect(w.x-12,w.y-3,24,6)
     }
    }else{
     const tail=projectPoint(moving?{x:a.x+(b.x-a.x)*Math.max(0,u-.46),y:a.y+(b.y-a.y)*Math.max(0,u-.46)}:a,.87)
     ctx.globalAlpha=.76
     ctx.strokeStyle=shot.color;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.lineTo(w.x,w.y);ctx.stroke()
     ctx.lineWidth=2.2;ctx.strokeStyle='#fffbe4';ctx.stroke()
     if(moving)shine(ctx,w.x,w.y,10,shot.color)
    }
    ctx.restore()
    if(['guard','ally','heal','dash'].includes(kind))continue
    for(const r of rows)if(!r.hidden&&!shot.hit.has(r)&&along(toGame(r),a,point)<=width){
     r.kick=elapsed;shot.hit.add(r);sound('focus',toGame(r).x)
    }
   }
  }
  if(age>.06){
   label(ctx,words,q.x,q.y-10,18,'#fffde9','#422706',4,220)
  }
 }
 function key(e){
  if(choosing()||e.repeat||!visible()||e.target?.matches('input,textarea,select'))return false
  if(e.code==='KeyK'){e.preventDefault();return demo(e.shiftKey?1:0)}
  if(e.code==='KeyR'&&shot?.swap){e.preventDefault();swap();return true}
  return false
 }
 // When P2 stands on the opposite side, the second straw target can fall
 // outside a portrait crop. Keep the smallest possible framing correction,
 // and release it smoothly as P1 walks away from the clearing.
 function frame(state,span){
  if(!narrow||state.panel||!state.hero||!bought||atHome()||!visible())return
  const rest=journey.rest,fade=bound((4.7-Math.hypot(rest.x-state.x,rest.z-state.z))/2.6,0,1)
  if(!fade)return
  const mate=state.partner?.x??state.x
  let left=Math.min(state.x,mate)-1.3,right=Math.max(state.x,mate)+1.3
  for(const r of rows)if(!r.hidden){
   left=Math.min(left,r.x-.87);right=Math.max(right,r.x+.87)
  }
  const width=span*Math.min(.42,innerWidth/innerHeight*676/1200)
  const zoom=Math.max(state.zoom,(right-left)/width)
  const start=state.x+(state.offsetX||0)
  const center=bound(start,right-width*zoom/2,left+width*zoom/2)
  state.zoom+=(zoom-state.zoom)*fade
  state.offsetX=start-state.x+(center-start)*fade
 }
 return {models,hit,tap,demo,key,draw,frame,hide,swap,tryDrop,endPreview,spellPaths,get playing(){return !!shot&&visible()}}
})()

// Only while the heavy attack is held. A ray describes the current geometry,
// not a homing lock. This path must not call clipCast (it can break scenery).
const Sight=(()=>{
 function lane(p,d,length){
  const q={x:p.x+d.x*length,y:p.y+d.y*length}
  stopAtWall(p,q,.12)
  return q
 }
 // Find the first body a stationary volley would meet in order of travel,
 // including the wider contact radius of a boss.
 function contacts(p,q,r){
  const d=direction(q.x-p.x,q.y-p.y),length=dist(p,q),found=[]
  for(const m of mobs){
   if(m.hp<=0)continue
   const size=r+(m.k===3?20:0),x=m.x-p.x,y=m.y-p.y
   const side=x*d.y-y*d.x
   if(Math.abs(side)>size)continue
   const a=x*d.x+y*d.y,dx=Math.sqrt(Math.max(0,size*size-side*side))
   if(a+dx<0||a-dx>length||!clearShot(p,m,.09))continue
   found.push({m,near:Math.max(0,a-dx)})
  }
  return found.sort((a,b)=>a.near-b.near||dist(p,a.m)-dist(p,b.m)).map(x=>x.m)
 }
 function survey(d){
  const data=hero.steps15,rank=flourishRank()
  if(!data||!rank||!d||hero.moon||!Techniques.enabled())return
  const {id,form}=data.plan,p=loc(hero),edge=form==='edge'
  const arc=flourishShape(id,rank,true)
  const view={paths:[],marks:[]}
  const route=(a,b,echo=false)=>view.paths.push({a,b,echo})
  const mark=(m,r=0)=>view.marks.push({point:loc(m),r})
  if(id==='longbow'){
   const q=lane(p,d,bound(d.range||330,130,465)),split=form==='wing'||edge
   const first=split&&contacts(p,q,57)[0]
   route(p,first||q)
   if(first){
    mark(first)
    Techniques.fan(d,{...arc,wing:form==='wing'},(v,r)=>route(first,lane(first,v,Math.min(r,arc.ring?126:208)),true))
   }else if(!split){
    for(let j=0;j<arc.count;j++)route(p,lane(p,turned(d,arc.angle(j)),arc.ring?116:185),true)
   }
  }else if(id==='crossbow'){
   const q=lane(p,d,edge?Techniques.boltRange(d.range):615),[first,second]=contacts(p,q,37)
   if(first)route(p,first)
   if(edge&&first){route(first,second||q,true);mark(first)}
   if(!first)route(p,q)
   mark((edge?second:first)||q,edge?arc.ring?132:99:92)
  }else if(edge&&id==='lance'){
   route(p,castSpot(p,d,252))
   for(const sign of [-1,1])route(...Techniques.crossingLine({...arc,d},p,sign),true)
  }else if(edge&&id==='maul'){
   const {q,turn}=Techniques.fault({...arc,d,f:{from:p}})
   route(p,q)
   if(turn)mark(q,78)
  }else if(edge&&id==='axe'){
   for(const m of mobs)if(m.hp>0&&m.bleed15?.length&&dist(p,m)<=210&&clearShot(p,m))mark(m)
   if(!view.marks.length)return
   route(p,castSpot(p,d,arc.reach*1.45),true)
  }else if(edge&&id==='fist'&&data.mark?.end>=elapsedFight&&dist(p,data.mark.m)<=181&&clearShot(p,data.mark.m)){
   mark(data.mark.m,arc.ring?120:72);route(data.mark.m,castSpot(p,d,88),true)
  }else if(edge&&id==='sword'&&data.counter>=elapsedFight){
   route(p,lane(p,d,arc.reach*1.63))
  }else if(edge&&id==='daggers'&&data.trace?.end>=elapsedFight&&dist(p,data.trace)>=36){
   const q=castSpot(p,d,88),v=direction(q.x-data.trace.x,q.y-data.trace.y)
   route(p,q);route(data.trace,castSpot(data.trace,v,dist(data.trace,q)),true)
   mark(data.trace)
  }else return
  return view
 }
 function draw(){
  if(!hero.steps15||virtualAim||hero.ray||modal||bagOpen)return false
  if(anim.id!=='D02'&&anim.id!=='D03'){
   const seal=hero.steps15.mark
   if(!seal||seal.end<elapsedFight)return false
   const q=projectPoint(seal.m,.1),ready=dist(hero,seal.m)<=181&&clearShot(hero,seal.m)
   const t=bound((seal.end-elapsedFight)/2.1,0,1)
   ctx.save();ctx.translate(q.x,q.y);ctx.scale(1,world3D.sn)
   ctx.globalAlpha=ready?.93:.43
   ctx.beginPath();ctx.arc(0,0,24,-PI/2,t*TAU-PI/2)
   ctx.strokeStyle='#5a2919';ctx.lineWidth=6;ctx.stroke()
   ctx.strokeStyle='#ffeab3';ctx.lineWidth=3;ctx.stroke()
   dot(ctx,0,0,7,7,'#ffac38');dot(ctx,0,0,3,3,'#fff5c3')
   ctx.restore();return false
  }
  const view=survey(anim.aim)
  if(!view)return false
  const light='#ffe69a',echo='#a2fff7',k=world3D.units/METRE
  const danger=mobs.some(m=>m.charge&&!m.flow||m.wind)
  ctx.save()
  ctx.lineCap='round'
  ctx.globalAlpha=(danger?.57:.9)*(prefs.motion?.52+.48*bound(hero.charge*6,0,1):1)
  for(const r of view.paths){
   const p=projectPoint(r.a,.09),q=projectPoint(r.b,.09)
   const len=Math.hypot(q.x-p.x,q.y-p.y),gap=r.a===hero||dist(hero,r.a)<4?30:11
   if(len<gap+4)continue
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(q.y-p.y,q.x-p.x))
   ctx.setLineDash(r.echo?[3,8]:[8,6]);ctx.lineDashOffset=prefs.motion?-elapsed*18:0
   ctx.beginPath();ctx.moveTo(gap,0);ctx.lineTo(len-5,0)
   ctx.strokeStyle='#15393499';ctx.lineWidth=5;ctx.stroke()
   ctx.strokeStyle=r.echo?echo:light;ctx.lineWidth=2.3;ctx.stroke()
   ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(len-8,-4);ctx.lineTo(len,0);ctx.lineTo(len-8,4)
   ctx.stroke()
   ctx.restore()
  }
  for(const {point,r} of view.marks){
   const p=projectPoint(point,.11)
   ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,world3D.sn)
   ctx.beginPath()
   if(r){
    ctx.ellipse(0,0,r*k,r*k,0,0,TAU)
    ctx.fillStyle='#bcfff31a';ctx.fill()
   }else{
    ctx.moveTo(-14,0);ctx.lineTo(0,-14);ctx.lineTo(14,0);ctx.lineTo(0,14);ctx.closePath()
   }
   ctx.strokeStyle='#163124ba';ctx.lineWidth=6;ctx.stroke()
   ctx.strokeStyle=echo;ctx.lineWidth=2.7;ctx.stroke()
   ctx.restore()
  }
  ctx.restore();return true
 }
 return {survey,draw}
})()
