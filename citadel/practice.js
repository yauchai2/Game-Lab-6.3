'use strict'
// Two spring-mounted targets. They're props, never enemies: no HP, resource
// mutation, quest progress, collision, encounter seed or combat clock.
const Practice=(()=>{
 let cache,rows=[],scene,shot,hover=-1,changedAt=0,origin=null
 const flip=button(document.body,'',()=>swap(),'swapPractice')
 flip.hidden=true
 const ready=()=>atCamp()&&!modal&&!trial&&!lab&&!drag&&Techniques.enabled()&&(atHome()||!!bought)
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
  for(const turn of angles){
   const a=angle+turn
   const unit=d=>({x:p.x+d*Math.cos(a),z:p.z+d*Math.sin(a)})
   const one=unit(2.33),two=unit(3.86)
   two.x-=.89*Math.sin(a);two.z+=.89*Math.cos(a)
   if(![one,two].every(o=>walkmap.canWalk(o.x,o.z,.54)&&walkmap.direct(p.x,p.z,o.x,o.z,.12)))continue
   for(const [j,o] of [one,two].entries())seat(rows[j],o.x,o.z,-.32,.94)
   return
  }
  // A very narrow bank can have no safe pair of points.
  for(const r of rows)r.hidden=true
 }
 function models(data){
  if(!data?.range15||!data.range15[0]?.matrix)return
  const active=atCamp()&&Techniques.enabled()&&(atHome()||!!bought)
  const key=[atHome(),active,wave,job,journey.seed,journey.rest.x,journey.rest.z].join()
  if(cache!==key||data.range15!==rows||scene!==world3D.data){
   cache=key;scene=world3D.data;rows=data.range15;changedAt=elapsed;shot=null;hover=-1;flip.hidden=true
   for(const r of rows){r.hidden=!active;r.unwrapped=elapsed;r.kick=null}
   if(active&&!atHome())place()
   world3D.dirty=true
  }
 }
 function hide(){shot=null;hover=-1;flip.hidden=true;cache=null}
 function hit(p,preview=false){
  if(!visible())return -1
  const i=rows.findIndex(r=>{
   if(r.hidden)return false
   const q=world3D.project(r.x,r.z,.92)
   return Math.hypot(q.x-p.x,q.y-p.y)<Math.max(21,world3D.units*.76)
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
 function demo(j=0){
  if(!visible()||!rows[j]||rows[j].hidden)return false
  const p=anchor(),mark=toGame(rows[j])
  const d=direction(mark.x-p.x,mark.y-p.y,dist(p,mark))
  const plan=Techniques.resolve(),rank=flourishRank()
  const end=(a,v,r)=>({x:a.x+v.x*r,y:a.y+v.y*r})
  const i=inventory.find(o=>o.id===plan.gem&&!o.extra)
  const spell=i&&inventory.find(g=>supports(i,g))
  const arc=flourishShape(plan.id,rank,rank>=3)
  const n=rank>=3?arc.count:2
  const edge=plan.form==='edge'
  const linked=!edge&&spell&&rank
  const useSkill=linked||!rank&&j===1&&orderedSpells()[0]
  const skillItem=useSkill&&(spell||orderedSpells()[0])
  if(atHome())Town.halt()
  else goal=null
  const title=skillItem?nameOf(skillItem):!rank?discipline().name:plan.form==='base'?arc.key:plan.title
  const color=skillItem?'#55ecff':edge?'#ffbd38':'#b7ff92'
  shot={start:elapsed,plan,bag:inventory,pieces:[],title,color,hit:new Set(),swap:switchPlan()}
  origin=p
  const move=rank>=3&&!skillItem?'D01':'A04'
  playAimed(move,d)
  const frames=model.moves[move].events
  const cue=Object.keys(frames).find(k=>/hit/.test(frames[k]))
  shot.wind=cue?Number(cue)/20:.19
  const long=['buckler','wand','orb','codex','longbow','shortbow','crossbow','stars'].includes(plan.id)
  const len=Math.min(415,Math.max(218,d.range+126))
  const to=end(p,d,len)
  const swing=(a,r,t=0)=>path(a,a,t,r,'pulse')
  const spread=(a,rad,dist,count,delay=0)=>{for(let j=0;j<count;j++){
   const angle=rad===PI?j*TAU/count:(j-(count-1)*.5)*rad
   path(a,end(a,turned(d,angle),dist),delay)
  }}
  if(skillItem){
   const s=stats(skillItem)
   function show(t){
    if(s.r)swing(mark,s.r,t)
    else spread(p,.22,len,s.p||1,t)
    if(s.b)path(mark,toGame(rows[1-j]),t+dist(p,mark)/560)
   }
   show(0)
   if(s.echo)show(.4)
   if(s.p>1)shot.title+=' · '+s.p+' 枚'
  }else{
   const target=long?to:end(p,d,Math.min(arc.reach,188))
   path(p,target,0,long?27:65)
   if(rank){
    const offset=(delta)=>end(p,turned(d,PI/2),delta)
    const arrival=dist(p,mark)/560
    if(plan.form==='wing'||edge&&plan.id==='longbow'){
     spread(mark,arc.ring?PI:plan.form==='wing'?.52:1.04,Math.min(arc.reach,235),arc.ring?n:plan.form==='wing'?4:2,arrival)
    }else if(plan.form==='pair'){
     for(const k of [-1,1])path(p,end(p,turned(d,.37*k),len),k<0?0:.16)
    }else if(edge){
     const far=toGame(rows[1-j])
     switch(plan.id){
      case 'sword':path(p,to,.1,61);break
      case 'lance':for(const k of [-1,1])path(offset(k*89),end(offset(-k*89),d,arc.reach),0,31);break
      case 'buckler':path(mark,offset(61),arrival,44);path(offset(-79),offset(89),2*arrival,39);break
      case 'axe':swing(mark,93,.14);path(p,to,.14,73);break
      case 'maul':path(mark,far,arrival,60);swing(far,64,arrival+.16);break
      case 'fist':swing(mark,72,.16);break
      case 'wand':for(const k of [-1,1])path(end(mark,turned(d,PI/2),k*96),far,arrival,48)
       swing(far,76,arrival+.23);break
      case 'orb':path(mark,offset(90),arrival,40);break
      case 'codex':swing(mark,63,.2);path(mark,far,.35,57);break
      case 'shortbow':for(const k of [-1,1])path(offset(k*48),end(p,turned(d,.26*k),len),k<0?0:.12);break
      case 'crossbow':swing(along(far,p,to)<37?far:to,99,arrival+.18);break
      case 'daggers':path(far,p,.12,73);break
      case 'stars':path(mark,far,arrival);break
      case 'crescent':path(target,p,.31,46);swing(p,arc.reach*.63,.48);break
     }
    }else if(arc.kind==='cleave')swing(p,arc.reach,.1)
    else for(let k=0;k<arc.count;k++)path(p,end(p,turned(d,arc.angle(k)),Math.min(332,arc.reach)))
   }
  }
  shot.end=Math.max(...shot.pieces.map(o=>o.delay+o.span))+.42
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
  const a=rows[hover<0?0:hover],q=world3D.project(a.x,a.z,1.96)
  if(shot&&(dist(origin,p)>38||shot.bag!==inventory)){shot=null;flip.hidden=true}
  const age=shot?elapsed-shot.start-shot.wind:Infinity
  if(shot&&age>3.4){shot=null;flip.hidden=true}
  if(!shot){
   if(hover>=0||prefs.tips&&elapsed-changedAt<4.7&&dist(p,toGame(a))<216)
    label(ctx,(usingPad?'↑  ':touchMode()?'':'K  ')+'試招',q.x,q.y,18,'#fffdd4','#563219',4)
   return
  }
  if(age>=0&&age<=shot.end){
   const moving=prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
   for(const part of shot.pieces){
    const {a,b,delay,span,width,kind}=part
    const u=moving?bound((age-delay)/Math.max(.01,span),0,1):1
    if(!u||moving&&age>delay+span+.31)continue
    const v=projectPoint(a,.87),point={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u}
    const w=projectPoint(point,.87)
    ctx.save()
    ctx.lineCap='round'
    if(kind==='pulse'){
     const r=width/METRE*world3D.units*(moving?Math.min(1,(age-delay)*6):1)
     dot(ctx,w.x,w.y,r,r*.63,shot.color+'33')
     dot(ctx,w.x,w.y,r,r*.63,shot.color,3)
    }else{
     const tail=projectPoint(moving?{x:a.x+(b.x-a.x)*Math.max(0,u-.46),y:a.y+(b.y-a.y)*Math.max(0,u-.46)}:a,.87)
     ctx.globalAlpha=.76
     ctx.strokeStyle=shot.color;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.lineTo(w.x,w.y);ctx.stroke()
     ctx.lineWidth=2.2;ctx.strokeStyle='#fffbe4';ctx.stroke()
     if(moving)shine(ctx,w.x,w.y,10,shot.color)
    }
    ctx.restore()
    for(const r of rows)if(!shot.hit.has(r)&&along(toGame(r),a,point)<=width){
     r.kick=elapsed;shot.hit.add(r);sound('focus',toGame(r).x)
    }
   }
  }
  if(age>.06)label(ctx,shot.title,bound(q.x,100,1100),q.y-10,19,'#fffde9','#422706',4,238)
 }
 function key(e){
  if(e.repeat||!visible()||e.target?.matches('input,textarea,select'))return false
  if(e.code==='KeyK'){e.preventDefault();return demo(e.shiftKey?1:0)}
  if(e.code==='KeyR'&&shot?.swap){e.preventDefault();swap();return true}
  return false
 }
 return {models,hit,tap,demo,key,draw,hide,swap,get playing(){return !!shot&&visible()}}
})()
