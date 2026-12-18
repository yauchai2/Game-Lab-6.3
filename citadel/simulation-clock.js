'use strict'
// Consume whole simulation ticks. Render and device polling keep their own cadence.
// Limit catch-up after a stalled frame; never replay hidden or paused time.
function simulationClock(){
 const step=1/60
 let debt=0
 function reset(){debt=0}
 function advanceBy(seconds,tick){
  if(!Number.isFinite(seconds)||seconds<=0)return
  debt+=Math.min(.08,seconds)
  while(debt+1e-10>=step){
   debt=Math.max(0,debt-step)
   if(tick(step)===false){reset();break}
  }
 }
 return {advanceBy,reset}
}
