'use strict'
// Everything below uses the browser's private audio graph. No device volume changes.
let mixer=null
const arrangements=['camp','battle','boss','clear']
function bus(a,destination,value){
 const n=a.createGain();n.gain.value=value;n.connect(destination);return n
}
function glide(param,v,t=.042){
 if(!mixer)return
 const now=mixer.a.currentTime
 param.cancelScheduledValues(now);param.setTargetAtTime(v,now,t)
}
function initSound(){
 if(window.farbound?.waiting||!prefs.audio)return
 const AC=window.AudioContext||window.webkitAudioContext
 if(!AC)return
 if(!mixer)try{
  const a=window.farbound?.context||new AC({latencyHint:'interactive'})
  const limiter=a.createDynamicsCompressor()
  limiter.threshold.value=-10;limiter.knee.value=13;limiter.ratio.value=4
  limiter.attack.value=.004;limiter.release.value=.155;limiter.connect(a.destination)
  const master=bus(a,limiter,.86),music=bus(a,master,0),effects=bus(a,master,0),ambience=bus(a,master,0)
  const noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate),samples=noise.getChannelData(0)
  for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1
  mixer={a,master,music,effects,ambience,noise,pending:new Map(),clips:{},playing:{},offsets:{},last:{},loadErrors:[],active:''}
  // The two outer channels are modulated independently. The centre
  // channel is steered toward the nearest bank or waterfall.
  mixer.wind=[]
  mixer.mist=bus(a,ambience,0)
  const wash=a.createBufferSource(),filter=a.createBiquadFilter()
  wash.buffer=noise;wash.loop=true;wash.playbackRate.value=.612
  filter.type='lowpass';filter.frequency.value=830;filter.Q.value=.448
  mixer.fallPan=a.createStereoPanner?.()
  wash.connect(filter)
  if(mixer.fallPan){filter.connect(mixer.fallPan);mixer.fallPan.connect(mixer.mist)}
  else filter.connect(mixer.mist)
  wash.start()
  mixer.soundNext=0
  mixer.rain=bus(a,ambience,0)
  for(const [rate,freq,pan] of [[.743,740,-.63],[1.215,3180,.57]]){
   const src=a.createBufferSource(),band=a.createBiquadFilter()
   band.type='bandpass';band.frequency.value=freq;band.Q.value=.86
   src.loop=true;src.buffer=noise;src.playbackRate.value=rate;src.connect(band)
   const side=a.createStereoPanner?.()
   if(side){side.pan.value=pan;band.connect(side);side.connect(mixer.rain)}
   else band.connect(mixer.rain)
   mixer.wind.push(band);src.start(a.currentTime,rate)
  }
  for(const id of Object.keys(window.soundBank))if(!arrangements.includes(id)&&id!=='brook')decodeClip(id)
  mixSound()
  SpellSound.warm(a)
 }catch{return}
 if(mixer.a.state!=='running')mixer.a.resume().catch(()=>{})
}
document.addEventListener('pointerdown',initSound,{capture:true})
document.addEventListener('keydown',initSound,{capture:true})
function decodeClip(id){
 const m=mixer
 if(m.pending.has(id))return m.pending.get(id)
 const promise=Promise.resolve().then(()=>{
  const source=window.soundBank[id]||window.realmMusic?.[id]
  if(source?.startsWith('assets/')){
   return fetch(source,{mode:'same-origin',credentials:'omit'}).then(r=>{
    if(!r.ok)throw Error('music '+r.status)
    return r.arrayBuffer()
   }).then(bytes=>m.a.decodeAudioData(bytes))
  }
  const str=atob(source),bytes=new Uint8Array(str.length)
  for(let j=0;j<bytes.length;j++)bytes[j]=str.charCodeAt(j)
  return m.a.decodeAudioData(bytes.buffer)
 }).then(buffer=>m.clips[id]=buffer).catch(()=>{
  if(!m.loadErrors.includes(id))m.loadErrors.push(id)
  // Never stall controls on a missing song. Retry only at a mix boundary.
  if(window.soundBank[id]?.startsWith('assets/')||window.realmMusic?.[id]?.startsWith('assets/')){
   setTimeout(()=>{if(m.pending.get(id)===promise)m.pending.delete(id)},12000)
  }
 })
 m.pending.set(id,promise);return promise
}
function musicLayer(id,level){
 const m=mixer,old=m.playing[id]
 if(old){
  if(level){
   glide(old.vol.gain,level,.22);return
  }
  const t=m.a.currentTime
  glide(old.vol.gain,0,.135);old.src.stop(t+.82)
  m.offsets[id]=(t-old.start+old.offset+.12)%old.src.buffer.duration
  delete m.playing[id]
  return
 }
 if(!level||!prefs.audio||document.hidden)return
 const clip=m.clips[id]
 if(!clip){
  if(!m.pending.has(id))decodeClip(id).then(buffer=>{if(buffer)mixSound()})
  return
 }
 const a=m.a,vol=bus(a,id==='brook'?m.ambience:m.music,0)
 const src=a.createBufferSource()
 src.loop=id!=='clear';src.buffer=clip;src.connect(vol)
 const offset=id==='clear'?0:m.offsets[id]||0
 src.start(a.currentTime,offset)
 src.onended=()=>{
  src.disconnect();vol.disconnect()
  if(id==='clear'&&m.playing[id]?.src===src){
   delete m.playing[id];m.clearDone=true;mixSound()
  }
 }
 m.playing[id]={src,vol,offset,start:a.currentTime}
 glide(vol.gain,level,.17)
}
function mixSound(){
 const m=mixer
 if(!m)return
 if(document.hidden||!prefs.audio){
  if(m.a.state==='running')m.a.suspend().catch(()=>{})
  return
 }
 if(m.a.state==='suspended')m.a.resume().catch(()=>{})
 const fighting=phase==='fight'&&(!!trial||leg.danger),paused=!!modal,lose=phase==='lose'
 if(phase!=='victory'&&window.Ferry?.music?.name!=='clear')m.clearDone=false
 const role=phase==='victory'&&!m.clearDone?'clear':fighting?(leg.isBoss?'boss':'battle'):'camp'
 const guest=window.Ferry?.music
 const ch=guest?guest.ch:atHome()?0:terrain?.chapter||0
 const song=guest?guest.name==='clear'&&m.clearDone?'camp':guest.name:atHome()?'town':ch&&role!=='clear'?'realm'+ch+'_'+role:role
 const level=(guest?guest.quiet:paused)?.4:lose?.22:1
 glide(m.master.gain,.82)
 glide(m.music.gain,bound(prefs.music,0,1)*level*.78,.14)
 glide(m.effects.gain,bound(prefs.effects,0,1))
 glide(m.ambience.gain,bound(prefs.ambience,0,1)*(paused?.16:fighting?.15:.4))
 if(m.realm!==ch){
  m.realm=ch;m.soundNext=0
  ;[0,1].forEach(j=>glide(m.wind[j].frequency,[ [795,2600],[380,1544],[240,1806],[264,1135],[548,2283] ][ch][j],.32))
 }
 // Keep the previous phrase audible until the new buffer is decoded.
 if(!m.pending.has(song))decodeClip(song).then(buffer=>{if(buffer)mixSound()})
 if(m.clips[song]){
  for(const id in m.playing)if(id!=='brook'&&id!==song)musicLayer(id,0)
  musicLayer(song,1);m.active=song
 }
 musicLayer('brook',ch===0?.84:ch===1?.37:ch===2?.23:0)
 fieldSound(true)
 // Keep the compressed sources in the HTML or HTTP cache. Release PCM of completed
 // chapters and never cut off a release envelope still playing on a bus.
 for(const id in m.clips)if((id.startsWith('realm')&&!id.startsWith('realm'+ch+'_')||ch&&['camp','battle','boss'].includes(id))&&!m.playing[id]&&id!==song){
  delete m.clips[id];m.pending.delete(id)
 }
}
function spatial(id,vol,semitones,delay,pan,time){
 const m=mixer,a=m.a
 if(!m.clips[id]||time<a.currentTime-.24||!prefs.audio||document.hidden)return
 const src=a.createBufferSource();src.buffer=m.clips[id]
 src.playbackRate.value=2**(semitones/12)
 const gain=bus(a,m.effects,vol)
 const stereo=a.createStereoPanner?.()
 if(stereo){stereo.pan.value=pan;src.connect(stereo);stereo.connect(gain)}
 else src.connect(gain)
 src.onended=()=>{src.disconnect();stereo?.disconnect();gain.disconnect()}
 src.start(Math.max(a.currentTime,time+delay))
}
function swish(d,from,to,vol,pan,q=.76,del=0){
 const m=mixer,a=m.a,t=a.currentTime+del
 const src=a.createBufferSource();src.buffer=m.noise
 const band=a.createBiquadFilter(),gain=bus(a,m.effects,0)
 band.type='bandpass';band.Q.value=q
 band.frequency.setValueAtTime(from,t);band.frequency.exponentialRampToValueAtTime(to,t+d)
 gain.gain.setValueAtTime(.0001,t)
 gain.gain.exponentialRampToValueAtTime(vol,t+Math.min(.075,d*.32))
 gain.gain.exponentialRampToValueAtTime(.0001,t+d)
 src.connect(band)
 const stereo=a.createStereoPanner?.()
 if(stereo){stereo.pan.value=pan;band.connect(stereo);stereo.connect(gain)}
 else band.connect(gain)
 src.onended=()=>{src.disconnect();band.disconnect();stereo?.disconnect();gain.disconnect()}
 src.start(t,Math.random()*.45);src.stop(t+d+.015)
}
function sound(type,x){
 window.Ferry?.cue(type)
 const m=mixer
 if(!prefs.audio||!m||document.hidden||!prefs.effects)return
 const a=m.a,t=a.currentTime
 const min=type.startsWith('impact-')?.066:{chip:.11,plip:.14,hit:.055,hover:.07,tap:.043,drop:.062,step:.135,coin:.07,skill:.16,path:.22,eruption:.16,shatter:.16,turn:.14,hurt:.12,cast:.11}[type]||.028
 if(t-(m.last[type]??-1)<min)return
 m.last[type]=t
 const center=hero?.x??600
 const pan=x==null?0:bound((x-center)/Math.max(260,(world3D?.width||21)*METRE*(narrow?.32:.57)),-.65,.65),j=Math.random()*2-1
 if(SpellSound.play(m,type,pan,t,j))return
 const play=(id,v=.3,key=0,d=0)=>{
  if(m.clips[id])spatial(id,v,key,d,pan,t)
  else decodeClip(id).then(()=>spatial(id,v,key,d,pan,t))
 }
 const chord=(id,notes,vol=.26,s=.067)=>notes.forEach((note,k)=>play(id,vol,note,k*s))
 const air=(duration,from,to,vol,q,d)=>swish(duration,from,to,vol,pan,q,d)
 // A five-note call. The letters use the same harp in different
 // registers, so the last answer is made of the five places you visited.
 if(type.startsWith('letter18')){
  const n=+type.slice(8),scale=[0,4,7,9,12]
  if(!(n in scale))return
  if(n===0)air(.24,510,2900,.112,1.86,0)
  if(n===1){play('wood',.13,3);air(.39,2380,431,.092,1.06,.059)}
  if(n===2)play('chime',.174,4)
  if(n===3){air(.24,370,1583,.139,.93,0);play('wood',.13,-2)}
  if(n===4)play('metal',.132,1)
  chord('harp',[-5,scale[n]],.28,.128)
  play('tinkle',.129,scale[n]-12,.158)
  return
 }
 if(type.startsWith('pond')){
  const scale=[0,4,7,9,12],n=Number(type[4])
  if(!(n in scale))return
  play('harp',.39,scale[n])
  play('wood',.101,scale[n]-6)
  play('tinkle',.168,scale[n]-.7,.023)
  if(type[5]==='!')for(let i=0;i<5;i++)play('harp',.206,scale[i]+7,.31+i*.121)
  return
 }
 if(type==='pinwheel'){
  air(.72,389,2711,.19,1.14,0)
  chord('tinkle',[-1,2,4,7,9,12],.159,.092)
  return
 }
 if(type==='wake18'){
  play('metal',.203,3);play('chime',.36,8,.057)
  play('metal',.166,-1,.4);play('chime',.26,4,.417)
  air(1.123,2124,316,.255,.527,.738)
  play('harp',.263,-12,1.149);play('harp',.289,-5,1.531)
  return
 }
 if(type==='orange'){
  air(.381,460,2800,.169,1.11,0);play('wood',.136,9,.051)
  play('wood',.234,1,.624);play('harp',.194,7,.731);play('tinkle',.129,10,.813)
  return
 }
 if(type==='oven'){
  play('wood',.272,5);play('wood',.238,7,.197)
  chord('harp',[0,4,7],.178,.155);play('chime',.099,7,.33)
  return
 }
 if(type==='postmark'){
  air(.19,3100,370,.155,1,.033);play('wood',.234,-3)
  chord('tinkle',[7,4,0],.199,.071);return
 }
 if(type==='rescue18'){
  play('magic',.208,0);chord('harp',[0,7,12],.324,.075);return
 }
 if(type==='lettersHome'){
  chord('harp',[0,4,7,9,12],.345,.167)
  chord('tinkle',[-12,-8,-5,-3,0],.153,.167)
  play('harp',.31,-12,.668);return
 }
 if(type==='keepsake'){chord('harp',[0,4,7,12,16],.46,.089);chord('tinkle',[12,19,17,16,19],.17,.115);play('magic',.3,1,.4);return}
 if(type==='gateBell'){play('metal',.14,-3);chord('tinkle',[-5,2,7],.23,.103);return}
 if(type==='gateLift'){play('wood',.24,-8);play('wood',.18,-4,.093);play('metal',.12,3,.196);return}
 if(type==='built'){play('wood',.3,-4);play('wood',.2,2,.09);chord('tinkle',[0,7,12],.18,.12);return}
 if(type==='vault11'){chord('magic',[-5,0,4],.16,.10);play('tinkle',.23,7,.32);return}
 if(type==='myth11'){air(.25,450,2200,.12,1,0);chord('tinkle',[0,7,11,14],.18,.08);return}
 if(type==='resonance'){chord('tinkle',[0,4,7],.15,.06);return}
 if(type==='evade'){play('metal',.18,7);play('magic',.12,10,.063);return}
 if(type==='stagger'){play('metal',.38,-5);play('wood',.31,-3,.033);play('magic',.13,6,.12);return}
 if(type.startsWith('impact-')){
  const heavy=type.endsWith('-strong'),key=heavy?-3.8:2
  const kind=type.split('-')[1],gain=heavy?1.18:.91
  play('low',.35*gain,key+j*1.15)
  play('clap',.185*gain,key-11+j,.007)
  if(kind==='weight'){play('wood',.265,key-6+j);play('bump',.217,key-9,.018)}
  if(kind==='guard'){play('snap',.158,key-6+j);play('metal',.12,key+4,.018)}
  if(kind==='string'){play('wood',.226,key+j);play('plunk',.17,key+4,.022)}
  if(kind==='crystal'){play('tinkle',.125,key+5,.012);play('magic',.108,key-6,.021)}
  if(kind==='edge'){play('snap',.207,key+5+j);air(.128,4800,2400,.21,2.1)}
  if(heavy){play('thump',.207,key-1,.027);air(.21,1050,121,.17,.94,.022)}
  return
 }
 if(type.startsWith('gate')){
  const key=[0,2,4,7,9,12][Number(type[4])]||0
  play('harp',.55,key);play('tinkle',.26,key+7,.05)
  return
 }
 switch(type){
  case 'unlock':
   play('tinkle',.23,8);air(.31,1270,4250,.16,1.9)
   play('metal',.22,9,.36);play('snap',.35,0,.448);play('wood',.27,3,.51)
   ;[0,4,7,12].forEach((k,i)=>play('harp',.35,k,.52+i*.056))
   play('tinkle',.42,12,.781);break
  case 'focus':chord('harp',[7,12],.14,.057);break
  case 'trait':chord('chime',[0,7,12],.205,.045);break
  case 'release-buckler':case 'G13':play('metal',.25,8);air(.32,4240,480,.28,1.3);break
  case 'release-longbow':case 'G22':air(.31,5200,503,.28,2);play('plunk',.42,-4+j);play('tinkle',.11,7,.07);break
  case 'release-shortbow':case 'G24':play('plunk',.24,3+j);play('plunk',.18,7+j,.085);air(.24,3100,850,.2,1.7);break
  case 'release-crossbow':play('wood',.38,-8);play('snap',.33,-3,.04);air(.3,1636,171,.39,.85);break
  case 'release-wand':case 'G19':chord('tinkle',[5,10,14],.17,.045);air(.27,940,4640,.26,1.7);break
  case 'release-orb':case 'G20':air(.23,5540,1200,.24,3.4);play('magic',.19,5);break
  case 'release-codex':case 'G14':chord('harp',[0,4,11,12],.28,.053);air(.45,1270,3542,.22,1.7);break
  case 'release-stars':case 'G25':play('metal',.2,11);air(.21,7027,1975,.24,1.8);break
  case 'G15':case 'G18':play('snap',.27,4);air(.49,2381,3103,.29,1.4);break
  case 'G16':case 'G17':play('low',.47,-4);play('thump',.44,-3,.14);air(.43,535,70,.52,.6);break
  case 'G21':case 'G27':chord('tinkle',[0,7,12,16],.21,.025);air(.34,3880,534,.39,2.1);break
  case 'G23':case 'G26':play('snap',.24,2);air(.56,1848,772,.31,1.2);break
  case 'buzz':play('chime',.2,0);play('chime',.21,5,.19);air(.41,566,1181,.11,5);break
  case 'nectar':play('bongo',.36,5);air(.17,1381,587,.12,4);break
  case 'returnBee':chord('tinkle',[0,7,16],.34,.05);air(.24,1718,4275,.24,3);break
  case 'moon':air(.36,2200,4510,.2,1.1);play('tinkle',.15,2+j);break
  case 'fold':air(.28,5260,390,.44,1.1);chord('harp',[12,7,0],.35,.052);break
  case 'glacial':chord('tinkle',[3,10,15],.44,.112);air(.95,1250,3440,.28,1.3);break
  case 'pulseAlert':play('low',.58,-7);play('low',.53,2,.22);air(1.11,875,144,.23);break
  case 'shatter':play('metal',.29,6);play('snap',.45,3);air(.49,4620,710,.49);break
  case 'eruption':play('thump',.6,-6);air(.43,495,113,.7,.58);break
  case 'charged':chord('harp',[0,7,12,14,19],.3,.07);play('tinkle',.18,10,.1);break
  case 'ray':air(.26,3830,1350,.19,1);play('plunk',.135,10+j);break
  case 'hover':play('chime',.075,7);break
  case 'tap':play('wood',.16,3+j);break
  case 'pick':play('plunk',.37,5);break
  case 'drop':play('bump',.28,-1);play('chime',.24,4,.025);break
  case 'wait':play('bongo',.15,-4);break
  case 'bag':air(.22,550,3150,.17);play('snap',.12,-6,.07);chord('chime',[0,7],.23,.068);break
  case 'socket':chord('harp',[0,7,14],.37);play('tinkle',.16,4,.09);break
  case 'forge':play('metal',.26,1);chord('harp',[0,4,7,12],.42);play('magic',.16,3,.12);break
  case 'relic':play('tinkle',.17,-3);chord('harp',[4,11],.26,.074);break
  case 'relicGold':play('magic',.19,2);chord('tinkle',[-3,4,9,13],.22,.064);break
  case 'castRelic':play('magic',.29,-4);chord('harp',[-5,0,4,7,11,14],.31,.105);play('tinkle',.23,8,.66);break
  case 'coin':chord('tinkle',[-5,2],.17,.055);break
  case 'start':air(.4,460,2450,.22);play('low',.5);chord('harp',[-5,0,4,7],.35,.054);break
  case 'win':chord('harp',[0,4,7,12,16],.46,.089);play('magic',.3);break
  case 'lose':play('thump',.44,-4);chord('pluck',[12,10,7,0],.47,.218);break
  case 'plip':{
   // A brief rising bubble pitch, with two tiny droplets answering it.
   for(const [delay,base,g] of [[0,560,.081],[.072,970,.032],[.118,760,.021]]){
    const note=a.createOscillator(),gain=bus(a,m.effects,0),at=t+delay
    note.frequency.setValueAtTime(base*(1+j*.066),at);note.frequency.exponentialRampToValueAtTime(base*2.16,at+.067)
    gain.gain.setValueAtTime(.00001,at);gain.gain.exponentialRampToValueAtTime(g,at+.007);gain.gain.exponentialRampToValueAtTime(.00001,at+.08)
    const stereo=a.createStereoPanner?.()
    if(stereo){stereo.pan.value=pan;note.connect(stereo);stereo.connect(gain)}else note.connect(gain)
    note.onended=()=>{note.disconnect();stereo?.disconnect();gain.disconnect()}
    note.start(at);note.stop(at+.094)
   }
   air(.27,4400,1500,.096);break
  }
  case 'leaf':air(.17,1600,5800,.055);break
  case 'step':{
   const q=toMetres(hero),a=Atlas.index(q.x,q.z),s=terrain.samples
   const wood=s.deck[a]>-80&&terrain.bridges.some(b=>b.style==='timber'&&Math.hypot(q.x-b.x,q.z-b.z)<b.length*.64+1)||terrain.chapter===1&&s.stone[a]<0
   if(wood){play('wood',.17,-11+j);play('bump',.122,-7+j)}
   else if(terrain.chapter===3){play('sand',.24,-15+j);play('snap',.04,-8+j,.024)}
   else if(s.stone[a]<0){play('bump',.136,-2+j);play('wood',.083,1+j,.017)}
   else{play('sand',.15,-9+j);play('bump',.071,-6+j)}
   break
  }
  case 'slash':case 'reverse':case 'thrust':
   air(.22+j*.03,type==='reverse'?1350:2750,235,.62,1.08)
   play('snap',.18,-10+j,.042);break
  case 'heavy':case 'crash':
   air(.35,2340,95,.57,.84);play('thump',.65,-2+j);play('clap',.27,-9,.057);break
  case 'spin':air(.31,336,3220,.29,1);air(.28,3120,170,.42,1,.07);break
  case 'chip':play('plunk',.154,9+j);break
  case 'topple':play('thump',.48,-8,.054);chord('tinkle',[0,7,16],.16,.069);break
  case 'hit':play('low',.38,5+j*2);play('clap',.26,-11+j);play('wood',.13,-7+j);break
  case 'hurt':play('thump',.5,-2);play('bongo',.48,-7);air(.2,1540,135,.27);break
  case 'guard':play('metal',.28,-6);play('bump',.27,-4);break
  case 'parry':play('metal',.46,3);chord('tinkle',[-5,2,7],.19,.044);break
  case 'dash':air(.28,510,2950,.42,.72);play('sand',.2,-12);break
  case 'leap':air(.45,302,3700,.43,2.1);play('pluck',.33,2);break
  case 'turn':air(.18,3750,620,.12,3.2);play('chime',.16,7);break
  case 'path':case 'skill':play('magic',.17,5);chord('harp',[4,7,11],.3);break
  case 'cast':air(.16,625,2350,.21,4);play('chime',.17,-5);break
  case 'G01':case 'G02':air(.41,1811,111,.58,.5);play('thump',.39,2);break
  case 'G03':case 'G12':air(.4,6478,1560,.27,2.4);chord('tinkle',[4,12,16],.19,.051);break
  case 'G04':for(let i=0;i<3;i++)air(.11,6200,214,.47+i*.07,.95,i*.048);play('clap',.3,-5);break
  case 'G05':case 'G11':air(.45,170,2900,.35,1);air(.38,1410,341,.37,.8,.15);break
  case 'G06':air(.55,4200,500,.51,2);play('magic',.19,-7);break
  case 'G07':case 'G08':chord('harp',[0,4,7,11,12],.34);play('tinkle',.22,0,.11);break
  case 'G09':case 'G10':chord('plunk',[0,5,9,12],.42);play('magic',.13,-3);break
  case 'alert':play('bongo',.32,-4);play('low',.25,-4,.1);break
 }
}
function fieldSound(force=false){
 const m=mixer
 if(!m||!prefs.audio||document.hidden||!terrain||!hero||m.a.state!=='running')return
 const now=m.a.currentTime
 if(!force&&m.soundNext>now)return
 m.soundNext=now+.159
 const ch=atHome()?0:terrain.chapter,x=atHome()?Town.where.x:hero.x/METRE,z=atHome()?Town.where.z:hero.y/METRE
 const roll=.5+.5*Math.sin(now*(ch===1?1.057:.48)+.8*Math.sin(now*.247))
 const w=(atHome()?Town.map.s:terrain).samples.water,level=(u,v)=>bound(1-Atlas.sample(w,u,v)/8,0,1)
 let pan=0,near=0
 for(const [dx,dz] of [[-4,0],[4,0],[0,2],[0,-3]]){
  const v=level(x+dx,z+dz)
  pan+=dx*v*.118;near=Math.max(near,v)
 }
 let falls=0
 for(const [u,v,k] of atHome()?[[CityMap.source.x,CityMap.source.z,-.58]]:terrain.book.falls){
  const f=bound(1-Math.hypot(u-x,v-z)/(k*2.9+8),0,1)
  if(f>falls){falls=f;pan=(u-x)*.073}
 }
 if(m.fallPan)glide(m.fallPan.pan,bound(pan,-.78,.78),.23)
 const sea=ch===1?(.21+roll*.53):.184
 glide(m.mist.gain,ch===4?.023:near*sea+falls*falls*(atHome()?.64:1.29),.22)
 const air=[.046,.158,.09,.264,.136][ch]
 glide(m.rain.gain,air*(.48+roll*.91),.32)
}
