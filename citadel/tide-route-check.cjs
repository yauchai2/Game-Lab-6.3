// Keep the existing campaign harness, including its seed and input policies.
// In the optional harbour, follow the marked ingredients before choosing food.
const fs=require('node:fs'), path=require('node:path'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict')
let src=fs.readFileSync(path.join(__dirname,'balance-check.cjs'),'utf8')
function replace(from,to){
 assert.equal(src.split(from).length,2,from)
 src=src.replace(from,to)
}
replace("renderUI=saveGame=saveSettings=()=>{}", "paintField=renderUI=saveGame=saveSettings=()=>{}")
replace('  const waves=[],plan=',`  if(chapter!==1)throw Error('Harbour starts on the coral islands')
  const route=journey.route, loan={},study={need:[],kit:[],skill:[],fitted:[],loan}
  let navy=false
  function departure(){
   if(phase==='ready'){
    navy=Tide.embark(route)
    if(!navy)throw Error('unable to board')
    return
   }
   TideKit.apply()
   if(wave===9){
    const before=TideRelay.setup()
    loan.needed=TideKit.query().need
    loan.ready=!!(before.active&&before.mod)
    if(!loan.ready&&TideKit.candidate()){
     loan.item=TideKit.candidate().id
     if(!TideKit.borrow())throw Error('unavailable loan')
     TideKit.apply()
    }
   }
   const s=TideRelay.setup()
   study.kit[wave]=Resonance.ready()
   study.skill[wave]=!!(s.active&&s.mod)
   if(!validate(snapshot()))throw Error('Camp '+wave+' '+job+' '+JSON.stringify(snapshot()).slice(0,280))
   start()
  }
  function dockside(){
   const q=TideKit.query(),k=TideRelay.kit()
   const want=[...q.need]
   if(!q.pair)want.push(k.partner)
   const row=want.find(id=>offers.includes(id))
   const data={wave,want,shown:[...offers],match:row||'',taken:'',used:false}
   study.need.push(data)
   if(row){
    const j=offers.indexOf(row),p=TrailUI.plan(j)
    chooseShop(j)
    const h=q.cut===row&&q.host&&inside(q.host)&&!q.host.cut?q.host:null
    const slot=stash.indexOf(null)
    if(!storeItem)throw Error('missing item '+wave+' '+row)
    if(h)socketGem(storeItem,h)
    else if(p.q||p.slot>=0)commitPlacement(storeItem,p.q,p.slot)
    else if(slot>=0)commitPlacement(storeItem,null,slot)
    if(bought){data.taken=bought;data.used=true}
    TideKit.apply()
   }
   const rest=Quartermaster.onRoad()
   return ()=>{const step=rest();if(bought)data.taken=bought;return step}
  }
  const waves=[],plan=`)
replace('    start();return','    departure();return')
replace("if(pick==='live')shop=Quartermaster.onRoad()","if(pick==='live')shop=dockside()")
replace('   if(!modal)update(1/fps)',`   if(cur&&Tide.arena()){
    const p=Tide.arena(),r=TideRelay.state()
    const s=cur.tide??={peak:0,frames:0,dense:0,idle:0,activation:0}
    s.peak=Math.max(s.peak,mobs.length)
    if(mobs.length>=8)s.dense++
    if(!clearing)s.frames++
    if(p.pack)s.idle=p.pack.stopped
    s.activation=r.count;s.best=r.best;s.kills=r.kills;s.hits=r.hits
    s.seconds=+p.time.toFixed(2);s.damage=Math.round(r.amount)
    if(p.boss)Object.assign(s,{phase:p.boss.act,cleared:p.boss.broke,returns:p.boss.returns})
   }
   if(!modal)update(1/fps)`)
replace('  return {style,difficulty,school:',`  if(phase==='victory'&&(run.tide19.loan||owned().some(TideKit.loaned)))throw Error('loan not returned')
  return {study,style,difficulty,school:`)
replace("console.log(JSON.stringify(row));",`console.log(JSON.stringify({seed:row.seed,job:row.role,stance:row.stance,stage:row.stage,last:row.cleared,t:row.t,...row.study,
  waves:row.waves.map(w=>({w:w.wave,t:w.sec,hp:w.low,hit:w.taken,clear:w.tide,pick:w.bought}))}));`)
const env={...process.env,SRC:path.join(__dirname,'index.html'),PW:require.resolve('playwright'),CHAPTER:'1',MODE:'1',PICK:'live',KIT:'4',TACTIC:'1',LEVEL:'3',FPS:process.env.FPS||'60',SETS:process.env.SETS||'1'}
const result=spawnSync(process.execPath,['-e',src,'test','--all-picks'],{cwd:__dirname,stdio:'inherit',env})
process.exitCode=result.status??1
