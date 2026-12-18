// Test exits from the centre, edges and awkward corners. Use real steering,
// collision, locomotion, gates and animations. No AI combat or user save.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
  await p.evaluate(()=>{
   prefs.audio=false
   renderUI=saveGame=saveSettings=()=>{}
   world3D.load=function(s,d){this.data=s;this.islands=d}
   profile=blankSky();profile.completed=31;profile.clears=30
   start()
  })
  // STRESS=48 adds 48 deterministic samples around each exit and bridge.
  const stress=Number(process.env.STRESS||0)
  assert.ok(Number.isInteger(stress)&&stress>=0&&stress<=512)
  let total=0,stalls=0
  for(const mode of [0,1,2])for(let chapter=0;chapter<5;chapter++){
   const info=await p.evaluate(({chapter,mode,stress})=>{
    let count=0,worst=0
    const bad=[]
    for(let variant=0;variant<3;variant++){
     const path=Dungeons.restore(chapter,{mode,variant})
     const [x,z]=Atlas.chapters[chapter].zones[0]
     journeyRestore({...classicPosition(1),chapter,route:path,at:{x,z},rest:{x,z}})
     for(wave=2;wave<=path.size;wave++){
      const prev=terrain.zones[wave-1]
      const random=Atlas.rng(50001+chapter*10000+mode*1000+variant*100+wave)
      for(let j=0;j<9+stress;j++){
       const a=j<9?j*TAU/8:random()*TAU
       const r=j>=9?(prev.r-.65)*(j%4?1-random()*.06:Math.sqrt(random())):j?prev.r-.8:0
       const startPos=walkmap.push(prev.x+Math.cos(a)*r,prev.z+Math.sin(a)*r,.427)
       Object.assign(hero,toGame(startPos))
       campAfterWave(false)
       bagOpen=false
       phase='fight';mobs=[];landings=[];remaining=0;hazards=[];droplets=[];elapsedFight=0
       clearActions();playMove('A01','NE');beginLeg()
       leg.follow=true;keys.ShiftLeft=j%2===0
       const dt=j%3===0?1/60:1/30
       const limit=Math.ceil((9+Math.max(0,walkmap.way.length(hero.x/METRE,hero.y/METRE))/3)/dt)
       let t=0
       while(!leg.active&&t++<limit){
        elapsed+=dt;elapsedFight+=dt
        advance(dt);moveHero(dt);journeyStep(dt)
       }
       count++
       if(!leg.active){
        const end=toMetres(hero)
        bad.push({wave,j,variant,startPos,end,guide:leg.guide,follow:leg.follow})
       }
       worst=Math.max(worst,t*dt)
      }
     }
    }
    return {count,worst,bad}
   },{chapter,mode,stress})
   console.log(JSON.stringify({mode,chapter,...info}))
   total+=info.count;stalls+=info.bad.length
  }
  console.log({total,stalls})
  assert.equal(total,303*(9+stress))
  assert.equal(stalls,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
