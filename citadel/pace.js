'use strict'
// A fresh press spends a dodge exactly once. The held state is independent
// of its recovery, even if the cooldown finishes before the button is released.
const Stride=(()=>{
 const bonus=.55,presses=new Set()
 // Remember the physical modifier across a pick or a bag redraw. A roll is
 // an action and is intentionally not replayed on the next screen.
 let effort=0,far=false,shift=false
 const modifier=e=>{shift=e.shiftKey}
 window.addEventListener('keydown',modifier,true)
 window.addEventListener('keyup',modifier,true)
 window.addEventListener('blur',()=>{shift=false})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)shift=false})
 const active=()=>!modal&&!drag&&(atCamp()||phase==='fight'&&!clearing)
 const held=()=>!!(presses.size||far&&stick||shift||keys.ShiftLeft||keys.ShiftRight)
 function begin(source,aim){
  if(!active()||presses.has(source))return
  presses.add(source)
  if(phase==='fight'&&source!=='run')action('Space',aim||manualAim())
 }
 function end(source){presses.delete(source)}
 function clear(){presses.clear();far=false;effort=0}
 function walk(dt,moving,permitted=true){
  const run=held()&&moving&&permitted&&active()&&!keys.KeyG
  effort=run?Math.min(1,effort+dt*8):0
  return 1+bonus*effort*effort*(3-2*effort)
 }
 function gait(dir){
  const id=effort>0?['C02','A02'].includes(anim.id)?anim.id:'C02':'C01'
  if(id!==anim.id)playMove(id,dir)
  else anim.dir=hero.dir=resolveDir(id,dir)
 }
 function touch(r){far=r>(far?57:70)}
 return {begin,end,clear,walk,gait,touch,held,get effort(){return effort},bonus}
})()
