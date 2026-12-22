'use strict'
// Run from citadel. Optional BASELINE is an earlier offline game for parity.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const file=p=>require('node:url').pathToFileURL(path.resolve(p)).href
;(async()=>{
 const browser=await (process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  async function run(src,check){
   const page=await browser.newPage({viewport:{width:1200,height:676}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
   await page.addInitScript(()=>{
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
   })
   await page.goto(src)
   if(await page.locator('#venture').count())await page.click('#venture')
   await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
   await page.evaluate(()=>{
    prefs.audio=false;frameStep=.08;profile.completed=31;profile.clears=25;prefs.selectedChapter=0
    job='mage';Voyage.set(job,0);reset(false);start();Object.assign(hero,toGame(destination()));enterClearing()
    hero.x-=2.4*METRE;leg.scouted=true;world3D.snap=true;job='mage'
    for(let i=0;i<12;i++){elapsed+=.08;paintField()}
   })
   const result=await page.evaluate(check=>{
    const dt=1/60,aim={x:1,y:0,range:235},rows=[],calls=[]
    const gl=world3D.gl,render=gl.render,old=sound
    let drawing=false,draws=0,lighting=0,errors=0,frame=0
    gl.render=function(scene,cam){
     if(drawing)draws++
     return render.call(this,scene,cam)
    }
    sound=(type,x)=>{calls.push([type,frame]);old(type,x)}
    function scene(id,sites,extra={}){
     job=id==='G24'||id==='G08'?'ranger':id==='G07'?'warrior':id==='G27'?'assassin':'mage'
     Object.assign(hero,{hp:87,max:142,firstHeal:false,shield:0,shieldFrom:null,shieldMax:0,guard:0,paths:{},school:null,chargePips:0,glide:null,bloom:null,ray:null,river:false,flash:0,inv:0,dir:'E'})
     clearActions();Contact.reset()
     run.stance=0;fx=[];tasks=[];bolts=[];landings=[];hazards=[];mobs=[];clearing=combo=cameraKick=hitPause=0
     elapsedFight=4;playMove('A01','E');prefs.motion=true
     const i=make(id),s={...stats(i,[i]),zones:[],cd:0,casts:0,damage:0,healed:0,absorbed:0,...extra}
     skills=[s]
     mobs=sites.map(([x,y])=>Object.assign(mob(2,hero.x+x*METRE,hero.y+y*METRE),{hp:1200,max:1200,walk:0,flash:0}))
     frame=draws=lighting=0;calls.length=0
     return s
    }
    function step(){
     frame++;elapsed+=dt;elapsedFight+=dt;frameStep=dt
     if(check)SpellStage.tick(dt)
     for(const f of fx)f.t+=dt
     fx=fx.filter(f=>f.t<f.life)
     for(const m of mobs)m.flash-=dt
     advance(dt)
     if(hero.guard>0){
      hero.guard=Math.max(0,hero.guard-dt)
      if(!hero.guard){
       if(check)expireShield(hero)
       else{hero.shield=0;hero.shieldFrom=null}
      }
     }
     if(skills[0]?.i.id==='G07')hero.inv=Math.max(0,hero.inv-dt)
     updateSkills(dt)
    }
    function draw(){
     if(!check)return
     const w=world3D
     w.snap=true;paintField()
     lighting=Math.max(lighting,w.uniform.uSpellCount.value)
     const c=gl.autoClear
     drawing=true;SpellStage.render(w);drawing=false
     if(c!==gl.autoClear||gl.getContext().getError())errors++
    }
    const group=[[4.6,0],[6.6,-1.8],[8.5,1.45]]
    function castCase(key,id,sites,extra={},options={}){
     const s=scene(id,sites,extra)
     prefs.motion=!options.quiet
     const hits=[],events=[]
     let lastHp=mobs.map(m=>m.hp)
     action(0,options.aim||aim)
     const area=['G02','G05','G06','G07','G08','G11','G12','G24'].includes(id)
     const blink=id==='G27',samples=blink?[8,13,14,16,18,21,23,24,26,30,35,42,50,68]:area?[9,14,22,29,33,39,45,46,49,63,88,151,294,317,361]:[8,13,17,29,36]
     const origin=loc(hero),direction=options.aim||aim
     const end=blink&&blinkSpot(hero,direction,Math.min(188,direction.range))
     let jump
     for(let j=1;j<=(area?900:blink?300:360);j++){
      if(options.move&&j>40&&j<112)hero.x+=METRE/60
      step()
      if(options.detonate===j){
       if(!s.mine)throw Error('no mine '+key)
       detonate(s)
      }
      if(options.attack===j)attackPlayer(mobs[0],options.break?75:12)
      if([11,14,27,42,90,107,151,254,359].includes(j)){
       const position=m=>[+(m.x-origin.x).toFixed(3),+(m.y-origin.y).toFixed(3),m.slow,m.rate]
       events.push([j,hero.hp,hero.shield,s.healed,s.absorbed,...mobs.map(position)])
      }
      mobs.forEach((m,i)=>{
       if(m.hp!==lastHp[i])hits.push([frame,i,+(lastHp[i]-m.hp).toFixed(3)])
       lastHp[i]=m.hp
      })
      if(samples.includes(j)||options.detonate&&samples.includes(j-options.detonate))draw()
      if(blink){
       if(j===14){
        jump=[+(hero.x-origin.x).toFixed(3),+(hero.y-origin.y).toFixed(3),hero.inv,hero.chargePips,s.c,+s.cd.toFixed(4)]
        if(dist(hero,end)>.001||hero.inv!==.31||!traitReady()||s.c!==3.8)throw Error('blink '+key+' '+jump)
       }
       if(check&&samples.includes(j)){
        const {reflection,hero:actor}=world3D.players
        const reflected=!options.quiet&&dist(origin,end)>.3*METRE&&j>=14&&j<=48
        if(!!reflection?.visible!==reflected)throw Error('reflection '+key+' '+j)
        if(reflected&&(reflection.geometry!==actor.geometry||reflection.layers.test(world3D.sun.layers)))throw Error('reflection rig')
        if(j>=50&&(!actor.visible||actor.material.uniforms.uMirror.value.x!==0))throw Error('lingering veil')
        if(fx.some(f=>['spin','fold','burst'].includes(f.type)))throw Error('legacy G27 effect')
       }
       if(j===30&&options.walk)hero.y+=METRE
       if(j===70&&Math.abs(hero.y-end.y-(options.walk?METRE:0))>.001)throw Error('echo moved player')
      }
      if(check&&options.move&&j===86){
       const z=s.zones[0]
       if(z.center!==hero||z.center.x<=origin.x)throw Error('moving aura')
       if(mobs.some(m=>m.frozen>0))throw Error('aura froze an enemy on dry land')
      }
     }
     const before=draws
     draw()
     if(check&&(draws!==before||world3D.uniform.uSpellCount.value!==0))throw Error('stale FX '+key)
     if(check&&(!before||(!options.quiet&&!lighting)||options.quiet&&lighting))throw Error('render '+key+' '+before+' '+lighting)
     rows.push({key,hits,events,jump,casts:s.casts,damage:+s.damage.toFixed(3),remaining:bolts.length+tasks.length+s.zones.length,cd:s.cd})
     Object.assign(hero,origin)
     return calls.slice()
    }
    const fire=castCase('direct','G01',[[5,0],[6.4,0]])
    const arc=castCase('chain','G04',group)
    const miss=castCase('miss','G04',[[2,2.4]])
    castCase('empty','G01',[])
    castCase('one','G04',[[4.6,0]])
    castCase('range','G04',[[2,0],[8,0]])
    castCase('echo','G01',[[5,0]],{echo:true})
    castCase('return','G01',[[2.6,0]],{form:'T01'})
    castCase('spread','G01',group,{p:3})
    castCase('arc spread','G04',group,{p:3})
    for(const id of ['G01','G04']){
     castCase(id+' orbit',id,[[1.92,0],[-1.96,0]],{form:'T02',p:3})
     castCase(id+' reduced',id,group,{}, {quiet:true})
    }
    let wall
    for(let i=0;i<48;i++){
     const a=i*Math.PI/24,x=Math.cos(a),y=Math.sin(a)
     const b={x:hero.x+x*408,y:hero.y+y*408}
     if(stopAtWall(hero,b,.12)&&dist(hero,b)>97&&dist(hero,b)<320){wall={x,y,range:408};break}
    }
    if(!wall)throw Error('no solid cover found')
    const behind=[[wall.x*8.6,wall.y*8.6]]
    const wallSound=castCase('wall','G01',behind,{}, {aim:wall})
    castCase('wall arc','G04',behind,{}, {aim:wall})
    const areas={G06:[[4.63,-.96],[5.71,1.17],[5,2.5]],G12:[[-2.23,1.1],[2.2,-1.32],[2.17,1.46],[3.7,1.5]],G24:[[3.8,-.68],[6.17,-1.26],[5.16,1.43],[7.76,0]]}
    const audio={}
    for(const [id,sites] of Object.entries(areas)){
     audio[id]=castCase(id,id,sites)
     castCase(id+' reduced',id,sites,{},{quiet:true})
     castCase(id+' echo',id,sites,{echo:true})
     castCase(id+' empty',id,[])
     castCase(id+' remote',id,sites,{form:'T03'},{detonate:54})
    }
    castCase('footwork','G12',areas.G12,{},{move:true})
    castCase('trail','G12',areas.G12,{form:'T04'})
    const pair=[[1.25,1.71],[5.78,-.93],[2,1.64]]
    audio.G27=castCase('G27','G27',pair)
    castCase('G27 reduced','G27',pair,{},{quiet:true})
    castCase('G27 echo','G27',pair,{echo:true},{walk:true})
    castCase('G27 empty','G27',[])
    castCase('G27 overlap','G27',[[2,0]])
    castCase('G27 short','G27',[[1.5,0]],{},{aim:{x:1,y:0,range:8}})
    const zones={G02:[[4.3,-.87],[5.6,1],[7.45,0]],G05:[[-1.1,.74],[1.29,-.6],[2.64,.55]],G11:[[-1.9,.7],[1.73,-1.18],[1.81,1.52],[3.11,0]]}
    for(const [id,sites] of Object.entries(zones)){
     audio[id]=castCase(id,id,sites)
     castCase(id+' reduced',id,sites,{},{quiet:true})
     castCase(id+' empty',id,[])
     castCase(id+' echo',id,sites,{echo:true})
     castCase(id+' traps',id,zones.G02,{form:'T03'},{detonate:52})
     castCase(id+' trail',id,sites,{form:'T04'})
     castCase(id+' trail echo',id,sites,{form:'T04',echo:true})
    }
    castCase('G05 footwork','G05',zones.G05,{},{move:true})
    const shard=[[5,0],[6.3,0]]
    audio.G03=castCase('G03','G03',shard)
    castCase('G03 reduced','G03',shard,{},{quiet:true})
    castCase('G03 return','G03',[[2.76,0]],{form:'T01'})
    castCase('G03 orbit','G03',[[1.94,0],[-1.97,0]],{form:'T02',p:3})
    castCase('G03 spread','G03',group,{p:3})
    castCase('G03 echo','G03',shard,{echo:true})
    castCase('G03 empty','G03',[])
    audio.wall=castCase('G03 cover','G03',behind,{},{aim:wall})
    for(const id of ['G07','G08']){
     const sites=[[2,0]],opts=id==='G07'?{attack:89}:{}
     audio[id]=castCase(id,id,sites,{},opts)
     castCase(id+' reduced',id,sites,{},{...opts,quiet:true})
     castCase(id+' echo',id,sites,{echo:true},opts)
     castCase(id+' stored',id,sites,{form:'T05'},{...opts,detonate:47})
    }
    audio.break=castCase('early break','G07',[[2,0]],{},{attack:103,break:true})
    const start=loc(hero)
    // Start just short of the first obstacle, using the real body sweep.
    const cover=blinkSpot(start,wall,408)
    hero.x=cover.x-wall.x*56;hero.y=cover.y-wall.y*56
    if(dist(hero,blinkSpot(hero,wall,188))>179)throw Error('test needs a nearer wall')
    castCase('G27 cover','G27',[],{},{aim:wall})
    Object.assign(hero,start)
    if(check){
     // A full party cannot spend the cast. A sprout exactly on the
     // boundary is eligible, a second one just outside is left untouched.
     const spring=scene('G08',[])
     hero.hp=hero.max;action(0,aim)
     for(let i=0;i<18;i++)step()
     if(spring.casts||spring.cd||calls.some(e=>e[0]==='springHarp'))throw Error('unneeded healing')
     const bud=make('G09'),sprouts={...stats(bud,[bud]),zones:[],cd:0,damage:0,healed:0}
     skills.push(sprouts);magic(sprouts)
     const [one,two]=allies()
     Object.assign(one,{hp:8,x:hero.x+spring.r,y:hero.y})
     Object.assign(two,{hp:8,x:hero.x+spring.r+.1,y:hero.y})
     if(!canHeal(spring))throw Error('boundary ally')
     magic(spring);draw()
     if(one.hp!==24||two.hp!==8||spring.healed||canHeal(spring))throw Error('heal radius/cap')
     // Paired overflow grants at most 20 and does not overflow the ward.
     const ward=scene('G07',[[2,0]])
     spring.i.mate=ward.i.uid;spring.pair=skillPairs.find(p=>p.a==='G07'&&p.b==='G08').key
     skills.push(spring);hero.wards15=[];magic(ward)
     hero.hp=hero.max;useWard(hero.shield-21)
     if(!canHeal(spring))throw Error('ward overflow eligibility')
     magic(spring);draw()
     if(hero.shield!==41||spring.healed!==0||hero.wards15.at(-1)?.source!==spring||hero.wards15.at(-1).from!==21)throw Error('overflow limit')
     magic(spring);draw()
     if(hero.shield!==55||spring.healed!==0||canHeal(spring))throw Error('ward cap')
     useWard(55)
     if(spring.absorbed!==34||ward.absorbed!==55)throw Error('ward attribution')
     grantShield(18,3)
     if(SpellStage.elements.guarded())throw Error('unrelated shield claimed by G07')
     // Save an in-flight shot through the real checkpoint graph.
     scene('G01',[[5,0]]);action(0,aim)
     for(let j=0;j<15;j++)step()
     if(bolts.length!==1||['wake','muzzle','connected','size'].some(k=>k in bolts[0]))throw Error('projectile state')
     FieldTools.save()
     const save=JSON.parse(localStorage.getItem(storageKey))
     if(!save.live)throw Error('missing live graph')
     const prev=bolts[0]
     loadGame();FieldTools.restore()
     if(modal!=='recover'||bolts.length!==1||prev===bolts[0]||!(bolts[0].passed instanceof Set))throw Error('checkpoint')
     $('recoverGo').click();draw()
     for(let j=0;j<27;j++)step()
     draw()
     if(mobs[0].hp!==1160)throw Error('restored hit')
     // Preserve the hero reference and remaining ticks of a moving zone.
     scene('G12',[[1,0]]);action(0,aim)
     for(let j=0;j<86;j++)step()
     draw()
     const saved=skills[0].zones[0],life=saved.life
     if(saved.center!==hero||mobs[0].hp!==1160)throw Error('pre-save aura')
     FieldTools.save();loadGame();FieldTools.restore()
     const aura=skills[0].zones[0]
     if(modal!=='recover'||aura===saved||aura.center!==hero||aura.life!==life)throw Error('restored aura')
     $('recoverGo').click()
     const lastDraws=draws
     draw()
     if(draws!==lastDraws+1)throw Error('missing restored disc')
     for(let j=0;j<245;j++)step()
     if(mobs[0].hp!==1100||skills[0].zones.length)throw Error('restored pulses')
     for(const id of ['G03','G02','G05','G07']){
      scene(id,[[id==='G05'?1:5,0]])
      action(0,aim)
      for(let j=0;j<(id==='G03'?14:36);j++)step()
      draw()
      const prev=skills[0],shield=hero.shield
      FieldTools.save();loadGame();FieldTools.restore()
      if(modal!=='recover'||skills[0]===prev)throw Error('checkpoint '+id)
      $('recoverGo').click()
      if(id==='G03'&&bolts.length!==1)throw Error('restored shard')
      if(id==='G07'&&(hero.shield!==shield||hero.shieldFrom!==skills[0]))throw Error('restored ward')
      if(id==='G05'&&skills[0].zones[0].center!==hero)throw Error('restored wind')
      const drawCount=draws
      draw()
      if(draws!==drawCount+1)throw Error('no restored surface '+id)
      for(let j=0;j<300;j++)step()
      draw()
      if(skills[0].damage!==({G03:32,G02:72,G05:72,G07:0})[id]||bolts.length||skills[0].zones.length||hero.shield)throw Error('post-restore '+id)
     }
     // Render across the state transition without ticking any stale particles.
     Contact.reset();SpellStage.prepare(world3D)
     if(world3D.uniform.uSpellCount.value)throw Error('stale light')
    }
    sound=old;gl.render=render
    return {rows,fire,arc,miss,wallSound,errors,audio}
   },check)
   await page.close()
   assert.deepEqual(errors,[])
   return result
  }
  const r=await run(process.env.URL||file(path.join(__dirname,'index.html')),true)
  console.log(r.rows.map(x=>[x.key,x.damage]))
  console.log(r.audio)
  assert.equal(r.errors,0)
  assert(r.rows.every(v=>v.casts===1&&!v.cd&&!v.remaining))
  assert.equal(r.rows[0].damage,40)
  assert.deepEqual(r.rows[1].hits,[[10,0,35],[10,1,35],[10,2,35]])
  for(const i of [2,3,14,15])assert.equal(r.rows[i].damage,0)
  assert.equal(r.rows[4].damage,35);assert.equal(r.rows[5].damage,35)
  assert.equal(r.rows[6].damage,56)
  assert.equal(r.rows[7].damage,74)
  assert.deepEqual(r.fire.filter(e=>e[0].startsWith('fire')).map(e=>e[0]),['fireDraw','fireCast','fireHit'])
  assert.deepEqual(r.arc.filter(e=>e[0].startsWith('zap')).map(e=>e[0]),['zap0','zap1','zap2'])
  assert(!r.miss.some(e=>e[0].startsWith('zap')))
  assert(r.wallSound.some(e=>e[0]==='fireWall')&&!r.wallSound.some(e=>e[0]==='fireHit'))
  const hitsFor=id=>r.rows.find(x=>x.key===id).hits
  for(const [id,ticks,targets,value] of [['G06',1,2,110],['G12',5,3,20],['G24',3,3,32]]){
   const hits=hitsFor(id)
   assert.equal(hits.length,ticks*targets,id)
   assert.equal(new Set(hits.map(x=>x[0])).size,ticks)
   assert(hits.every(x=>x[2]===value&&x[1]<targets))
   assert.deepEqual(hitsFor(id+' reduced'),hits)
   assert.deepEqual(hitsFor(id+' empty'),[])
  }
  assert.deepEqual(hitsFor('G27'),[[14,0,47],[24,1,47]])
  assert.deepEqual(hitsFor('G27 reduced'),hitsFor('G27'))
  assert.deepEqual(hitsFor('G27 overlap'),[[14,0,47],[24,0,47]])
  assert.deepEqual(hitsFor('G27 short'),hitsFor('G27 overlap'))
  assert.deepEqual(hitsFor('G27 empty'),[])
  assert.deepEqual(hitsFor('G27 echo').map(h=>h[1]),[0,1,0,1])
  assert.deepEqual(r.audio.G27.filter(e=>e[0].startsWith('mirror')),[['mirrorDraw',0],['mirrorSlip',14],['mirrorLand',24]])
  assert.deepEqual(r.audio.G06.filter(e=>e[0]==='rockHit').map(e=>e[1]),[hitsFor('G06')[0][0]])
  assert.deepEqual(r.audio.G12.filter(e=>/^ice(Open|Ripple[0-2])$/.test(e[0])).map(e=>e[1]),[...new Set(hitsFor('G12').map(x=>x[0]))])
  assert.equal(r.audio.G12.filter(e=>e[0]==='iceClose').length,1)
  assert.deepEqual(r.audio.G24.filter(e=>e[0].startsWith('gust')).map(e=>e[1]),[...new Set(hitsFor('G24').map(x=>x[0]))])
  for(const [id,amount,ticks,count] of [['G02',18,4,2],['G03',32,1,1],['G05',24,3,2],['G11',38,1,3]]){
   const hits=hitsFor(id)
   assert.equal(hits.length,ticks*count,id)
   assert.equal(new Set(hits.map(h=>h[0])).size,ticks)
   assert(hits.every(h=>h[2]===amount&&h[1]<count))
   assert.deepEqual(hitsFor(id+' reduced'),hits)
   assert.deepEqual(hitsFor(id+' empty'),[])
  }
  assert.deepEqual(hitsFor('G03 cover'),[])
  assert(r.audio.wall.some(([name])=>name==='crystalChip'))
  assert(r.audio.G03.some(([name,t])=>name==='crystalBreak'&&t===hitsFor('G03')[0][0]))
  assert.deepEqual(r.audio.G02.filter(([k])=>/^hearth/.test(k)).map(e=>e[1]),[14,73,133,193])
  assert.deepEqual(r.audio.G05.filter(([k])=>/^whirl\d/.test(k)).map(e=>e[1]),[14,73,133])
  assert.deepEqual(r.audio.G11.filter(([k])=>k==='waveBreak'),[['waveBreak',14]])
  assert.deepEqual(r.audio.G08.filter(([k])=>k==='springHarp'),[['springHarp',11]])
  for(const [key,t] of [['G07',89],['break',103]]){
   const sounds=r.audio[key].filter(([k])=>/^ward/.test(k))
   assert.deepEqual(sounds.map(e=>e[0]),['wardDraw','wardRise','wardTap','wardPop'])
   assert.equal(sounds[2][1],t)
   if(key==='break')assert.equal(sounds[3][1],t)
   else assert(sounds[3][1]>=249)
  }
  if(process.env.BASELINE){
   const original=await run(file(process.env.BASELINE),false)
   assert.deepEqual(r.rows,original.rows)
   console.log('Matched baseline damage, timing, targets, casts, cooldowns and projectile retirement.')
  }
  console.log('OK ·',r.rows.length,'spells, audio triggers, renderer, reduced motion and restoration')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
