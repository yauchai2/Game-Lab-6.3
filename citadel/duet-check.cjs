'use strict'
// Controller and combat fixtures use real collision, hit, save, menu and
// reward code. Deterministic hits here test mechanics, not win rates.
const {pathToFileURL}=require('node:url')
const path=require('node:path'),assert=require('node:assert/strict'),pw=require('playwright')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
   let seed=32890
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   window.pads=[]
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.pads})
  })
  const url=process.env.URL||pathToFileURL(path.join(__dirname,'index.html')).href
  const load=async()=>{
   await p.goto(url)
   if(await p.locator('#venture').count())await p.click('#venture')
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
   await p.evaluate(()=>{
    prefs.audio=false
    window.frames=n=>{for(let i=0;i<n&&!modal;i++)update(1/60);frameStep=.09;paintField()}
   })
  }
  await load()
  const ev=expr=>p.evaluate(expr),tap=k=>p.keyboard.press(k)
  await tap('Escape')
  await p.locator('[data-travel=O]').click()
  await p.locator('[data-role=ranger]').click()
  await p.locator('[data-pair=couch]').click()
  assert(await ev("frames(25);!!world3D.state.partner&&Duet.mode==='couch'"))
  await p.keyboard.down('ArrowRight')
  await p.keyboard.down('a')
  const spacing=await ev('window.first=Town.where;window.x=Duet.actor().x;frames(13);[Town.where.x-first.x,Duet.actor().x-window.x]')
  assert(spacing[0]<-.4&&spacing[1]>30,'independent keys')
  await p.keyboard.up('ArrowRight');await p.keyboard.up('a')
  assert(await ev('window.pad=(x)=>({connected:true,mapping:"standard",axes:[x,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))});pads=[pad(-1)];Pairing.pad(.016)'))
  assert(await ev('window.x=Duet.actor().x;frames(12);Duet.actor().x<window.x-20'))
  assert(await ev('pads=[pad(0),pad(1)];!Pairing.pad(.016)'))
  assert(await ev('window.x=Duet.actor().x;frames(17);Duet.actor().x>window.x+20'))
  await ev('pads=[];Pairing.pad(.016);frames(1)')
  await tap('Enter')
  await ev('frames(31); Object.assign(hero,toGame(destination()));frames(60);mobs=[];landings=[];spawn=1000;remaining=1')
  assert(await ev('phase==="fight"&&leg.active'))
  await p.keyboard.down('ArrowLeft');await p.keyboard.down('.')
  const rolled=await ev('window.from=loc(Duet.actor());frames(24);dist(window.from,Duet.actor())')
  await p.keyboard.up('ArrowLeft');await p.keyboard.up('.')
  assert(rolled>107,'short or blocked roll '+rolled)
  const results=await p.evaluate(()=>{
   const row={}
   for(const k of jobs){
    Duet.stop();Duet.start('couch',k);frames(2)
    const a=Duet.actor(),v=mob(3,a.x+52,a.y)
    v.max=v.hp=10000;v.stun=500;mobs=[v]
    const before=v.hp
    Duet.read(16);frames(45);Duet.read(0)
    const attack=before-v.hp
    hit(v,1,'#ccddff',0,null,'test',{from:loc(hero),main:true})
    const start=v.hp
    Duet.read(64);frames(65);Duet.read(0)
    row[k]=[attack>0,v.hp<start,a.ability>0,world3D.state.partner.role===k]
   }
   return [row,stageStats.duet]
  })
  for(const [role,t] of Object.entries(results[0]))assert(t.every(Boolean),role+' attack, skill, ability, rig '+t)
  assert(results[1]>0)
  // Every borrowing takes effect in combat and falls out after two more.
  const effects=await p.evaluate(()=>{
   const shade=Duet.actor(),v=mobs[0]
   Object.assign(shade,{x:hero.x+31,y:hero.y,cd:0,cast:null})
   const a=mob(3,shade.x+56,shade.y),b=mob(3,shade.x+103,shade.y)
   mobs=[a,b]
   Borrow.award('W01');Borrow.award('W09')
   const doubled=Borrow.summary()
   Borrow.trace(shade,{special:false},[a],20)
   const split=b.hp<b.max
   Borrow.award('G01')
   const before=a.hp
   Borrow.trace(shade,{special:true},[a],42)
   Borrow.tick(shade)
   const delayed=a.hp===before
   shade.echo18.at=elapsedFight;Borrow.tick(shade)
   const hit=delayed&&a.hp<before
   Borrow.award('A02');Borrow.roll(shade)
   const ward=shade.ward>0
   Borrow.award('C01');shade.hp=10;Borrow.care(shade)
   const health=shade.hp
   const active=Borrow.summary()
   const logged=stageStats.borrow18
   mobs=[v];delete run.borrow18
   return [doubled,split,hit,ward,health,active,logged]
  })
  assert.deepEqual(effects,['分叉 ×2',true,true,true,17,'護身 · 回春',[1,1,1,1]])
  const rescue=await ev(String.raw`
  (()=>{
   const p=Duet.actor(),m=mobs[0]
   function near(){Object.assign(p,{x:hero.x+56,y:hero.y,inv:0,ward:0,roll:0})}
   near();p.hp=1;Duet.hurt(m,40)
   const down1=p.hp===0
   frames(86)
   const up1=p.hp>0
   near();run.rescue=true;run.revived=true
   hero.hp=1;hero.shield=0;hero.inv=0;hero.guard=0
   attackPlayer(m,100)
   const down2=Duet.leadDown()
   frames(84)
   const up2=!Duet.leadDown()&&hero.hp>1
   near();hero.hp=1;hero.inv=0;hero.shield=0;attackPlayer(m,200)
   FieldTools.save()
   return [down1,up1,down2,up2,Duet.leadDown(),!!JSON.parse(localStorage.getItem(storageKey)).live]
  })()`)
  assert(rescue.every(Boolean),'rescue '+rescue)
  await load()
  assert(await ev("modal==='recover'&&!Duet.active()&&hero.hp>1&&!mobs.some(m=>m.pairScale>1)"))
  await p.click('#recoverGo')
  await ev("Duet.start('couch','mage');mobs=[];landings=[];finishWave();frames(45)")
  await tap('ArrowRight');await ev('frames(2)');await tap(',');await ev('frames(2)')
  assert(await ev('Duet.agreed===0&&!bought'))
  await tap('2');await ev('frames(35)');await tap('Enter');await ev('frames(64)')
  assert(await ev('!!bought&&run.borrow18.length===1&&run.borrow18[0]===Borrow.letters(offers[0])'))
  assert(await ev('(()=>{const snap=snapshot();snap.run.borrow18=[1,3,2];return !validate(snap)})()'))
  await ev('while(bought&&historyStack.length)undo();frames(30)')
  assert(await ev('!bought&&!run.borrow18'))
  await tap('1');await ev('frames(35)');await tap('Enter');await ev('frames(64)')
  assert(await ev('!!bought&&run.borrow18.length===1&&run.borrow18[0]===Borrow.letters(bought)'))
  await ev("if(atCamp())start(); if(phase==='shop') {showBag(false);start()}frames(65)")
  assert(await ev('phase==="fight"&&wave===2'))
  const down=await p.evaluate(()=>{
   const p=Duet.actor(),m=mob(3,hero.x+25,hero.y+15)
   run.rescue=run.revived=true
   p.inv=p.ward=hero.inv=hero.shield=0
   p.hp=hero.hp=1
   attackPlayer(m,100);Duet.hurt(m,100)
   return phase
  })
  assert.equal(down,'lose')
  assert.deepEqual(errors,[])
  console.log('PASS: split keyboard, single and dual controllers, roll, five rigs/attacks/skills, combo, two rescues, interrupted host, four borrowed effects, separate choices and undo, new zone, shared defeat')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
