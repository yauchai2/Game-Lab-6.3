'use strict'
// Separate two workloads. Repeated transitions measure retained GPU resources
// at the same five viewpoints. A real-time drawing exercise holds an active
// counter window open with dense spell traffic. It is not a balance test.
const scene=require('./scene-fixture.cjs')
const assert=require('node:assert/strict')
const count=Number(process.env.CIRCUITS||30),seconds=Number(process.env.PRESSURE_SECONDS||30)
assert(Number.isInteger(count)&&count>=20&&count%5===0&&seconds>=1)
scene(async(p,capture)=>{
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
 if(process.env.MOBILE)await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>{
  let seed=33173
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  prefs.motion=true;prefs.audio=false
  window.cycles19=k=>{
   const check=(ok,label)=>{if(!ok)throw Error([label,k,modal,phase].join(' '))}
   const step=(n=0)=>{
    for(let i=0;i<n;i++)update(1/60)
    frameStep=.05;paintField()
    const gl=world3D.gl.getContext()
    check(!gl.isContextLost()&&gl.getError()===0,'WebGL')
   }
   const read=()=>{
    const g=world3D.gl.info
    return [g.memory.geometries,g.memory.textures,g.programs.length]
   }
   seed=16277+k
   if(Duet.mode)Duet.stop()
   pausedJourney=null;home=true;job=jobs[k%5]
   const c=k%5,n=k%3,duo=k%2===0
   profile=blankSky();profile.completed=31;prefs.crowns=31;profile.clears=36
   profile.routes={[c]:Dungeons.restore(c,{mode:0})}
   Voyage.set(job,n);prefs.selectedChapter=c
   reset(false,n);renderUI();step(60)
   const w=world3D,host=w.canvas.parentNode
   TownGuide.open()
   check(TownGuide.active,'cannot open map')
   const map=read()
   leave()
   check(!TownGuide.active&&host===w.canvas.parentNode,'canvas not restored')
   Outfit.open()
   check(modal==='outfit','kit')
   step()
   leave()
   check(!modal,'kit still open')
   if(duo)check(Duet.start('couch',job==='mage'?'knight':'mage'),'couch')
   beginChapter(c)
   hero.inv=200;Object.assign(hero,toGame(destination()))
   if(duo)Object.assign(Duet.actor(),{x:hero.x+80,y:hero.y+57,inv:200})
   w.snap=true;step(96)
   check(!!leg.active&&!!w.state.partner===duo,'no encounter')
   const field=read()
   if(duo)Duet.stop()
   home=true;pausedJourney=null;reset(false,n);renderUI();step(61)
   check(!TownGuide.active&&atHome()&&!modal&&saveOK&&document.querySelectorAll('#mountains').length===1,'return')
   return {k,job,n,c,duo,map,field,back:read()}
  }
 })
 const trips=[]
 for(let i=0;i<count;i++){
  const row=await p.evaluate(k=>cycles19(k),i%30)
  console.log(JSON.stringify(row));trips.push(row)
 }
 // After a full wardrobe, compare the high-water marks again over
 // complete five-region groups, not two arbitrary maps or frames.
 const peaks=part=>[0,1,2].map(j=>Math.max(...part.map(o=>o.back[j])))
 const warm=peaks(trips.slice(5,15)),final=peaks(trips.slice(-5))
 assert.ok(final.every((n,j)=>n<=warm[j]+[6,1,1][j]),JSON.stringify({warm,final}))
 await require('./seal-fixture.cjs')(p)
 await p.evaluate(()=>{
  set18(2,0,true);cast18();prefs.motion=true;prefs.tips=false;show18()
  elapsed+=1.15
  const r=leg.post18.seal18,h=mobs[0],g=world3D
  ok18(r,'no counter')
  Object.assign(hero,loc(r))
  Object.assign(Duet.actor(),{x:r.x-66,y:r.y+7})
  const crossed=JSON.stringify(r)
  // Exercise both arms of the envelope avoidance and the hidden silhouette.
  for(const side of [-1,1]){
   Object.assign(Duet.actor(),{x:r.x+side*52,y:r.y+10})
   Object.assign(h,{x:r.x,y:r.y+74})
   frameStep=.016;paintField()
   const {x,z,h:top,caption}=Postroad.paper(r)
   const u=g.project(x,z,top,0),a=g.project(r.x/METRE,r.y/METRE,.83)
   ok18(Math.abs(u.x-a.x)>g.units&&Math.abs(u.y-a.y)<g.units,'lost shoulder')
   ok18(Number.isFinite(caption.y)&&g.scene.getObjectByName('sight/lead')?.visible,'no lead')
   ok18(g.scene.getObjectByName('sight/partner')?.visible,'no partner')
   ok18(JSON.stringify(r)===crossed,'moved ground')
  }
  // Pass a teammate through the occupied shoulder and alternate sides.
  // Both the field and a repeated relay paint must agree, without moving
  // the roll zone, spending a charge, or covering either player's centre.
  let nearest=Infinity
  const b=Duet.actor()
  for(let j=0;j<11;j++)for(let k=0;k<20;k++)for(let a=0;a<13;a++){
   const t=k*Math.PI/10
   hero.x=r.x+Math.cos(t)*j*METRE/5;hero.y=r.y+Math.sin(t)*j*METRE/5
   b.x=r.x+Math.cos(a)*METRE*1.39;b.y=r.y+Math.sin(a)*METRE*1.6
   const d=Postroad.paper(r),other=Postroad.paper(r)
   ok18(d.x===other.x&&d.h===other.h&&d.z===other.z,'unstable shoulder')
   const u=g.project(d.x,d.z,d.h,0)
   for(const player of [b,hero]){
    const pos=g.project(player.x/METRE,player.y/METRE,1)
    nearest=Math.min(nearest,Math.hypot(pos.x-u.x,pos.y-u.y)/g.units)
   }
  }
  ok18(nearest>=.98&&JSON.stringify(r)===crossed,'covered traveller '+nearest)
  Object.assign(hero,loc(r))
  Object.assign(b,{x:r.x+1.32*METRE,y:r.y-.5*METRE})
  Object.assign(h,{x:r.x-236,y:r.y-14})
  world3D.snap=true;frameStep=.05;paintField()
 })
 await capture('coupled')
 const pressure=await p.evaluate(seconds=>new Promise((resolve,reject)=>{
  const gl=world3D.gl,ctx=gl.getContext(),start=performance.now(),times=[]
  let last=0,next=0,zaps=0,frames=0,peak=0
  const heights=()=>[gl.info.memory.geometries,gl.info.memory.textures,gl.info.programs.length]
  const before=heights()
  const paint=now=>{
   try{
    if(document.hidden||ctx.isContextLost())throw Error('hidden or lost')
    const t=(now-start)/1000,dt=last?Math.min(.066,(now-last)/1000):.016
    if(last)times.push(now-last)
    last=now;frameStep=dt;elapsed+=dt;elapsedFight+=dt
    SpellStage.tick(dt)
    for(const m of mobs)m.walk+=dt
    if(t>=next){
     next=t+.139
     for(let i=0;i<8;i++){
      const angle=t*.54+i*Math.PI*.25
      const a={x:hero.x+193*Math.cos(angle),y:hero.y+152*Math.sin(angle),k:1,walk:t}
      SpellStage.link(mobs[i%2],a,1,.74,true);zaps++
     }
    }
    paintField()
    ok18(genuineCast(),'counter dropped under stress')
    peak=Math.max(peak,gl.info.render.calls)
    frames++
    if(t<seconds)requestAnimationFrame(paint)
    else{
     ok18(!ctx.getError(),'GL error')
     times.sort((a,b)=>a-b)
     resolve({seconds:t,frames,zaps,peak,p95:times[Math.floor(times.length*.95)],before,after:heights()})
    }
   }catch(e){reject(e)}
  }
  function genuineCast(){return Postroad.present(leg.post18)&&hazards.length>=3&&world3D.uniform.uInlay.value.z>0}
  requestAnimationFrame(paint)
 }),seconds)
 console.log(JSON.stringify({warm,final,pressure}))
 assert.ok(pressure.zaps>seconds*15&&pressure.frames>seconds*10)
 assert.ok(pressure.after.every((n,j)=>n<=pressure.before[j]+[3,1,2][j]))
 assert.deepEqual(errors,[])
}).catch(e=>{console.error(e);process.exitCode=1})
