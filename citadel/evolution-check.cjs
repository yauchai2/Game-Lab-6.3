// Contact timing, actual combat geometry and the one-hit ceiling on extra attacks.
// Isolated practice arena. No progress, network, game balance or player save writes.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
  const result=await p.evaluate(()=>{
   prefs.audio=false
   renderUI=saveGame=saveSettings=()=>{}
   world3D.load=function(s,d){this.data=s;this.islands=d}
   const original=hit,act=performArm,direct={x:1,y:0,range:176}
   let counts={},cycles=[]
   hit=function(m,value,color,slow,s,source,e){
    if(e?.targets)counts[m.uid]=(counts[m.uid]||0)+1
    return original(...arguments)
   }
   performArm=function(){
    cycles.push(anim.id)
    return act(...arguments)
   }
   const summary=[],fails=[]
   function expect(ok,why){if(!ok)fails.push(discipline().id+' / '+why)}
   const actionHz=[15,30,60,120]
   const expected={sword:4,lance:6,buckler:5,axe:1,maul:6,fist:8,wand:6,orb:6,codex:5,longbow:10,shortbow:12,crossbow:8,daggers:4,stars:12,crescent:1}
   for(const role of Object.keys(guild))for(let n=0;n<3;n++){
    profile=blankSky();home=true;job=role;modal='';prefs.selectedChapter=0
    profile.clears=32;profile.completed=31
    Voyage.set(job,n);reset(false,n);start()
    const id=discipline().id
    const homePos=toGame(destination())
    expect(guild[role].kit[n].id===id,'stance')
    expect(!flourishRank(),'fresh trip')
    function ready(rank){
     clearActions()
     run.flourish=rank;elapsedFight=10
     landings=[];mobs=[];bolts=[];fx=[];tasks=[];skills=[];counts={};cycles=[];combo=0;hitPause=0
     Object.assign(hero,homePos,{chargePips:0,glide:null,ray:null,springUntil:0,moon:false,school:null})
     playMove('A01','E')
    }
    const startShape=flourishShape(id,1,false),stepShape=flourishShape(id,2,false)
    expect(stepShape.key!==startShape.key&&['chain','returns','force','r','reach','spread','pierce']
     .some(k=>startShape[k]!==stepShape[k]),'second find must change coverage '+id)
    let checked=0
    for(const fps of actionHz)for(const rank of [0,1,2,3,4,5,6,7,8,9,10,11]){
     for(const name of ['A04','A05','D01','D04']){
      ready(rank);playAimed(name,direct)
      for(let i=0;i<2*fps&&anim.id===name;i++){elapsedFight+=1/fps;advance(1/fps)}
      expect(cycles.length===1&&cycles[0]===name,'contact '+[fps,rank,name,cycles])
      checked++
     }
    }
    const speeds=[]
    for(const rank of [0,2,5,7,9,11]){
     ready(rank);keys.KeyJ=true
     for(let j=0;j<60*6;j++){
      elapsedFight+=1/60;advance(1/60);moveHero(1/60)
     }
     expect(cycles.slice(0,6).join()==='A04,A05,D01,A04,A05,D01','held combo '+rank+' '+cycles.join())
     speeds.push(cycles.length)
    }
    expect(speeds[5]>speeds[0]*1.68,'speed '+speeds.join())
    let covered=0
    for(const rank of [1,2,3,4,6,8,10,11])for(const action of ['A04','A05','D01','D04']){
     ready(rank)
     const finisher=rank>=3&&(['D01','D04'].includes(action)||rank>=10&&action==='A05')
     const shape=flourishShape(id,rank,finisher)
     expect(shape.ring===finisher&&shape.count===(finisher?expected[id]+(rank>=6&&expected[id]>1?4:0):2),'geometry '+[rank,action,shape.count])
     for(let j=0;j<18;j++){
      // Distributed targets plus a point-blank boss test damage caps on overlapping cones.
      const dir=j===17?0:j*TAU/17,length=j===17?8:shape.kind==='mark'?shape.reach*.8:84
      const enemy=mob(j===17?0:2,hero.x+Math.cos(dir)*length,hero.y+Math.sin(dir)*length)
      enemy.hp=enemy.max=50000;enemy.practice=true;mobs.push(enemy)
     }
     playAimed(action,direct)
     for(let j=0;j<90;j++){
      elapsedFight+=1/30;advance(1/30);updateSkills(1/30)
      if(j===12&&rank===3&&action==='D01')paintField()
     }
     expect(Object.values(counts).every(v=>v<=1),'secondary repeated '+[rank,action])
     expect(mobs.every(m=>Number.isFinite(m.hp)&&Number.isFinite(m.x)&&Number.isFinite(m.y)),'invalid coordinates')
     if(rank===3&&action==='D01'){
      covered=Object.keys(counts).length
      expect(covered>=2,'no finisher coverage '+covered)
     }
     if(rank===1&&action==='A04'&&id==='longbow')expect(cycles.length===1&&Object.keys(counts).length>=2,'longbow spread')
    }
    summary.push({id,checked,speeds:speeds.join('/'),covered})
   }
   return {summary,fails}
  })
  console.table(result.summary)
  assert.deepEqual(errors,[])
  assert.equal(result.summary.length,15)
  assert.deepEqual(result.fails,[])
  console.log('PASS 15 stances, 2,880 timed contacts, 480 finishing and standard strikes, 90 held combos')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
