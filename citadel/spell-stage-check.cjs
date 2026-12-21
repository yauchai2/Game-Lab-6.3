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
     Object.assign(hero,{hp:87,shield:0,guard:0,paths:{},school:null,chargePips:0,glide:null,bloom:null,ray:null,river:false,flash:0,inv:0,dir:'E'})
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
     advance(dt);updateSkills(dt)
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
     const hits=[]
     let lastHp=mobs.map(m=>m.hp)
     action(0,options.aim||aim)
     for(let j=1;j<=240;j++){
      step()
      mobs.forEach((m,i)=>{
       if(m.hp!==lastHp[i])hits.push([frame,i,+(lastHp[i]-m.hp).toFixed(3)])
       lastHp[i]=m.hp
      })
      if([8,13,17,29,36].includes(j))draw()
     }
     const before=draws
     draw()
     if(check&&(draws!==before||world3D.uniform.uSpellCount.value!==0))throw Error('stale FX '+key)
     if(check&&(!before||(!options.quiet&&!lighting)||options.quiet&&lighting))throw Error('render '+key+' '+before+' '+lighting)
     rows.push({key,hits,casts:s.casts,damage:+s.damage.toFixed(3),remaining:bolts.length,cd:s.cd})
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
    if(check){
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
     // Render across the state transition without ticking any stale particles.
     Contact.reset();SpellStage.prepare(world3D)
     if(world3D.uniform.uSpellCount.value)throw Error('stale light')
    }
    sound=old;gl.render=render
    return {rows,fire,arc,miss,wallSound,errors}
   },check)
   await page.close()
   assert.deepEqual(errors,[])
   return result
  }
  const r=await run(process.env.URL||file(path.join(__dirname,'index.html')),true)
  console.log(r.rows.map(x=>[x.key,x.damage]))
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
  if(process.env.BASELINE){
   const original=await run(file(process.env.BASELINE),false)
   assert.deepEqual(r.rows,original.rows)
   console.log('Matched baseline damage, timing, targets, casts, cooldowns and projectile retirement.')
  }
  console.log('OK ·',r.rows.length,'spells, audio triggers, renderer, reduced motion and restoration')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
