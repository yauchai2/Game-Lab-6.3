'use strict'
const SpellSound=(()=>{
 const draws={...ElementSound.draws,G01:'fireDraw',G04:'arcDraw',G06:'stoneDraw',G12:'iceDraw',G24:'bowDraw',G27:'mirrorDraw'}
 function draw(id){return draws[id]||'cast'}
 function release(id,x){
  // Area and blink sounds follow the mark, pulses or individual cuts.
  if(id==='G03')return sound('shardCast',x)
  if(id==='G06'||id==='G12'||id==='G27'||Object.hasOwn(ElementSound.draws,id))return
  sound(({G01:'fireCast',G04:'arcCast',G24:'skyBow'})[id]||id,x)
 }
 return {draw,release}
})()
