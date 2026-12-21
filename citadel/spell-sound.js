'use strict'
// Short dry mono voices. The effects bus supplies camera-relative panning,
// volume, muting and limiting. No ambience or sound from a reference file.
const SpellSound=(()=>{
 const rate=32000,cache=new Map()
 const settings={
  fireDraw:[.2,.55],arcDraw:[.198,.49],
  fireCast:[.48,.78],fireHit:[.69,.87],fireWall:[.43,.52],
  arcCast:[.59,.72],zap0:[.41,.54],zap1:[.34,.42],zap2:[.32,.39],zap3:[.28,.35],zap4:[.28,.32]
 }
 function build(name){
  const [duration]=settings[name]
  const out=new Float32Array(Math.ceil(rate*duration))
  let seed=7999+name.charCodeAt(name.length-1)*79
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const tau=2*Math.PI
  // Pitch sweeps with a curved attack. Noise layers use a swept two-pole
  // bandpass, keeping low fire pressure separate from brittle arc snaps.
  function layer(start,length,attack,f0,f1,level,q=0,shape=3){
   let phase=0,y=0,z=0,last=0,f=f0,ratio=(f1/f0)**(1/(length*rate))
   const offset=Math.round(start*rate),n=Math.min(out.length-offset,Math.ceil(length*rate)),peak=attack*rate
   let a,b,c
   for(let i=0;i<n;i++){
    const u=i<peak?i/peak:1-(i-peak)/(n-peak)
    const v=i<peak?u*u*(3-2*u):u**shape
    let s
    if(q){
     if((i&15)===0){
      const w=tau*f/rate,alpha=Math.sin(w)/(2*q)
      a=alpha/(1+alpha);b=2*Math.cos(w)/(1+alpha);c=(1-alpha)/(1+alpha)
     }
     const x=rand()*2-1
     s=a*(x-last)+b*y-c*z;z=y;y=s;last=x
    }else{
     phase+=tau*f/rate
     s=Math.sin(phase)
    }
    out[offset+i]+=s*v*level
    f*=ratio
   }
  }
  if(name==='fireDraw'){
   layer(0,.197,.145,327,1873,.32,.88)
   layer(.023,.176,.123,96,230,.073)
   layer(.032,.154,.114,582,973,.026)
  }else if(name==='arcDraw'){
   layer(0,.184,.14,1310,5490,.19,1.8)
   layer(.01,.18,.14,566,1439,.036)
   for(let j=0;j<8;j++)layer(.036+rand()*.116,.028,.001,3570+rand()*3500,1540,.112,.84)
  }else if(name==='fireCast'){
   layer(0,.426,.12,242,55,1.7,.72,2.7)
   layer(0,.367,.094,442,1820,.26,.8,2.4)
   layer(.071,.344,.06,2050,280,.42,.59)
   layer(.028,.38,.103,137,47,.21,0,2.6)
   layer(.053,.235,.051,699,220,.059)
   layer(.14,.29,.04,4600,741,.098,1.24)
  }else if(name==='fireHit'||name==='fireWall'){
   layer(0,.22,.004,220,51,.34,0,3.5)
   layer(.01,.57,.054,99,43,.19)
   layer(0,.55,.029,438,82,1.58,.71)
   layer(0,.26,.012,3180,850,.47,.86)
   layer(.043,.47,.042,1384,318,.36,.61)
   for(let i=0;i<19;i++){
    const t=rand()
    layer(.032+t*.56,.019+rand()*.054,.001,2100+6200*rand(),710,.14*(1-.69*t),.88,4)
   }
  }else if(name==='arcCast'){
   layer(0,.215,.004,8110,1130,.31,.87)
   layer(.016,.53,.098,3280,7350,.225,.54,2.1)
   layer(.008,.41,.045,110,55,.22)
   layer(.021,.35,.075,960,3420,.18,1.21,2.3)
   layer(.016,.193,.012,1920,254,.066)
   for(let i=0;i<78;i++){
    const t=rand()**1.36
    layer(t*.54,.008+rand()*.031,.00055,2100+7800*rand(),600+rand()*4100,.45*(1-.86*t),1.26,2.5)
   }
  }else{
   const hop=Number(name.slice(3)),ratio=2**([0,4,7,12,16][hop]/12)
   layer(0,.104,.002,7480,684,.38,.82,3.8)
   layer(0,.18,.004,203,61,.13)
   layer(.003,.063,.002,1810*ratio,332*ratio,.095,0,3.1)
   layer(.009,.298,.008,943*ratio,914*ratio,.036,0,4.7)
   for(let i=0;i<12;i++){
    const t=rand()
    layer(.005+t*.234,.007+rand()*.025,.0004,2500+6900*rand(),1800,.33*(1-.82*t),.86)
   }
  }
  for(let j=0;j<out.length;j++)out[j]=Math.tanh(out[j]*1.7)*.88
  return out
 }
 function load(a,name){
  if(!cache.has(name)){
   const data=build(name)
   const clip=a.createBuffer(1,data.length,rate)
   clip.getChannelData(0).set(data)
   cache.set(name,clip)
  }
  return cache.get(name)
 }
 function play(m,name,pan,t,j){
  if(!Object.hasOwn(settings,name))return false
  const a=m.a,src=a.createBufferSource(),gain=bus(a,m.effects,settings[name][1])
  src.buffer=load(a,name)
  src.playbackRate.value=1+j*.036
  const stereo=a.createStereoPanner?.()
  if(stereo){stereo.pan.value=pan;src.connect(stereo);stereo.connect(gain)}
  else src.connect(gain)
  src.onended=()=>{src.disconnect();stereo?.disconnect();gain.disconnect()}
  const delay=name.startsWith('zap')?Math.min(4,+name.slice(3))*.026:0
  src.start(t+delay)
  return true
 }
 return {play}
})()
