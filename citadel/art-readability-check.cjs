'use strict'
// Tests actual hit events and the uploaded canvas where the floor samples
// warnings. These are deterministic game checks, not human perception data.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 await require('./seal-fixture.cjs')(p)
 const sample=await p.evaluate(()=>{
  set18(2);cast18()
  prefs.motion=true;prefs.tips=false
  mobs=[];hazards=[];landings=[];fx=[]
  const origin=loc(hero),labels=['clear','graze','outside','behind','guard','roll']
  const report=Object.fromEntries(labels.map(k=>[k,0]))
  for(let j=0;j<12;j++)for(const kind of labels){
   Contact.reset();fx=[];hitPause=cameraKick=0
   const a=j*TAU/12,d={x:Math.cos(a),y:Math.sin(a)}
   const r=kind==='graze'?86.95:kind==='outside'?87.05:kind==='behind'?-45:48
   Object.assign(hero,origin,{inv:0,dir:facing(d.x,d.y),blockTime:elapsedFight})
   const m=mob(1,hero.x+d.x*r,hero.y+d.y*r)
   Object.assign(m,{k:0,hp:700,max:700,cool:0,flash:0})
   mobs=[m]
   if(kind==='guard'||kind==='roll'){
    playMove(kind==='guard'?'B02':'C08',hero.dir)
    if(kind==='roll')hero.inv=.23
    attackPlayer(m)
    const mark=fx.find(f=>f.type==='contact')
    ok18(kind==='guard'?mark?.defense==='perfect':!mark&&!hitPause,'guard or evade')
   }else{
    playMove('A04',hero.dir)
    swingHits({from:loc(hero),color:'#ffd378',action:'A04',type:'sword',main:true},d,80,1.13,21)
    const mark=fx.find(f=>f.type==='contact'),hit=['graze','clear'].includes(kind)
    ok18((m.hp<700)===hit&&!!mark===hit&&!!hitPause===hit,'reach '+kind+' '+j)
    if(hit)ok18(mark.push>0&&mark.push<=r&&m.response&&Math.abs(Math.cos(mark.bearing)*d.y*.68-Math.sin(mark.bearing)*d.x)<.001,'incorrect normal')
   }
   report[kind]++
  }
  return report
 })
 for(const n of Object.values(sample))assert.equal(n,12)
 await p.evaluate(()=>{
  const q=set18(2,0,true),p=Duet.actor(),m=mobs[0]
  prefs.motion=true
  playMove('A04','E');anim.index=4;anim.t=.22
  p.id='A02';p.t=.21;hitPause=cameraKick=0
  const before=elapsedFight
  Contact.mark(m,64,'#ffab42',{main:true,heavy:true,from:hero},null)
  const frame=Contact.pose(anim);anim.t+=.02
  ok18(Contact.pose(anim).t===frame.t&&Contact.pose(p,true)===p,'co-op pose leaks')
  hitPause=.051;update(1/60)
  ok18(elapsedFight>before&&hitPause===0,'partner stalled on strike')
  p.id='E02';p.t=.32
  Contact.mark(m,64,'#ffab42',{contact:true,duet:true,from:p},null)
  const second=Contact.pose(p,true)
  p.t+=.01
  ok18(second.t===Contact.pose(p,true).t&&second!==p,'second attacker')
  elapsed+=.05
  ok18(Contact.pose(anim)===anim&&Contact.pose(p,true)===p,'stuck pose')
  Duet.stop()
 })
 console.log('PASS 72 reach/evade/guard checks and both co-op pose owners',sample)
 for(let c=1;c<=4;c++){
  await p.evaluate(c=>{
   const q=set18(c,0,false),s=cast18(),o=loc(hero)
   ok18(s,'seal')
   show18()
   const w=world3D,u=w.uniform,eye={x:0,y:0,r:158,inner:77,life:1,t:.2}
   const other={x:87,y:0,r:22,life:2,t:.1}
   ok18(!GroundMarks.clearEye(eye,[eye,other]),'overlapping annulus')
   ok18(GroundMarks.clearEye(eye,[eye,{...other,x:99.25}]),'safe eye')
   const original=hazards.slice(),before=JSON.stringify(hazards.map(h=>[h.t,h.life,h.r,h.inner]))
   for(let i=0;i<12;i++){
    hero.x=o.x+Math.sin(i*TAU/12)*14;hero.y=o.y+Math.cos(i*TAU/12)*14
    hero.dir=facing(s.x-hero.x,s.y-hero.y)
    prefs.motion=i%2===0;prefs.tips=false;frameStep=.016
    paintField()
    const n=GroundMarks.order(hazards),earliest=Math.min(...hazards.map(h=>h.life-h.t))
    ok18(n.length===hazards.length&&n.every(({a,urgent})=>urgent===(a.life-a.t<.28||a.life-a.t-earliest<.066)),'priority')
    const canvas=u.uWarnings.value.image,tex=canvas.getContext('2d')
    const pos=w.project(s.x/METRE,s.y/METRE,.84)
    ok18(pos.x>40&&pos.x<1160&&pos.y>50&&pos.y<612&&clearShot(hero,s,.17),'offscreen return')
    const map=u.uInlay.value
    function edge(a){
     const x=a.start?a.start.x:a.x+a.r,y=a.start?a.start.y+a.r:a.y
     const k=canvas.width/map.z
     const pixel=tex.getImageData(Math.floor(canvas.width/2+(x/METRE-map.x)*k)-2,Math.floor(canvas.height/2+(y/METRE-map.y)*k)-2,5,5)
     return pixel.data.some((v,k)=>k%4===3&&v>115)
    }
    // At a capsule's start the vertical radius may be on its interior.
    ok18(n.filter(({a})=>!a.start).every(({a})=>edge(a)),'missing painted boundary')
    ok18(before===JSON.stringify(hazards.map(h=>[h.t,h.life,h.r,h.inner]))&&original.every((h,k)=>h===hazards[k]),'render mutated cast')
   }
   Object.assign(hero,o);playMove('C08','SE');Postroad.step(.01)
   ok18(!s.sent,'roll outside seal')
   playMove('A01','SE')
  },c)
  await capture('seal-'+c)
  await p.evaluate(()=>reply18())
 }
 console.log('PASS 48 silent orientations, coverage, priority, wrong-side roll, unrelated casts')
}).catch(e=>{console.error(e);process.exitCode=1})
