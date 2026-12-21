// Replay the two formations in the proposal with real projectile travel.
// Same seed, actors, attack and clock. The only change is one support cell.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const pw=require('playwright')
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(process.env.URL||pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
  const result=await p.evaluate(()=>{
   prefs.audio=false;renderUI=saveGame=saveSettings=()=>{}
   world3D.load=function(s,d){this.data=s;this.islands=d}
   const fails=[],rows=[],check=(ok,why)=>{if(!ok)fails.push(why)}
   profile=blankSky();home=true;job='ranger';modal='';prefs.selectedChapter=0
   profile.clears=1;Voyage.set(job,0);reset(false,0);start();wave=2;run.cleared=1
   const mid=toGame(destination())
   const W=make('W19',2,1),G=make('G22',2,4),C=make('C01',5,1),S=make('S01',5,4)
   inventory=[W,G,C,S]
   function prep(mode,rank){
    Object.assign(S,mode==='A'?{x:5,y:4}:{x:3,y:2})
    tasks=[];bolts=[];fx=[];landings=[];mobs=[];skills=[];run.flourish=rank
    Object.assign(hero,{x:mid.x-188,y:mid.y,moon:false,school:null,chargePips:0,paths:{}})
    Techniques.begin();elapsedFight=2;hitPause=0;playMove('A01','E')
   }
   for(const fps of [15,30,60,120])for(const mode of ['A','B']){
    for(const formation of ['front','rear','miss']){
     prep(mode,1)
     if(fps===15&&formation==='front'){
      check(inventory.every(i=>fits(i,i)),mode+' fit')
      check(stats(G).p===(mode==='A'?3:1),mode+' skill')
      check(Techniques.resolve().form===(mode==='A'?'base':'edge'),mode+' form')
     }
     const targets=formation==='front'?[[190,0],[190,-74],[190,74]]:
      formation==='rear'?[[190,0],[445,-133],[445,133]]:[[445,133],[445,-133]]
     mobs=targets.map(([x,y])=>Object.assign(mob(2,hero.x+x,hero.y+y),{hp:5000,max:5000,practice:true}))
     const d=direction(1,0,190);playAimed('A04',d)
     for(let i=0;i<fps*2;i++){elapsedFight+=1/fps;advance(1/fps);updateSkills(1/fps)}
     const hits=mobs.filter(m=>m.hp<m.max).length
     const expected=formation==='miss'?0:formation==='front'?(mode==='A'?3:1):(mode==='B'?3:1)
     rows.push({fps,mode,formation,hits,extra:stageStats.technique.hits})
     check(hits===expected,JSON.stringify(rows.at(-1))+' expected '+expected)
     if(mode==='B')check(stageStats.technique.casts===(formation==='miss'?0:1),'one fan on hit')
    }
   }
   // Exercise the actual skill as well as the otherwise identical normal
   // attack. Counting a support in stats alone would miss a broken G22 cast.
   for(const fps of [15,30,60,120])for(const mode of ['A','B']){
    prep(mode,1)
    const s={...stats(G),zones:[],cd:0,casts:0,damage:0,healed:0,absorbed:0}
    skills=[s]
    mobs=[-74,0,74].map(y=>Object.assign(mob(2,hero.x+190,hero.y+y),{hp:5000,max:5000,practice:true}))
    cast(s,direction(1,0,190))
    const arrows=bolts.length
    for(let i=0;i<fps;i++){elapsedFight+=1/fps;advance(1/fps);updateSkills(1/fps)}
    const hits=mobs.filter(m=>m.hp<m.max).length
    rows.push({fps,mode,formation:'skill',hits,arrows})
    check(arrows===(mode==='A'?3:1)&&hits===arrows&&stageStats.technique.casts===0,
     'skill '+JSON.stringify(rows.at(-1)))
   }
   prep('B',3)
   const solo=Object.assign(mob(0,hero.x+180,hero.y),{hp:50000,max:50000})
   mobs=[solo];playAimed('D04',direction(1,0,180))
   let max=0
   for(let i=0;i<120;i++){
    elapsedFight+=1/60;advance(1/60);updateSkills(1/60)
    max=Math.max(max,bolts.filter(b=>b.event?.art).length)
   }
   check(max===10&&stageStats.technique.casts===1,'single ten-way burst '+max)
   check(!stageStats.technique.hits,'no secondary damage on pivot')
   Object.assign(S,{x:3,y:3})
   check(Techniques.resolve().form==='base','shared edge priority')
   Object.assign(S,{x:3,y:2,extra:'S02'})
   check(Techniques.resolve().form==='base','compound support')
   delete S.extra
   W.cut='T11'
   check(Techniques.resolve().form==='moon','cut priority')
   delete W.cut;delete run.rules15
   check(Techniques.resolve().form==='base','legacy')
   return {fails,rows}
  })
  assert.deepEqual(errors,[])
  console.table(result.rows.filter(r=>r.fps===60))
  assert.deepEqual(result.fails,[])
  console.log('PASS Bridge trajectories, 4 frame rates, first impact, shared ceiling and precedence')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
