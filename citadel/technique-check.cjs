// Legal weapon sockets, real contact frames, no damage multipliers in tests.
const assert=require('node:assert/strict')
const pw=require('playwright')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const r=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:r(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
  const result=await p.evaluate(()=>{
   prefs.audio=false;renderUI=saveGame=saveSettings=()=>{}
   world3D.load=function(s,d){this.data=s;this.islands=d}
   const fails=[],reports=[],expect=(ok,s)=>{if(!ok)fails.push(s)}
   const hitBase=hit
   let counts
   hit=function(m,value,color,slow,s,source,e){
    if(e?.art)counts[m.uid]=(counts[m.uid]||0)+1
    return hitBase(...arguments)
   }
   for(const role of Object.keys(guild))for(let n=0;n<3;n++){
    profile=blankSky();home=true;job=role;modal='';prefs.selectedChapter=0
    profile.completed=31;profile.clears=40;Voyage.set(job,n);reset(false,n);start()
    const id=discipline().id
    if(id==='wand'){
     const well=make('G20',0,0)
     Object.assign(well,planMove([well]).q)
     inventory.push(well)
    }
    const gem=make(Techniques.book[id][0],0,0)
    const slot=Finds.socket(gem)
    expect(slot,id+' slot')
    if(!slot)continue
    Object.assign(gem,slot.spot);inventory.push(gem)
    expect(inventory.every(i=>fits(i,i)),id+' fit')
    const mid=toGame(destination()),d=direction(1,0,121)
    let cases=0,targets=0
    for(const fps of [15,30,60,120])for(const rank of [1,3,6,8,10,11]){
     const desc=id+' '+fps+'Hz #'+rank
     clearActions();playMove('A01','E')
     run.flourish=rank;elapsedFight=3
     landings=[];mobs=[];bolts=[];fx=[];tasks=[];skills=[];counts={};combo=0;hitPause=0
     Object.assign(hero,{x:mid.x-112,y:mid.y,chargePips:0,glide:null,ray:null,springUntil:0,moon:false,school:null,paths:{}})
     stageStats.sources={};Techniques.begin()
     const h=hero.steps15,t=stageStats.technique
     expect(h.plan.form==='edge',desc+' socket')
     const positions=[[84,0],[142,0],[257,0],[240,-97],[240,97],[-75,0],[68,79],[68,-79]]
     mobs=positions.map(([x,y])=>Object.assign(mob(2,hero.x+x,hero.y+y),{hp:500000,max:500000,practice:true}))
     function move(time,speed=0){
      for(let j=0;j<Math.round(fps*time);j++){
       elapsedFight+=1/fps;advance(1/fps)
       if(speed&&j<fps*.41)hero.y+=speed/fps
       Techniques.track(1/fps);updateSkills(1/fps)
      }
     }
     if(id==='axe'||id==='fist'){
      playAimed('A04',d);move(.5)
      expect(id==='axe'?mobs[0].bleed15?.length:h.mark,desc+' setup')
     }
     if(id==='sword')afterParry(true)
     if(['shortbow','orb'].includes(id)){hero.y-=38;move(.21,184)}
     if(id==='wand'){
      skills=[{i:inventory.find(i=>i.id==='G20'),zones:[{center:{x:mid.x+40,y:mid.y},life:3,tick:4,r:110}],cd:0}]
     }
     if(id==='daggers'){hero.rollStart={x:hero.x-107,y:hero.y};Techniques.roll()}
     if(id==='stars')mobs[0].venom=elapsedFight+3
     if(id==='maul')run.encounter.nodes=[{x:mid.x+49,y:mid.y,r:31,low:true}]
     playAimed('D04',d)
     move(id==='buckler'?1.45:2,['buckler','codex','orb','shortbow'].includes(id)?159:0)
     expect(t.casts===1,desc+' casts '+t.casts)
     expect(t.hits>0,desc+' no hit')
     expect(Object.values(counts).every(n=>n===1),desc+' duplicate')
     expect(t.targets===Object.keys(counts).length&&t.damage>0,desc+' distinct')
     expect(Math.abs((stageStats.sources[t.name]||0)-t.damage)<.001,desc+' attribution')
     expect(!h.queue.length,desc+' queue')
     if(id==='sword')expect(h.counter===-1,desc+' consume')
     if(id==='axe')expect(t.spent>0&&mobs.every(m=>!m.bleed15?.length),desc+' spent')
     if(id==='crossbow')expect(!counts[mobs[0].uid]&&counts[mobs[1].uid],desc+' pierce')
     if(id==='buckler'&&h.wall){
      const wall=h.wall
      expect(Techniques.shield(wall.a,wall.b)&&!Techniques.shield(wall.a,wall.b),desc+' one wall')
     }
     cases++;targets+=t.targets
     if(rank===1&&id==='crossbow'){
      // Dropping a bolt between two groups must respect the reticle
      // even when a single step of the simulation would overshoot it.
      counts={};bolts=[];clearActions();combo=0;Techniques.begin()
      const x=hero.x,y=hero.y
      mobs=[[80,0],[240,84],[390,0]].map(([i,j])=>Object.assign(mob(2,x+i,y+j),{hp:5000,max:5000,practice:true}))
      const aim=direction(1,0,240)
      const end=Sight.survey(aim).marks.at(-1).point
      expect(Math.abs(end.x-x-240)<.01&&end.y===y,desc+' reticle')
      expect(Techniques.boltRange(60)===120&&Techniques.boltRange(850)===615,desc+' limits')
      playAimed('D04',aim);move(1.2)
      expect(mobs[0].hp<5000&&!counts[mobs[0].uid]&&counts[mobs[1].uid]===1&&mobs[2].hp===5000,desc+' landing')
     }
     if(rank===1&&id==='fist'){
      counts={};clearActions();combo=0;Techniques.begin()
      const a=hero.steps15
      playAimed('A04',d);move(.5)
      const victim=a.mark.m
      victim.hp=0;move(.1)
      expect(a.mark&&a.mark.m!==victim&&dist(a.mark.m,victim)<.01,desc+' dead target keeps position')
      playAimed('D04',d);move(.8)
      expect(!a.mark&&stageStats.technique.hits>0&&Object.values(counts).every(n=>n===1),desc+' detonate once')
      a.mark={m:loc(hero),end:elapsedFight+.15};move(.3)
      expect(!a.mark,desc+' expired')
      a.mark={m:{x:hero.x-208,y:hero.y},end:elapsedFight+1};move(.1)
      expect(!a.mark,desc+' out of reach')
     }
    }
    reports.push({id,cases,targets})
   }
   return {fails,reports}
  })
  assert.deepEqual(errors,[])
  console.table(result.reports)
  assert.deepEqual(result.fails,[])
  console.log('PASS 15 weapon branches, 360 contacts at four tick rates, one hit budget, 100% attributed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
