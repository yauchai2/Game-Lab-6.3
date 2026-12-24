'use strict'
// node combat-vfx-check.cjs <path to the standalone rehearsal>  (WK=1 for WebKit)
// Inspect the actual indexed mesh, without changing or exposing the game API.
const pw=require('playwright'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const file=pathToFileURL(path.resolve(process.argv[2]||'../FARBOUND-Twelve.html')).href
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const page=await browser.newPage({viewport:{width:1200,height:676},reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,126))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network dependency')})
  await page.addInitScript(()=>{
   const raf=window.requestAnimationFrame
   window.requestAnimationFrame=f=>['animate','loop'].includes(f.name)?0:raf(f)
   let n=3762
   window.resetCombatSeed=()=>{n=3762}
   Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  })
  await page.goto(file)
  await page.waitForSelector('#tryFire',{state:'visible'})
  await page.click('#trySound')
  await page.selectOption('#tryPage','3')
  await page.keyboard.press('1')
  await page.keyboard.press('s')
  await page.keyboard.press('p')
  const t=await page.evaluate(()=>elapsedFight)
  await page.keyboard.press('.')
  assert(await page.evaluate(start=>Math.abs(elapsedFight-start-1/60)<1e-6&&$('tryPause').getAttribute('aria-pressed')==='true'&&$('trySlow').getAttribute('aria-pressed')==='true',t))
  const report=await page.evaluate(()=>{
   const rehearsal=window.skillLab,renderer=world3D.gl,draw=renderer.render.bind(renderer)
   const resources=new Set(),ids=[],pageSizes=[]
   let peak=0,frames=0,calls=0,last=0,dirty=0
   renderer.render=(scene,camera)=>{
    const mesh=scene.children[0],g=mesh?.geometry
    if(g?.attributes?.shape&&g.attributes.tint&&g.attributes.position?.data?.stride===10){
     const data=g.attributes.position.data,vertices=g.drawRange.count*2/3
     resources.add(mesh.material.id)
     calls++;frames++;last=Math.max(last,vertices);peak=Math.max(peak,vertices)
     if(vertices%4||vertices>=data.count)throw Error('Overflow at '+ids.at(-1)+' / '+vertices)
     for(let i=0;i<vertices*data.stride;i++)if(!Number.isFinite(data.array[i]))throw Error('Invalid vertex in '+ids.at(-1))
    }
    return draw(scene,camera)
   }
   function paint(){
    calls=0;frameStep=1/60;rehearsal.draw()
    if(calls>1||renderer.getContext().getError()||world3D.uniform.uSpellCount.value>4)throw Error('Render budget '+ids.at(-1))
   }
   function group(index){
    $('tryPage').selectedIndex=index;$('tryPage').dispatchEvent(new Event('change'))
    return [...$('spellRoomNav').children]
   }
   for(let i=0;i<$('tryPage').options.length;i++){
    const buttons=group(i);pageSizes.push(buttons.length)
    for(const btn of buttons){
     const id=btn.dataset.id
     ids.push(id);last=0
     btn.click()
     if(btn.getAttribute('aria-current')!=='true'||prefs.audio)throw Error('button '+id)
     paint()
     if(calls||bolts.length||fx.length||hazards.length||droplets.length||world3D.uniform.uSpellCount.value||world3D.players.reflection?.visible)dirty++
     const poses=new Set(),events=new Set(),rays=new Set(),start=loc(hero)
     const combos=stageStats.combos,returns=run.returns||0,talents=stageStats.talents||0
     let landed=false
     for(let n=0;n<184;n++){
      rehearsal.step(1/60)
      poses.add(anim.id)
      for(const f of fx){events.add(f.type);if(f.type==='ray')rays.add(f)}
      if(mobs.some(m=>m.hp<m.max))landed=true
      if(n%6===0||n===183)paint()
     }
     if(!last)throw Error('Missing mesh '+id)
     if(id[0]==='G'&&skills[0]?.casts!==1)throw Error('Cast count '+id)
     if(['U','W','G'].includes(id[0])&&!['G07','G08'].includes(id)&&!landed)throw Error('Missed all targets '+id)
     if(id[0]==='P'&&(hazards.length||droplets.length||(id==='P02'||id==='P08')!==(hero.hp===60)))throw Error('Warning '+id)
     if(id[0]==='Y'&&(!landed||!poses.has(['E07','D08','A03'][+id[2]])))throw Error('Utility '+id)
     if(id[0]==='H'&&(!landed||stageStats.talents!==talents+1))throw Error('Trait '+id)
     if(id[0]==='L'&&!events.has('combo'))throw Error('Path '+id)
     if(id[0]==='T'&&id!=='T12'&&!landed)throw Error('Gem missed '+id)
     if(id==='T01'&&run.returns!==returns+1||id==='T04'&&skills[0].zones.length!==4)throw Error('Trajectory '+id)
     if(id==='T07'&&!events.has('ghost')||id==='T09'&&rays.size!==6)throw Error('Repeat '+id)
     if(id==='T12'&&(!events.has('fold')||dist(start,hero)>1))throw Error('Fold origin')
     if(id==='X01'&&(!events.has('combo')||stageStats.combos!==combos+1))throw Error('Fire/arc combo')
     if(id==='P08'&&!landed)throw Error('Deflected shot missed the caster')
     if(id==='B01'&&!poses.has('B03')||id==='D07'&&!poses.has('D07'))throw Error('Guard '+id)
     if(id==='D04'&&(!poses.has('D03')||!events.has('heavy')))throw Error('Charge did not release')
     if(id==='G27'&&!landed||id==='G08'&&hero.hp!==86||id==='G07'&&!(skills[0].absorbed>0))throw Error('Support '+id)
    }
   }
   // Exercise an interrupted melee afterimage followed by a support spell.
   rehearsal.setScene('W40');hero.chargePips=1;hero.readyUntil=elapsedFight+2
   run.flourish=6;run.rules16=1
   rehearsal.trigger()
   for(let i=0;i<16;i++)rehearsal.step(1/60)
   paint()
   const copies=()=>world3D.scene.children.filter(a=>a.visible&&a.material?.uniforms?.uMirror&&a.material.transparent).length
   const shadows=copies()
   run.flourish=0;rehearsal.setScene('G08');paint()
   if(!shadows||copies())throw Error('Lingering shadow')
   // A short combo above the player cannot overlap another caption or
   // descend through the head as the rig lifts off the ground.
   rehearsal.setScene('E07');rehearsal.trigger()
   for(let j=0;j<22;j++)rehearsal.step(1/60)
   paint()
   const stack=[],a=world3D.players.hero.position
   const head=world3D.project(a.x,a.z,3.2,a.y)
   for(const type of ['gift','combo','gift'])combatCaption({type,x:hero.x,y:hero.y-90,str:'回擊',color:'#fff'},.15,stack)
   if(stack.length!==3||stack[0].y>=head.y||stack.some((s,i)=>i&&stack[i-1].y-s.y<18))throw Error('Caption overlap')
   renderer.render=draw
   return {ids,pageSizes,dirty,shadows,frames,peak,materials:resources.size,storage:localStorage.length}
  })
  console.log(report.pageSizes,report.frames,'mesh frames, peak',report.peak,'vertices, materials',report.materials,'shadows',report.shadows)
  assert.deepEqual(report.pageSizes,[12,8,7,7,8,6,12,8,12,12,8])
  assert.equal(new Set(report.ids).size,100)
  assert.equal(report.ids.filter(id=>id[0]==='G').length,27)
  assert.equal(report.dirty,0)
  assert.equal(report.materials,1)
  assert.equal(report.storage,0)
  // The OS setting must suppress camera movement, auxiliary actors and
  // light flashes without changing the attack frames, damage, or positions.
  async function motion(mode){
   await page.emulateMedia({reducedMotion:mode==='system'?'reduce':'no-preference'})
   await page.waitForFunction(flag=>SpellStage.reduced()===flag,mode==='system')
   return page.evaluate(mode=>{
    const result=[],lab=window.skillLab
    prefs.motion=mode!=='off'
    for(const id of ['G01','G12','G16','G23','G27','T07','T09','T12','U2','E07','Y42','P08']){
     resetCombatSeed();elapsed=elapsedFight=1.45
     lab.setScene(id);frameStep=1/60;lab.draw()
     for(let j=0;j<27;j++)lab.step(1/60)
     lab.draw();lab.trigger()
     const start=loc(hero)
     for(let i=1;i<=150;i++){
      lab.step(1/60)
      if(i%10)continue
      lab.draw();camera()
      if(mode!=='on'){
       const w=world3D,u=w.uniform
       const shadow=w.scene.children.some(a=>a.visible&&a.material?.uniforms?.uMirror&&a.material.transparent)
       if(u.uSpellCount.value||u.uFlare.value.lengthSq()||shadow||main.style.getPropertyValue('--jolt'))throw Error('Motion leak '+id+' '+i)
      }
      result.push([id,i,anim.id,anim.index,hero.hp,hero.shield,hero.x-start.x,hero.y-start.y,...mobs.map(m=>m.hp)])
     }
    }
    prefs.motion=true
    return result
   },mode)
  }
  const full=await motion('on')
  for(const preference of ['off','system'])assert.deepEqual(await motion(preference),full,preference)
  await page.emulateMedia({reducedMotion:'no-preference'})
  console.log('PASS 12 scenes x 15 samples each, game and operating system motion preferences')
  for(const [width,height] of [[320,568],[390,844],[412,915],[768,1024],[568,320],[640,360],[844,390],[932,430],[1024,620],[1200,676],[1440,900]]){
   await page.setViewportSize({width,height})
   const bad=await page.evaluate(()=>{
    const bad=[]
    for(let i=0;i<$('tryPage').options.length;i++){
     $('tryPage').selectedIndex=i;$('tryPage').dispatchEvent(new Event('change'))
     // The rehearsal's two composited canvases must cover the same area.
     // Never inherit the fullscreen game's narrower portrait scissor box.
     const a=$('mountains').getBoundingClientRect(),b=$('field').getBoundingClientRect()
     if(world3D.slice!==1||Math.abs(a.left-b.left)>.5||Math.abs(a.width-b.width)>.5||Math.abs(a.height-b.height)>.5)bad.push([i,'slice',world3D.slice])
     for(const el of document.querySelectorAll('#spellRoom button:not([hidden]),#tryPage')){
      const r=el.getBoundingClientRect()
      if(!r.width||r.left<-.5||r.right>innerWidth+.5||r.top<0||r.bottom>innerHeight+.5||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||
         el.tagName==='BUTTON'&&el.scrollWidth>el.clientWidth+1)bad.push([i,el.id||el.dataset.id,el.clientWidth,el.scrollWidth])
     }
    }
    return bad
   })
   assert.deepEqual(bad,[],width+'x'+height+' '+JSON.stringify(bad.slice(0,8)))
  }
  assert.deepEqual(errors,[])
  console.log('PASS all 100 scenes, transitions, depth batch, isolation and 121 page layouts')
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,1100));process.exitCode=1})
