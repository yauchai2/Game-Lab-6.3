const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const clock=vm.runInNewContext(fs.readFileSync(__dirname+'/simulation-clock.js','utf8')+';simulationClock()')
for(const hz of [15,24,30,45,60,90,120,144]){
 let ticks=0
 clock.reset()
 for(let i=0;i<hz*60;i++)clock.advanceBy(1/hz,dt=>{assert.equal(dt,1/60);ticks++})
 assert.equal(ticks,3600)
}
let ticks=0
clock.reset()
clock.advanceBy(5,()=>{ticks++})
assert.equal(ticks,4)
clock.advanceBy(.08,()=>{ticks++;return false})
clock.advanceBy(1/144,()=>{ticks++})
assert.equal(ticks,5)
console.log('60 fixed steps per second across eight display rates, bounded catch-up and pause OK')
