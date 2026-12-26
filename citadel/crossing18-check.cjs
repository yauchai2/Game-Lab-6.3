'use strict'
// The existing pilot drives the leader. A second independent policy may
// send only the same seven buttons as a keyboard or a network guest.
// The fixture unlocks the starting island but supplies no gear or stat boosts.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
function simulate({c,role,stance,ally,seed,extra}){
 let rand=seed
 Math.random=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296)
 if(Duet.mode)Duet.stop()
 profile=blankSky();prefs.audio=prefs.motion=false;prefs.tips=true
 home=true;job=role;modal=''
 prefs.selectedChapter=c%5
 if(c){
  profile.completed=c===5?31:(1<<c)-1
  profile.clears=c===5?36:Dungeons.sizes.slice(0,c).reduce((a,b)=>a+b,0)
 }
 if(extra){profile.completed=31;profile.clears=36}
 Voyage.set(role,stance);reset(false,stance)
 if(ally&&!Duet.start('couch',ally))throw Error('Start companion')
 openModal('guide');Settings.go('more')
 if($('autoPlay').getAttribute('aria-checked')==='false')$('autoPlay').click()
 leave()
 if(c===5)Longway.embark(0,Dungeons.restore(0,{mode:2}),seed)
 if(c===5&&!Longway.active())throw Error('Boarding')
 const route=[],tour=[],check=new Set()
 let last=0,first=0,second=0,duets=0,n=0,sites=0,done=0,kills=0,t=0
 function peer(){
  const p=Duet.actor()
  if(!p||!p.hp||phase!=='fight'||clearing)return Duet.read(0)
  const needs=Duet.leadDown(),m=leg.active&&nearest(p).find(m=>m.hp>0&&!m.crystal&&clearShot(m,p,.13)),melee=Duet.styles[ally].reach<300
  let q=hero,range=needs?30:62,buttons=0
  if(m&&!needs){
   const d=dist(p,m)
   if(d<Duet.styles[ally].reach+14)buttons|=p.ability<=0?64:16
   if(hazards.some(h=>exposed(p,h)&&h.life-h.t<.35)&&!p.dash)buttons|=32
   if(melee||d>238){q=m;range=melee?54:167}
  }
  const task=leg.post18
  if(!needs&&task?.laid&&!task.done&&task.kind!==5){
   let pos=task.kind===1?task.boat:task.spots.find(v=>!v.on)
   if(task.kind===3&&!(task.coal&2))pos=task.spots.find(v=>v.on)
   if(pos&&p.hp>p.max*.26){
    q=pos;range=18
    if(task.kind===4&&dist(p,q)<151&&!p.dash)buttons|=32
   }
  }
  const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)
  if(d>range)buttons|=(Math.abs(dx)>d*.36?dx<0?1:2:0)|(Math.abs(dy)>d*.36?dy<0?4:8:0)
  Duet.read(buttons)
 }
 let homeward=null
 for(;t<1350*60;t++){
  if(phase==='victory'&&extra&&!homeward){
   homeward={wave,seconds:Math.ceil(t/60),deliveries:0,legs:[]}
   endless()
  }
  if(ended()||homeward&&n>=homeward.wave+extra)break
  if(t%3===0)FieldTools.tick(.05,elapsed*1000)
  if(ally&&t%6===0)peer()
  if(!modal)update(1/60)
  if(!first&&phase==='fight'&&stageStats?.damage)first=+(t/60).toFixed(1)
  if(phase==='fight'){
   if(!check.has(wave)){
    check.add(wave);route.push(journey.chapter);tour.push([wave,Math.round(t/60)]);last=t
    if(!handPiece()||!saveOK)throw Error('Loadout or autosave')
    if(homeward)homeward.legs.push(stageNumber())
   }
   if(t-last>210*60)break
   if(ally&&Duet.actor()?.cast)second++
  }
  // The journey keeps the last twenty reports only. A full log must
  // never freeze the automated player's progress counter in endless play.
  if(n<run.cleared){
   const entry=run.record.at(-1)
   if(entry?.wave!==n+1||entry.wave!==run.cleared||run.record.length!==Math.min(20,run.cleared))
    throw Error('Incomplete history at '+[wave,run.cleared,n,entry?.wave])
   n=run.cleared
   duets+=entry.duet||0;kills+=entry.kills||0
   if(entry.site18){sites++;if(entry.site18.done)done++}
   if(n>=20&&prep()&&!inspectArchive(makeArchive()))throw Error('Return archive failed in '+[wave,phase])
   if(homeward)homeward.deliveries=run.return18
  }
 }
 return {c,role,stance,ally,seed,homeward,stage:phase,wave,first,seconds:Math.round(t/60),hp:Math.round(hero.hp),n,done,sites,duets,second,kills,
  route:route.join(''),history:tour,save:saveOK,crafts:run.crafts,report:report?.tour18,
  debug:ended()?null:[leg.active,toMetres(hero),leg.guide,toMetres(Duet.actor()||hero),mobs.length,remaining,!!modal,FieldTools.playing]}
}
;(async()=>{
 const {CASES='012345',PLAYERS='12',OFFSET='0',EXTRA='0',SEED='4327'}=process.env
 assert.match(CASES,/^[0-5]+$/,'CASES lists chapters 0–4 or voyage 5')
 assert.match(PLAYERS,/^[12]+$/,'PLAYERS lists solo 1 or duo 2')
 for(const [name,value] of Object.entries({OFFSET,EXTRA,SEED}))
  assert.ok(/^\d+$/.test(value)&&Number.isSafeInteger(Number(value)),name+' must be a non-negative integer')
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1366,height:768}})
  const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)})
  const url=process.env.URL||pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href
  await p.goto(url)
  if(await p.locator('#venture').count())await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  const classes=['knight','mage','assassin','ranger','warrior']
  const trials=[]
  for(const code of CASES){
   const c=+code
   for(const level of PLAYERS){
    const i=(c+Number(OFFSET))%5
    const args={c,extra:Number(EXTRA),role:classes[i],ally:level==='2'?classes[(i+2)%5]:null,stance:(c+Number(OFFSET))%3,seed:Number(SEED)+101*c}
    const row=await p.evaluate(simulate,args)
    console.log(JSON.stringify(row));trials.push(row)
   }
  }
  assert.deepEqual(errors,[])
  for(const row of trials){
   if(row.homeward){
    const end=row.homeward.wave+Number(EXTRA)
    assert.ok(row.n<=end&&(row.stage==='lose'||row.n===end),JSON.stringify(row))
    assert.equal(row.homeward.legs.length,row.n-row.homeward.wave+Number(row.stage==='lose'))
    let x=row.homeward.wave
    for(const y of row.homeward.legs){assert.equal(Math.abs(x-y),1);x=y}
   }else assert.ok(['victory','lose'].includes(row.stage),JSON.stringify(row))
   assert.ok(row.first&&row.save&&(!row.ally||row.second))
   if(row.stage==='victory'){
    assert.equal(row.n,[4,6,8,8,10,12][row.c])
    if(row.c===5){
     assert.equal(new Set(row.route).size,5)
     assert.equal(row.route.slice(-2),row.route.slice(0,2))
     assert.ok(row.report)
     const same=trials.find(t=>t!==row&&t.c===5&&t.seed===row.seed&&t.stage==='victory')
     if(same)assert.equal(row.route,same.route,'Same voyage seed must keep the same islands')
    }
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
