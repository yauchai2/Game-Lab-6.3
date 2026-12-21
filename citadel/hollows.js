'use strict'
// A party sends its lantern through a narrow passage. The field is paused until it returns.
const Hollows=(()=>{
 function prepare(){
  if(trial||lab||wave<2||!Adventure8.state())return
  const kind=Road.activeRoad(3)?3:wave===3?1:Adventure8.state().rare?3:wave%2===0&&journey.chapter>0?wave%3:-1
  if(kind<0)return
  const start=toMetres(hero),path=walkmap.way.path(start.x,start.z)
  if(path.length<4)return
  const p=path[Math.floor(path.length*(leg.options15?.54:.32))]
  const x=p.x-start.x,z=p.z-start.z,l=Math.hypot(x,z)||1
  const q=walkmap.push(p.x+z*2.7/l,p.z-x*2.7/l)
  if(walkmap.way.length(q.x,q.z)<0)return
  if(leg.options15?.some(a=>Math.hypot(a.x-q.x,a.z-q.z)<3.2))return
  leg.hollow={...q,kind,born:elapsed}
 }
 function tick(p){
  const a=leg.hollow
  if(!a||leg.active||a.used||Math.hypot(a.x-p.x,a.z-p.z)>1.24)return
  a.used=true;sound('resonance')
  if(a.kind===3){if(!FieldTools.playing)Hollows.open();return}
  if(a.kind===1){
   if(Village.has(1))healPlayer(20);grantShield(18,19);say('旅人獲救 · 護盾 +18')
   run.rescued11=true
  }else if(a.kind===0){
   materials.M01+=2;say('廢礦 · 找到魔晶砂 ×2')
  }else{
   healPlayer(Village.has(4)?53:28);hero.fast=6;say('風泉 · 回復生命，短暫加速')
  }
  sparkle(hero.x,hero.y,'#7effd0',16)
 }
 function model(){
  const g=island?.beacon11
  if(!g?.matrix)return
  const a=leg?.hollow,hide=!a||leg.active||a.used||phase!=='fight'
  if(g.hidden!==hide){g.hidden=hide;world3D.dirty=true}
  if(hide||g.ref===a)return
  g.ref=a;g.x=a.x;g.z=a.z;g.y=terrain.height(g.x,g.z);g.unwrapped=a.born
  g.matrix.copy(Sculpt.transform(g.x,g.y,g.z,0,0,0)).scale(new THREE.Vector3(.8,1,.8))
  world3D.dirty=true
 }
 function draw(){
  const a=leg?.hollow
  if(!a||leg.active||a.used||phase!=='fight')return
  const p=world3D.project(a.x,a.z,1.85)
  if(!p)return
  ctx.save();ctx.globalAlpha=prefs.motion?Math.min(1,(elapsed-a.born)*3):1
  const y=p.y+(prefs.motion?Math.sin(elapsed*3)*4:0)
  shine(ctx,p.x,y,11,'#ffffb3')
  label(ctx,['廢棄礦井','受困旅人','精靈泉','藏寶洞穴'][a.kind],p.x,y-21,16,'#fff8c9','#41301c',4);ctx.restore()
 }
 function open(){
  if(document.querySelector('.cave11')||phase!=='fight')return
  clearActions()
  const d=node('dialog',document.body,null,'road9 inn8 cave11')
  const head=node('header',d);heading(head,'skills','礦坑深處')
  button(head,'離開',()=>d.close(),'soft')
  const note=node('p',d,'引導提燈點亮兩座石碑，再走近寶箱。')
  const canvas=node('canvas',d),T=THREE
  let gl
  try{gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}
  catch{d.remove();say('提燈未能點燃，已返回旅程');return}
  gl.setSize(864,672,false)
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-6.5,6.5,5.06,-5.06,.1,60)
  cam.position.set(0,17,11);cam.lookAt(0,0,0);cam.updateMatrixWorld()
  const rng=Adventure8.dice(995),wall=new Set(),mesh=(geo,col,x,y,z,lit=false)=>{
   const m=new T.Mesh(geo,new (lit?T.MeshBasicMaterial:T.MeshStandardMaterial)({color:col}))
   m.position.set(x,y,z);scene.add(m);return m
  }
  const box=(x,y,z,w,h,b,c)=>mesh(new T.BoxGeometry(w,h,b),c,x,y,z)
  const key=(x,z)=>x+','+z
  const flip=rng()<.5?-1:1
  canvas.dataset.flip=flip
  const lamps=[[-4*flip,-3],[4*flip,2]],goal=[4*flip,-3]
  for(let z=-4;z<=4;z++)for(let x=-5;x<=5;x++){
   const rock=Math.abs(x)===5||Math.abs(z)===4||x===-2*flip&&z!==-1&&z!==3||x===2*flip&&z!==1&&z!==-3
   if(rock){
    wall.add(key(x,z))
    const m=mesh(new T.DodecahedronGeometry(.75),rng()<.5?0x364465:0x495775,x,.16+rng()*.25,z)
    m.rotation.y=rng()*5
    if(rng()<.24)mesh(new T.OctahedronGeometry(.19),0x4ed7cb,x,.99,z,true).scale.y=1.8
   }else box(x,-.16,z,.99,.3,.99,rng()<.55?0x69738a:0x596883)
  }
  const seals=lamps.map(([x,z])=>{
   mesh(new T.CylinderGeometry(.34,.48,.29,8),0x9e829c,x,.15,z)
   return mesh(new T.OctahedronGeometry(.3),0xfd9e51,x,.68,z,true)
  })
  box(goal[0],.32,goal[1],.93,.62,.66,0xaf4723)
  for(const k of [-.3,.3])box(goal[0]+k,.33,goal[1],.11,.68,.7,0xffca45)
  const lid=box(goal[0],.67,goal[1],.97,.2,.73,0xf6a237)
  const light=new T.PointLight(0xffbb61,12,5),orb=mesh(new T.SphereGeometry(.26,18,12),0xfffbd6,0,.5,3,true)
  scene.add(light,new T.HemisphereLight(0xf6e9ff,0x2d3555,1.75))
  const sun=new T.DirectionalLight(0xbddaff,2);sun.position.set(4,8,2);scene.add(sun)
  const ray=new T.Raycaster(),point=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0),0)
  let x=0,z=3,queue=[],last=0,done=false,frame
  function go(tx,tz){
   const seen=new Set([key(x,z)]),work=[[x,z,[]]]
   while(work.length){
    const [i,j,path]=work.shift()
    if(i===tx&&j===tz){queue=path;return}
    for(const [u,v] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
     const k=key(u,v)
     if(!seen.has(k)&&!wall.has(k)){work.push([u,v,[...path,[u,v]]]);seen.add(k)}
    }
   }
  }
  canvas.onpointerdown=e=>{
   const r=canvas.getBoundingClientRect()
   ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),cam)
   ray.ray.intersectPlane(plane,point);go(Math.round(point.x),Math.round(point.z))
  }
  d.onkeydown=e=>{
   e.stopPropagation()
   const v={w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}[e.key.toLowerCase()]
   if(v){e.preventDefault();if(!wall.has(key(x+v[0],z+v[1])))queue=[[x+v[0],z+v[1]]]}
  }
  function caveFrame(now){
   if(!d.open)return
   if(!done&&queue.length&&now-last>104){
    last=now;[x,z]=queue.shift()
    lamps.forEach(([i,j],n)=>{
     if(i===x&&j===z&&!seals[n].userData.on){
      seals[n].userData.on=true;seals[n].material.color.setHex(0x63ffd3)
      sound('socket');note.textContent='已點亮 '+seals.filter(s=>s.userData.on).length+' / 2'
     }
    })
    if(x===goal[0]&&z===goal[1]){
     if(seals.every(s=>s.userData.on)){
      done=true;materials.M01+=Village.has(2)?4:3;materials.M02++;sound('vault11');lid.rotation.x=-1.1;lid.position.y+=.37
      note.textContent='已開箱 · 魔晶砂 ×'+(Village.has(2)?4:3)+'，材料 '+(db.M02?.name||'晶石')+' ×1'
      FieldNotes.mark('vault-open')
     }else note.textContent='寶箱仍有封印，先點亮兩座橙色石碑。'
    }
   }
   const a=prefs.motion?.35:1
   orb.position.x+=(x-orb.position.x)*a;orb.position.z+=(z-orb.position.z)*a
   orb.position.y=.6+(prefs.motion?.08*Math.sin(now*.005):0)
   light.position.copy(orb.position);light.position.y+=.47
   for(const s of seals)s.rotation.y=prefs.motion?now*.002:0
   gl.render(scene,cam);frame=requestAnimationFrame(caveFrame)
  }
  d.onclose=()=>{cancelAnimationFrame(frame);scene.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});gl.dispose();gl.forceContextLoss();d.remove();clearActions()}
  node('small',d,'輕觸地面或按方向鍵移動')
  d.showModal();caveFrame(performance.now())
 }
 return {open,prepare,draw,tick,model}
})()

