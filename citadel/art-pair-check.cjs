'use strict'
// Read the actual undistorted HUD. The host also paints this a second time
// for the other machine, so an extra draw must not age a crossing or an aid.
const assert=require('node:assert/strict'),scene=require('./scene-fixture.cjs')
scene(async(p,capture)=>{
 const widths=[[1440,810],[2560,1080],[320,568],[390,844],[768,1024],[844,390]]
 for(const [width,height] of widths){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>{
   onresize()
   prefs.motion=false;frameStep=.016
   if(Duet.active())Duet.stop()
   const f=window.advanceView=()=>{
    world3D.snap=true;frameStep=.016;paintField()
    const w=world3D,r=$('mountains').getBoundingClientRect(),u=w.slice
    const inset=r.width*(1-u)/2
    if(narrow&&u>=1||r.left+inset>1||r.right-inset<innerWidth-1)throw Error('gap in portrait world: '+[innerWidth,u,r.left,r.width])
   }
   advanceView()
  })
  await p.keyboard.press('b')
  const stats=await p.evaluate(()=>{
   if(modal!=='outfit')throw Error('expected a town kit')
   advanceView()
   return [world3D.gl.info.render.calls,world3D.slice]
  })
  assert.ok(width!==390||stats[0]<=280,JSON.stringify(stats))
  await p.keyboard.press('Escape')
  await p.evaluate(()=>{
   Duet.start('couch','mage')
   const b=Duet.actor(),u=toGame(Town.where)
   b.appeared=elapsed-5
   const c=document.createElement('canvas').getContext('2d')
   c.canvas.width=1200;c.canvas.height=676
   let calls=[]
   const actual=c.fillText
   c.fillText=function(...args){calls.push(args);actual.apply(this,args)}
   window.viewText19=(x,y)=>{
    b.x=u.x+x*METRE;b.y=u.y+y*METRE
    advanceView()
    calls=[];Duet.hud(c);const one=JSON.stringify(calls)
    calls=[];Duet.hud(c)
    if(JSON.stringify(calls)!==one)throw Error('second draw changed the labels')
    if(!world3D.state.partner)throw Error('missing second rig')
    return calls
   }
   for(let n=0;n<8;n++){
    const a=n*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a)
    if(viewText19(dx*5,dz*5).length)throw Error('label at rest '+n)
    const near=viewText19(dx*.55,dz*.55)
    if(near.length!==2||near[0][0]!=='1P'||near[1][0]!=='2P'||Math.abs(near[0][1]-near[1][1])<36)throw Error('overlap '+JSON.stringify(near))
   }
   if(!viewText19(0,0).length)throw Error('same position')
  })
  if(width===1440||width===390)await capture('crossing-'+width)
  await p.evaluate(()=>{
   elapsed+=2
   if(viewText19(0,0).length)throw Error('labels did not clear')
   Duet.actor().hp=0
   const text=viewText19(.35,-.3)
   if(!text.some(([s])=>s.includes('救援')))throw Error('hidden rescue')
   Duet.stop()
  })
 }
 console.log('PASS six camera and pack sizes, 48 crossings, duplicate relay draw, revive')
}).catch(e=>{console.error(e);process.exitCode=1})
