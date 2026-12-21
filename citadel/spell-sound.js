'use strict'
// Short dry mono voices. The effects bus supplies camera-relative panning,
// volume, muting and limiting. No ambience or sound from a reference file.
const SpellSound=(()=>{
 const rate=32000,cache=new Map()
 const draws={...ElementSound.draws,G01:'fireDraw',G04:'arcDraw',G06:'stoneDraw',G12:'iceDraw',G24:'bowDraw',G27:'mirrorDraw'}
 function draw(id){return draws[id]||'cast'}
 function release(id,x){
  // Area and blink sounds follow the mark, pulses or individual cuts.
  if(id==='G03')return sound('shardCast',x)
  if(id==='G06'||id==='G12'||id==='G27'||Object.hasOwn(ElementSound.draws,id))return
  sound(({G01:'fireCast',G04:'arcCast',G24:'skyBow'})[id]||id,x)
 }
 const settings={
  ...ElementSound.settings,
  fireDraw:[.2,.55],arcDraw:[.198,.49],
  stoneDraw:[.258,.48],fallingRock:[.70,.88],rockHit:[1.38,.98],rockAfter:[.72,.57],
  iceStep:[.215,.28],iceDraw:[.248,.49],iceOpen:[1.08,.67],iceRipple0:[.97,.63],iceRipple1:[.94,.61],iceRipple2:[1,.64],iceClose:[1.02,.52],
  mirrorDraw:[.23,.39],mirrorSlip:[.34,.83],mirrorLand:[.99,.86],mirrorEcho:[.34,.41],
  bowDraw:[.244,.63],skyBow:[.5,.87],gust0:[.48,.64],gust1:[.5,.65],gust2:[.98,.81],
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
  // Correlated air pressure under a hard transient. Two low-pass stages
  // take off the hiss, a slower follower rejects subsonic displacement.
  function air(start,length,attack,cutoff,level,power=1.95){
   const k=1-Math.exp(-tau*cutoff/rate),gain=level*4/Math.sqrt(k)
   const peak=Math.round(attack*rate),offset=Math.round(start*rate)
   const n=Math.min(out.length-offset,Math.round(length*rate))
   let x=0,y=0,z=0
   for(let i=0;i<n;i++){
    x+=k*(2*rand()-1-x);y+=k*(x-y);z+=.26*k*(y-z)
    const a=i<peak?i/peak:1-(i-peak)/(n-peak)
    out[i+offset]+=(y-z)*gain*(i<peak?a*a*(3-2*a):a**power)
   }
  }
  // Glass partials settle quickly in pitch, then ring out over the frost.
  function glass(t,hz,level,span){
   layer(t,span,.004,hz,hz*.998,level,0,3.36)
   layer(t+.002,.73*span,.005,hz*1.008,hz*1.001,level*.35)
   layer(t,.42*span,.001,hz*2.66,hz*2.654,level*.23)
  }
  if(Object.hasOwn(ElementSound.settings,name)){
   ElementSound.build(name,{layer,glass,air,rand})
  }else if(name==='mirrorDraw'){
   // Restrained cloth pull and the tip of the blade catching the light.
   layer(0,.222,.146,510,1440,.19,1.25)
   layer(.08,.14,.114,2027,6630,.10,2.16)
   layer(.157,.071,.005,3698,3491,.009)
  }else if(name==='mirrorSlip'||name==='mirrorEcho'){
   air(.01,.17,.039,336,.093,2.66)
   layer(0,.147,.042,1530,244,.76,2.24,3.52)
   layer(.009,.112,.032,1020,412,.65,4.15)
   layer(.018,.09,.021,259,58,.109)
   layer(.015,.228,.039,3876,9835,.56,.88,1.84)
   layer(.037,.207,.012,9945,1092,.42,.62,2.35)
   layer(.061,.132,.029,5380,9145,.29,1.58,2.1)
   layer(.064,.197,.018,4538,4964,.114,6.9)
   layer(.102,.217,.015,1239,974,.066,9.72)
  }else if(name==='mirrorLand'){
   // A narrow scrape over a short heel impact. The 2.78 kHz partial
   // outlives the shorter metallic overtones as the tether falls away.
   air(.016,.193,.041,182,.18,3.1)
   layer(0,.14,.041,1426,10748,.56,.88)
   layer(.017,.134,.039,247,54,.185)
   layer(.02,.228,.037,8268,2920,.62,.77,1.94)
   layer(.029,.185,.028,10420,5350,.42,1.54,3.31)
   layer(.033,.14,.006,1814,480,.32,1.8)
   layer(.059,.137,.012,6157,6121,.26,14)
   layer(.047,.2,.02,4673,4588,.217,17)
   layer(.084,.19,.018,2324,2257,.027)
   layer(.11,.293,.012,3729,3697,.036)
   layer(.134,.222,.009,3086,3084,.016)
   layer(.134,.811,.017,2785,2781,.035,0,3.56)
   layer(.149,.475,.024,2791,2786,.011)
   for(let i=0;i<6;i++){
    const v=rand()
    layer(.092+v*.176,.007+.024*rand(),.0011,5790+4260*rand(),2330,.19*(1-.7*v),2.2)
   }
  }else if(name==='stoneDraw'){
   layer(0,.24,.18,1457,3571,.16,.83)
   air(.02,.221,.19,269,.032)
   glass(.141,1318,.024,.106)
  }else if(name==='fallingRock'){
   layer(0,.612,.176,5246,238,.39,1.07,1.8)
   layer(.046,.59,.25,1154,213,.41,1.27,1.65)
   air(0,.611,.174,86,.122,1.3)
   air(.054,.603,.42,147,.101,1.64)
   air(.138,.471,.16,525,.038,1.48)
   layer(.129,.436,.21,141,73,.042)
   for(let j=0;j<24;j++)layer(.087+.419*rand(),.043,.007,4400,930,.067,1.1)
  }else if(name==='rockHit'||name==='rockAfter'){
   // A hard fracture precedes the slower push of air and rolling debris.
   layer(0,.16,.002,3641,315,.62,.99)
   layer(0,.37,.002,141,29,.28,0,4)
   air(.002,.78,.017,134,.23,2.19)
   air(.018,1.28,.115,84,.167,1.95)
   air(.007,.526,.016,630,.119,2.07)
   air(.107,.931,.19,471,.045,2.48)
   layer(.011,.724,.052,1668,135,.64,.94,2.35)
   layer(.101,1.018,.167,203,43,1.04,1.12)
   for(let j=0;j<49;j++){
    const u=rand()**1.36,k=1-.94*u,t=.023+.942*u
    layer(t,.078+.173*rand(),.0028,374+2098*rand(),135,.22*k,.83,4)
    air(t,.066+rand()*.068,.004,210+rand()*198,.051*k)
   }
  }else if(name==='iceStep'){
   air(0,.16,.013,216,.096)
   layer(.016,.173,.042,3200,1215,.235,1.13)
   for(let i=0;i<12;i++)layer(.094*rand(),.037,.001,6374*rand()+1204,1138,.145,.83)
  }else if(name==='iceDraw'){
   layer(0,.239,.176,1470,5110,.214,.97)
   layer(.023,.204,.164,1754,2041,.014)
  }else if(name==='iceOpen'||name.startsWith('iceRipple')){
   const first=name==='iceOpen',i=first?0:+name.at(-1)
   const peak=first?.198:.128+.029*i
   layer(0,.589,peak,5520-i*442,2616,.29,.78,2.06)
   layer(0,.536,peak*.72,1204+i*431,3768,.243,.74,2.64)
   air(.01,.497,peak,78,.047)
   air(.029,.571,peak*.83,822,.016)
   for(let j=0;j<(first?22:64);j++){
    const u=rand(),t=.067+u*(.42+.064*i)
    layer(t,.01+.041*rand(),.001,5410+rand()*4610,1931,.225*(1-.37*u),1.26)
    layer(t,.034,.0015,1367+3842*rand(),1168,.022)
   }
   glass(peak+.155,first?2974:[3135,2794,3322][i],first?.042:.018,.683)
   glass(peak+.217,first?2638:2794,.014,.562)
   glass(.405+.024*i,1975,.009,.508)
  }else if(name==='iceClose'){
   layer(0,.29,.061,4282,7488,.17,.93)
   for(const [i,hz] of [1975,2637,2794,3136].entries())glass(i*.053,hz,.045,.85)
  }else if(name==='bowDraw'){
   layer(0,.239,.15,742,2680,.205,1.64)
   air(.031,.189,.122,497,.024)
   for(let i=0;i<9;i++)layer(.012+rand()*.145,.054,.009,469+rand()*760,381,.19,1.11)
  }else if(name==='skyBow'){
   layer(0,.19,.002,477,175,.079,0,4)
   layer(0,.23,.003,2338,236,.43,.6)
   air(.002,.38,.046,109,.149,2.27)
   air(.009,.302,.033,660,.064)
   layer(.024,.365,.071,445,91,.89,.68,2.39)
   layer(.017,.378,.095,1220,5681,.316,.81)
   for(let j=0;j<3;j++)layer(.055*j,.226,.068,2259+311*j,615,.205,2.43)
  }else if(name.startsWith('gust')){
   const i=+name.at(-1)
   layer(0,.12,.003,2410,328,.468,.69)
   air(0,.422,.018,132-i*15,.145)
   air(.014,.361,.049,719-i*63,.088)
   layer(.007,.411,.051,372,96,1.15,.84,2.38)
   layer(.018,.376,.073,1771,449,.423,.69)
   for(let j=0;j<10;j++){
    const t=.113*rand()
    layer(t,.044+rand()*.088,.0012,1122+2950*rand(),258,.416,.84)
   }
   if(i===2){
    layer(.039,.754,.102,351,51,1.34,.72)
    layer(.086,.602,.148,923,3071,.179,1.2)
    air(.013,.73,.076,93,.112)
    air(.048,.791,.116,447,.043)
    for(let j=0;j<23;j++){
     const v=rand()
     layer(.081+.547*v,.035+.056*rand(),.002,3440+2511*rand(),323,.283*(1-.84*v),1)
    }
   }
  }else if(name==='fireDraw'){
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
  const spacious=['wardRise','wardPop','crystalBreak','springHarp','waveBreak'].includes(name)||name==='mirrorLand'||name==='rockHit'||name==='gust2'||name.startsWith('ice')
  if(spacious){
   // Short, damped early reflections. Bound the tail to the buffer length.
   let v=0
   for(let j=1115;j<out.length;j++){
    const a=out[j-1115]*.17+(j>=1904?out[j-1904]*.122:0)+(j>=3021?out[j-3021]*.097:0)
    v+=.54*(a-v)
    out[j]+=v
   }
  }
  for(let j=0;j<out.length;j++)out[j]=Math.tanh(out[j]*1.7)*.88*Math.min(1,(out.length-j-1)/368)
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
 // Precompute one dry voice at a time after the player enables audio.
 // If a spell fires earlier, play() fills that cache entry synchronously.
 function warm(a){
  const queue=Object.keys(settings)
  function next(){
   if(a.state==='closed'||!queue.length)return
   if(window.requestIdleCallback)window.requestIdleCallback(fill,{timeout:350})
   else setTimeout(fill,46)
  }
  function fill(){
   if(a.state==='closed')return
   load(a,queue.shift());next()
  }
  next()
 }
 function play(m,name,pan,t,j){
  if(name==='step'&&phase==='fight'&&skills.some(s=>s.i.id==='G12'&&s.zones.some(z=>z.center===hero)))name='iceStep'
  if(name==='step'&&phase==='fight'&&skills.some(s=>(s.i.id==='G02'||s.i.id==='G05')&&s.zones.length))name='grassStep'
  if(!Object.hasOwn(settings,name))return false
  const a=m.a,src=a.createBufferSource(),gain=bus(a,m.effects,settings[name][1])
  src.buffer=load(a,name)
  src.playbackRate.value=name==='springHarp'?1:1+j*.036
  const stereo=a.createStereoPanner?.()
  if(stereo){stereo.pan.value=pan;src.connect(stereo);stereo.connect(gain)}
  else src.connect(gain)
  src.onended=()=>{src.disconnect();stereo?.disconnect();gain.disconnect()}
  const delay=name.startsWith('zap')?Math.min(4,+name.slice(3))*.026:0
  src.start(t+delay)
  return true
 }
 return {play,draw,release,warm}
})()