const Village=(()=>{
 const works=[
  ['驛站路燈',40,'完成第一章','每次出發首區護盾 +12'],
  ['旅人飯桌',60,'救回旅人','每次救援回復 20 生命'],
  ['採礦工坊',80,'完成第二章','礦洞寶箱多一份魔晶砂'],
  ['港口貨棧',100,'完成第三章','每趟勝利額外 12 金幣'],
  ['藥草園',120,'完成第四章','風泉額外回復 25 生命'],
  ['遠征燈塔',160,'完成第五章','遠征勝利多一粒琥珀']
 ]
 const has=i=>!!(profile.village11&1<<i)
 function panel(page,refresh){
  if(profile.completed&16){
   const choices=node('details',page,null,'oath11')
   node('summary',choices,'十二區遠征 · '+oaths[profile.oath11||0])
   oaths.forEach((title,i)=>{
    const best=profile.best11?.[i]
    const b=button(choices,title+(best?' · 最快 '+best+' 秒':''),()=>{
     if(!atHome())return
     profile.oath11=i;saveGame();refresh();page.querySelector('.oath11').open=true
    },'soft')
    b.setAttribute('aria-pressed',String(i===(profile.oath11||0)))
   })
   node('small',choices,'只影響下趟十二區遠征。計時包含移動，整備和暫停不計。')
  }
  const box=node('details',page,null,'village11')
  node('summary',box,'風渡城建設　'+works.filter((_,i)=>has(i)).length+' / 6　·　金幣 '+(profile.wallet||0))
  works.forEach(([name,cost,need,perk],i)=>{
   const ready=i===1?profile.rescue11:profile.completed&1<<Math.max(0,i-1)
   const b=button(box,name+' · '+(has(i)?'已落成':ready?cost+' 金幣':need),()=>{
    if(!atHome()||!ready||has(i)||!(profile.wallet>=cost))return
    profile.wallet-=cost;gold=profile.wallet;profile.village11|=1<<i
    sound('built');saveGame();renderUI();refresh()
   },'soft')
   b.disabled=has(i)||!ready||!(profile.wallet>=cost)
   node('small',box,perk)
  })
 }
 const oaths=['標準','破甲 · 受傷 +18%，勝利多 2 琥珀','疾行 · 首領快攻，720 秒內勝利多 3 琥珀']
 return {panel,has,oaths}
})()
