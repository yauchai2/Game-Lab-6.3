'use strict'
// Stateful placement fuzzing. Skip the view and persistence, not placement rules.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage()
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&!!hero)
  const result=await p.evaluate(()=>{
   let seed=84327,total=0,ok=0,rejected=0,undos=0
   const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n)
   saveGame=renderUI=say=sound=ringPlacement=()=>{}
   for(const k of Object.keys(guild))for(let n=0;n<3;n++){
    job=k;home=false;modal='';profile=blankSky();reset(false,n)
    const ledger=()=>JSON.stringify([owned().map(i=>[i.uid,i.id,i.l,i.cut]).sort(),materials,gold,nextId])
    const balance=ledger()
    const first=inventory[0]
    if(commitPlacement(first,null,.5)||commitPlacement(first,{...first,r:4})||
       commitPlacement(first,{...first,x:NaN}))throw Error('Invalid preview accepted')
    for(let j=0;j<6667;j++){
     total++
     const items=owned(),i=items[rand(items.length)]
     const q={...i,x:rand(columns+2)-1,y:rand(rows+2)-1,r:rand(4)}
     const slot=rand(slots)
     let applied
     switch(rand(7)){
      case 0:applied=commitPlacement(i,null,slot);break
      case 1:applied=commitPlacement(i,vacancy(i,inventory.filter(o=>o!==i)));break
      case 2:if(historyStack.length){undo();undos++;applied=true}break
      case 3:{
       const plan=swapPlan(i,q)
       if(plan)applied=exchange(i,q,-1,plan.other)
       break
      }
      case 4:applied=commitPlacement(i,{...i,r:(i.r+1)%4});break
      default:applied=commitPlacement(i,q)
     }
     if(applied)ok++;else rejected++
     if(balance!==ledger()||stash.length!==slots||!inventory.every(o=>fits(o,o)))throw Error('Inventory invariant '+[k,n,j,seed])
    }
   }
   return {total,ok,rejected,undos}
  })
  assert.ok(result.total>=100000&&result.ok>10000&&result.rejected>10000&&result.undos>1000)
  console.log(result)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
