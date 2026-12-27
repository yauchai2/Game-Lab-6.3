'use strict'
// Share the native Foley pool with the campaign and its guest. No second
// decoder, per-encounter music clock or embedded copy of the recordings.
const TideSound=(()=>{
 function play(name,volume=1,point){
  if(phase!=='fight'&&!(name==='bell'&&atHome()))return
  sound('tide-'+name,point?.x,volume)
 }
 function stop(){mixer?.effects.stop('tide-')}
 return {play,stop}
})()
