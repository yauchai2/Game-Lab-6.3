'use strict'
// Short optional routes inside the stone arch. Keep the campaign checkpoint,
// health, bought item, materials, undo history and cooldowns outside the trial.
const trails={
 west:{name:'風鈴小徑',time:11,color:'#8dffe0',lock:0,rule:'依序碰觸四座風鈴',steps:[
  ['step',244,282],['step',571,224],['step',870,406],['step',406,541]]},
 east:{name:'流光渡口',time:16,color:'#8feaff',lock:2,rule:'用閃避依序穿過四個藍環',steps:[
  ['roll',538,310],['roll',779,419],['roll',477,445],['roll',319,267]]},
 dusk:{name:'月影石陣',time:13,color:'#ffc3fc',lock:4,rule:'擊破五顆月晶，避開紅圈',steps:[
  ['hit',569,367],['hit',802,430],['hit',481,238],['hit',240,400],['hit',429,524]]},
 dawn:{name:'曙光天梯',time:18,color:'#ffe992',lock:6,rule:'依序敲鈴、閃過藍環、擊破月晶',steps:[
  ['step',202,493],['roll',410,337],['hit',643,292],['step',905,415],['roll',633,437],['hit',295,317]]}
}
let trial=null,trailMessage=null
function tryTrail(k){
 const route=trails[k]
 if(!route||!prep()||lab||trial||modal!=='stars'||Math.max(run.cleared,prefs.best)<route.lock)return
 trial={k,route:trailLayout(route),index:0,waiting:true,penalty:0,real:snapshot(),history:historyStack,open:bagOpen,
  start:{x:hero.x,y:hero.y,dir:hero.dir},next:1.1,previous:{x:365,y:431}}
 modal='';trailMessage=null
 start()
}
function setTrailTarget(){
 const t=trial,[kind,x,y]=t.route.steps[t.index]
 t.point={x,y,kind,born:elapsed};t.gem=null
 if(kind==='hit'){
  const m=mob(1,x,y)
  Object.assign(m,{crystal:true,k:1,elite:false,hp:1,max:1})
  t.gem=m;mobs.push(m)
 }
}
function setTrailStage(){
 spawn=remaining=0;mobs=[];bossWave=false
 waveSize=trial.route.steps.length
 hero.hp=hero.max;Object.assign(hero,trial.route.home);trial.previous={...trial.route.home};world3D.snap=true
 setTrailTarget()
}
function trailLeft(){return Math.max(0,trial.route.time-elapsedFight-trial.penalty)}
function trialCheck(dt){
 const t=trial
 if(!t)return
 if(t.finish!=null){
  if((t.finish-=dt)<=0)returnTrail(t.success)
  return
 }
 if(t.waiting){
  const v=axis()
  if(v.x||v.y||!walking.includes(anim.id)||holding('KeyJ')||holding('KeyL'))t.waiting=false
  else return
 }
 elapsedFight+=dt
 for(const prop of ['inv','dash','guard','flash','spin','leap','lunge','fast','chill','immune','undertow'])hero[prop]=Math.max(0,hero[prop]-dt)
 if(hero.guard<=0){hero.shield=0;hero.shieldFrom=null}
 if(!hero.glide)moveHero(dt)
 updateSkills(dt)
 if(t.k!=='west'&&elapsedFight>=t.next){
  const p={x:hero.x,y:hero.y}
  hazards.push({...p,tone:'#eb3518',rim:'#fff2a8',r:t.k==='dawn'?118:89,life:t.k==='dawn'?.91:1.22,t:0})
  t.next=elapsedFight+(t.k==='dawn'?1.46:2.16)
 }
 for(const o of hazards){
  o.t+=dt
  if(o.t<o.life)continue
  effect('burst',o.x,o.y,.42,{r:o.r,color:'#ff5718'})
  if(exposed(hero,o)&&hero.inv<=0){
   hero.inv=.5
   if(hero.shield>=10){
    hero.shield-=10;sound('guard');effect('text',hero.x,hero.y-96,.65,{str:'格擋'})
   }else{
    t.penalty+=1.5;screenPulse=.26;hero.flash=.15;sound('hurt')
    effect('text',hero.x,hero.y-96,.73,{str:'−1.5 秒'})
   }
  }
 }
 hazards=hazards.filter(o=>o.t<o.life)
 const point=t.point,rolling=anim.id==='C08'&&anim.index>=2&&anim.index<=6
 const touched=along(point,t.previous,hero)<(point.kind==='roll'?48:42)
 const passed=point.kind==='hit'?t.gem.hp<=0:point.kind==='roll'?touched&&rolling:touched
 t.previous={x:hero.x,y:hero.y}
 if(passed&&trailLeft()>0){
  effect('burst',point.x,point.y,.44,{r:64,color:t.route.color})
  sparkle(point.x,point.y-29,t.route.color,21)
  sound('gate'+t.index,point.x);t.index++
  mobs=[];coins=[]
  if(t.index<waveSize)setTrailTarget()
 }
 if(t.index===waveSize||trailLeft()<=0){
  t.success=t.index===waveSize;t.finish=.75
  clearActions();hazards=[];tasks=[];bolts=[];skills.forEach(s=>{s.zone=null;s.mine=null;s.zones=[]})
  playMove(t.success?'A08':'B05','SE')
  sound(t.success?'win':'wait')
 }
}
function returnTrail(success=false,cancel=false){
 if(!trial)return
 const {k,route,index,penalty,real,history,open,start}=trial,used=Math.min(route.time,elapsedFight+penalty)
 trial=null;resetField();applySnapshot(real)
 historyStack=history;bagOpen=open;modal='stars';chosenWing=k
 Object.assign(hero,start);playMove(open?'B06':'A01',start.dir)
 let unlocked=false,best=false
 if(success){
  if(!talent(k)){profile.lit.push(k);unlocked=true}
  profile.records??={}
  if(!profile.records[k]||profile.records[k]>used){profile.records[k]=round(used);best=true}
  // A gate earned through play never wastes an existing key.
  if(profile.keys+expanded()>4){profile.keys--;profile.stars+=2}
 }
 trailMessage=cancel?null:{k,success,text:success?(unlocked?'試煉通過，背包 +5 格':'試煉通過')+'　'+round(used)+' 秒'+(best?'　新紀錄':''):'時間到了，已完成 '+index+' / '+route.steps.length+'。可免費重試。'}
 saveGame();renderUI()
}
function routeMeter(cx){
 const t=trial,left=trailLeft(),p=t.point,pass=t.finish!=null
 const copy=pass?t.success?'通過試煉':'時間到了':t.waiting?'移動或攻擊開始計時':p.kind==='roll'?'閃避穿環':p.kind==='step'?'敲響風鈴':'擊破月晶'
 const y=narrow?142:48
 cx=narrow?320:cx
 rounded(meter,cx-129,y-33,258,77,28,'#102138c9')
 label(meter,t.route.name+'　'+left.toFixed(1)+' 秒',cx,y-10,20,left<3?'#ff8b61':'#fff6ab','#153247',2)
 label(meter,copy+'　'+t.index+' / '+waveSize,cx,y+17,18,'#eeffff','#142439',3)
}
function paintTrail(){
 const t=trial
 if(t.finish!=null)return
 const p=t.point,col=p.kind==='roll'?'#54eeff':p.kind==='hit'?'#fb8cf9':t.route.color,u=prefs.motion?elapsed:0
 ctx.save()
 let prev=p
 const spot=projectPoint(p)
 for(const [kind,x,y] of t.route.steps.slice(t.index+1)){
  const q=relativeScreen(p,{x,y},spot)
  ctx.globalAlpha=.35;ctx.setLineDash([3,14]);ctx.lineDashOffset=-u*37
  line(ctx,prev,q,'#fefec4',3);ctx.setLineDash([])
  dot(ctx,q.x,q.y,20,11,'#fffcc9',2);star(ctx,q.x,q.y,8,'#fffcc9',4)
  prev=q
 }
 ctx.globalAlpha=1
 ctx.translate(p.x,p.y)
 const age=prefs.motion?bound((elapsed-p.born)/.28,0,1):1
 const k=1-(1-age)**3+.13*Math.sin(Math.PI*age)
 ctx.scale(k,k)
 ctx.save();ctx.scale(1,world3D.sn);ctx.rotate(u*1.1)
 dot(ctx,0,0,51,51,'#1728447d')
 dot(ctx,0,0,50,50,col,5);dot(ctx,0,0,39,39,'#fff8ca',2)
 for(let j=0;j<6;j++){ctx.rotate(PI/3);star(ctx,50,0,7,col,4)}
 ctx.restore()
 const h=-52+Math.sin(u*3.4)*5
 ctx.save();ctx.translate(0,h)
 const light=ctx.createRadialGradient(0,0,3,0,0,80)
 light.addColorStop(0,col+'d1');light.addColorStop(1,col+'00');dot(ctx,0,0,80,80,light)
 if(p.kind==='hit'){
  ctx.drawImage(images.M02,-31,-33,62,66);shine(ctx,6,-20,11,'#ff73ff')
 }else if(p.kind==='roll'){
  dot(ctx,0,0,40,41,'#18226355');dot(ctx,0,0,40,41,col,6);dot(ctx,0,0,33,34,'#ffffff',2)
  ctx.drawImage(images.A05,-22,-24,44,48)
 }else{
  ctx.rotate(.154*Math.sin(u*4.32))
  const rim=metal(ctx,-23,0,23,0,'#cc6315','#ffe754','#ffad1e','#dd6c12')
  dot(ctx,0,-22,7,8,'#ffca44',4);dot(ctx,0,18,6,7,'#ffdc56')
  ctx.fillStyle=rim;ctx.fill(new Path2D('M-24 13Q-18 9 -17 -4C-16 -27 16 -27 17 -4Q18 9 24 13Z'))
  rounded(ctx,-25,10,50,6,3,'#ffe876');shine(ctx,-10,-9,10,'#fff789')
  for(const s of [-1,1]){
   ctx.beginPath();ctx.arc(0,-6,29,-.48+(s<0?PI:0),.42+(s<0?PI:0));ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke()
  }
 }
 ctx.restore()
 const name=p.kind==='hit'?'擊破':p.kind==='roll'?'閃避':'觸碰'
 rounded(ctx,-36,h-77,72,31,15,'#1d204acc')
 label(ctx,name,0,h-61,17,'#ffffea','#1a2345',2)
 ctx.restore()
}

