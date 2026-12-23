'use strict'
// A fresh press spends a dodge exactly once. The held state is independent
// of its recovery, even if the cooldown finishes before the button is released.
const Stride=(()=>{
 const bonus=.55,presses=new Set()
 // Remember the physical modifier across a pick or a bag redraw. A roll is
 // an action and is intentionally not replayed on the next screen.
 let effort=0,far=false,shift=false,runKey=false,forward=null
 const modifier=e=>{shift=e.shiftKey}
 window.addEventListener('keydown',modifier,true)
 window.addEventListener('keyup',modifier,true)
 // Only remember a Space that was pressed in the world. A Space used
 // to choose a reward never enters begin() and must not start a sprint.
 const release=()=>{shift=runKey=false;clear()}
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
 const active=()=>!modal&&!drag&&(atCamp()||phase==='fight'&&!clearing)
 const held=()=>!!(presses.size||far&&stick||runKey||shift||keys.ShiftLeft||keys.ShiftRight)
 function begin(source,aim){
  if(!active()||presses.has(source))return
  if(source==='keyboard')runKey=true
  presses.add(source)
  // Dodge on the very first frame. Holding a movement button also supplies
  // a heading, even when there was no stick or directional input at all.
  // Keep this separate from Shift and from the choice screen's Space.
  const input=axis()
  const heading=input.x||input.y?direction(input.x,input.y):vector(hero.dir)
  forward={source,heading,start:elapsed,actor:hero,phase}
  if(phase==='fight'&&source!=='run')action('Space',aim||heading)
 }
 function steer(v){
  const f=forward
  if(!f||!active()||f.actor!==hero||f.phase!==phase||!presses.has(f.source))return v
  if(v.x||v.y){
   f.heading=direction(v.x,v.y)
   return v
  }
  // A tap in town or during recovery must not take an accidental step.
  return elapsed-f.start>=.16?f.heading:v
 }
 function end(source){
  if(source==='keyboard')runKey=false
  presses.delete(source)
  if(forward?.source===source)forward=null
 }
 function clear(){presses.clear();far=false;effort=0;forward=null}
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
 return {begin,end,clear,steer,walk,gait,touch,held,get effort(){return effort},bonus}
})()
