'use strict'
// Shared by the game, the lightweight guest and Studio. Each name resolves to
// an actual stereo Sound performance. Variations are separate physical takes.
const Foley=(()=>{
 const files=/*FOLEY_FILES*/{}
 const cues=Object.create(null)
 const surface={grass:'grass1 grass2 grass3 grass4',wood:'plank1 plank2 plank3 plank4',
  stone:'stone1 stone2 stone3',grit:'gravel1 gravel2 gravel3 gravel4',snow:'snow1 snow2 snow3 snow4'}
 const environments=['meadow','coast','woods','frostair','summit']
 const beds=[...environments,'harbor','stream','falls']
 const source=id=>files[id]||'foley/'+id+'.mp3'
 const add=(events,clips,gain=.45,gap=65,priority=2)=>{
  const samples=clips.split(' ')
  for(const event of events.split(' ')){
   if(cues[event])throw Error('Duplicate Foley event '+event)
   cues[event]={samples,gain,gap,priority}
  }
 }
 // Handles and bindings
 add('hover','tick',.14,120,0)
 add('tap','tap',.27,48,1)
 add('wait','jug',.2,180,1)
 add('pick','pick',.36)
 add('drop','place',.32)
 add('turn','turn',.26)
 add('bag','bag',.32,150)
 add('path','map',.3,230)
 add('focus','page',.25)
 add('socket','gem gem-b',.39,120)
 add('forge','smith',.48,180)
 add('relic','jewel',.41)
 add('relicGold','treasure',.48)
 add('castRelic myth11','relic',.53)
 add('coin','coin',.26,100,1)
 add('unlock','chest',.49)
 add('vault11','lock',.42)
 add('built','build',.52)
 add('trait charged','shine',.35,240)
 add('start','open',.41,200,3)
 add('win','treasure',.52,360,4)
 add('lose','down',.53,360,4)
 // Places, letters and encounters
 add('pinwheel','flourish',.37,140)
 add('orange','brush',.32)
 add('oven','close',.43)
 add('gateBell','bell',.45,200,3)
 add('gateLift','grind',.45,200,3)
 add('wake18','surge',.48,210)
 // Port sounds also travel to the guest through the named cue channel.
 add('tide-wave','surge splash',.58,320,3)
 add('tide-slam','slam',.69,150,3)
 add('tide-bell','bell',.67,440,4)
 add('tide-rope','draw notch',.49,120,2)
 add('tide-snap','break',.49,145,3)
 add('tide-rush','gust whirl',.42,180)
 add('tide-crack','crack-b crack-c',.38,140)
 add('tide-tap','knock',.24,126,1)
 add('plip','bounce bounce-b bubble',.34,135)
 add('leaf','leaf leaves',.21,145,0)
 add('buzz','bee',.29,290)
 add('nectar','poppy',.31)
 add('returnBee','flap',.4)
 add('postmark','stamp',.45)
 add('rescue18','flourish',.47)
 add('lettersHome','smallbell',.55,270,4)
 add('keepsake','relic',.55,270,4)
 add('resonance','jewel',.35)
 for(const [i,sample] of ['jug','bamboo','clay','latch','key','gate'].entries())add('gate'+i,sample,.39)
 for(const [i,sample] of ['flap','burble','book','frost-b','shine'].entries()){
  add('letter18'+i,sample,.38,50,3)
  add('pond'+i+' pond'+i+'!','water-key'+(i+1),.51,55,3)
 }
 // Movement and the sound of each surface
 for(const [id,samples] of Object.entries(surface))add('step-'+id,samples,.21,123,0)
 add('grassStep',surface.grass,.18,124,0)
 add('dash','roll roll-b',.45,110)
 add('evade','dash',.43,150)
 add('leap','jump',.42,150)
 add('snap','crack crack-b',.31)
 add('slash reverse thrust release-sword release-daggers','slice1 slice2 slice3',.35,62)
 add('heavy release-axe','weight',.51)
 add('release-maul','slam',.51)
 add('release-fist','punch',.43)
 add('release-lance','cut',.41)
 add('release-crescent spin','spin',.42)
 add('crash','crush',.52,141)
 add('shatter','shatter',.4,174)
 add('topple','fall',.36,120)
 add('hit','hit1 hit2 hit3',.37)
 add('chip','knock',.22,120,0)
 add('hurt','hurt',.59,130,3)
 add('guard','block',.43,103)
 add('parry','parry',.54,110,3)
 add('stagger','shield',.51,163,3)
 add('alert','warning',.45,370,3)
 add('pulseAlert','alarm',.54,580,3)
 for(const [kind,normal,strong] of [
  ['edge','hit1 hit2 hit3','crack-c'],['string','target thwack','heavy'],['guard','shield block','parry'],
  ['weight','punch slam','crush'],['crystal','frost frost-c','break']
 ]){
  add('impact-'+kind,normal,.36,76)
  add('impact-'+kind+'-strong',strong,.51,96,3)
 }
 // Spell gestures follow the same contact markers as the models.
 add('cast','light',.26,116)
 add('skill','gem gem-b',.32,180)
 add('G01 fireCast','flame',.47)
 add('fireDraw','spark',.26)
 add('fireHit','kindle',.44,138)
 add('fireWall hearth1','blaze',.28,229)
 add('G02 hearth0','burn',.38,154)
 add('emberDraw','flint',.27)
 add('hearth2','flicker',.31,216)
 add('hearth3 ash','embers',.27,233)
 add('G03 shardCast','freeze',.4)
 add('shardDraw','frost-c',.27)
 add('crystalBreak','break',.4,160)
 add('crystalChip','frost-b',.26,160)
 add('G04 arcCast','crack',.45)
 add('arcDraw','flint',.26)
 for(const [i,s] of ['crack-b','crack-c','crack','flint','spark'].entries())add('zap'+i,s,.4-i*.034,123)
 add('G05 whirl0','wind',.4)
 add('windDraw','breeze',.28)
 add('whirl1','whirl',.34)
 add('whirl2','gust',.34)
 add('whirlStop','brush',.28)
 add('G06 rockHit','rubble',.58,175,3)
 add('stoneDraw','chips',.32)
 add('fallingRock','rumble',.42)
 add('rockAfter','gravel',.33,180)
 add('G07 wardRise','shine',.37,190)
 add('wardDraw','latch',.24)
 add('wardTap','gem gem-b',.32,107)
 add('wardPop','ice',.43,145)
 add('G08 springHarp','springs',.42)
 add('springDraw','bloom',.29)
 add('G09','flap',.38)
 add('G10','grind',.39)
 add('G11 waveBreak','surge splash',.45,240)
 add('tideDraw','burble',.29)
 add('waveEcho','spray',.3,165)
 add('G12 iceOpen glacial','ice',.38,210)
 add('iceDraw','freeze',.28)
 add('iceStep','snow1 snow2 snow3',.22,137)
 add('iceRipple0','frost',.35)
 add('iceRipple1','frost-b',.32)
 add('iceRipple2','frost-c',.31)
 add('iceClose','break',.36,180)
 add('G13 release-buckler','draw',.39)
 add('G14 release-codex','book',.4)
 add('G15','block',.44)
 add('G16','slam',.45)
 add('G17','crush',.5)
 add('G18','spin',.47)
 add('G19 release-wand','veil',.35)
 add('G20 release-orb','bubble',.39)
 add('G21','thunder',.41,265)
 add('G22 release-longbow','string string-b',.4)
 add('G23','arrow arrow-b',.4)
 add('G24 release-shortbow','bow',.4)
 add('release-crossbow','bolt bolt-b',.4)
 add('bowDraw','notch',.27)
 add('skyBow','string-b',.46)
 add('gust0','arrow',.33)
 add('gust1','arrow-b',.33)
 add('gust2','air',.44)
 add('G25 release-stars','cut',.36)
 add('G26','breeze',.39)
 add('G27 mirrorLand','light',.43)
 add('mirrorDraw','fold',.31)
 add('mirrorSlip','air',.34)
 add('mirrorEcho','whirl',.26)
 add('ray','arrow-b',.29)
 add('moon','drip drip-b',.29)
 add('fold','fold',.34)
 add('eruption','thunder',.48,270)
 add('cover-slime','bounce',.43)
 add('cover-knight','satchel',.38)
 add('cover-start','smallbell',.37)
 add('cover-audio','tap',.37)
 // Keep native elements made during the user's start gesture. The online
 // build loads the world later, so the cover hands over its unused voices.
 const shelf=typeof window==='undefined'?[]:window.farbound?.shelf||[]
 function prepare(n=24){
  if(typeof Audio!=='function')return
  while(shelf.length<n)shelf.push(new Audio())
 }
 function take(){return shelf.pop()||new Audio()}
 function release(a,short=false){
  a.onplaying=a.onpause=a.onerror=a.onended=null
  a.pause();a.loop=false
  // A short clip can be reused as-is. A forced load() on every eviction
  // makes WebKit stall while it tears down the previous decoder.
  if(!short&&a.removeAttribute){a.removeAttribute('src');a.load()}
  if(shelf.length<24)shelf.push(a)
 }
 // Native media playback only. No oscillator, generated buffer or transposition.
 function pool(limit=10,onError=()=>{}){
  const active=new Set(),idle=new Map(),until=Object.create(null),next=Object.create(null)
  let level=1,last=-1,serial=0
  const stats={blocked:0,late:0,busy:0}
  function giveBack(v,retire=false){
   if(!active.delete(v))return
   const a=v.player
   a.onended=a.onerror=a.onplaying=null
   a.pause()
   if(a.error||retire){release(a);return}
   const earlier=idle.get(v.key)
   if(earlier)release(earlier,true)
   idle.delete(v.key)
   idle.set(v.key,a)
   if(idle.size>limit){
    const key=idle.keys().next().value
    release(idle.get(key),true);idle.delete(key)
   }
  }
  function volume(v){
   v.player.volume=Math.min(1,v.gain*level)
   v.player.muted=level===0
  }
  function play(id,scale=1){
   const cue=cues[id]
   if(!cue||document.hidden||level<=0)return
   const now=performance.now()
   if(now<until[id])return
   const {samples,gain,gap,priority}=cue
   const index=next[id]||0,key=samples[index],stamp=++serial
   if(now-last<28&&priority===0)return
   if(active.size>=limit){
    const oldest=[...active].sort((a,b)=>a.priority-b.priority||a.stamp-b.stamp)[0]
    if(oldest.priority>priority){stats.busy++;return}
    giveBack(oldest)
   }
   until[id]=now+gap;last=now
   next[id]=(index+1)%samples.length
   // During a fresh gesture a new player can open the clip directly. Keep
   // the prepared voices available for attacks and music between gestures.
   const cached=idle.get(key)
   const fresh=!cached&&typeof navigator!=='undefined'&&navigator.userActivation?.isActive
   const player=cached||(fresh?new Audio(source(key)):take())
   idle.delete(key)
   const v={player,key,id,gain:gain*scale/(1+.10*active.size),priority,stamp}
   active.add(v)
   volume(v)
   player.onended=()=>giveBack(v)
   player.onerror=()=>{if(active.has(v)){onError(key);giveBack(v)}}
   player.onplaying=()=>{
    if(active.has(v)&&performance.now()-now>480&&priority<3){stats.late++;giveBack(v)}
   }
   try{
    if(!cached&&!fresh)player.src=source(key)
    if(cached&&player.currentTime&&!player.ended)player.currentTime=0
    player.play().catch(e=>{
     if(!active.has(v))return
     if(e.name==='NotAllowedError')stats.blocked++
     else if(e.name!=='AbortError')onError(key)
     giveBack(v,true)
    })
   }catch{onError(key);giveBack(v)}
   return key
  }
  function stop(prefix=''){
   for(const v of active)if(v.id.startsWith(prefix))giveBack(v)
  }
  function set(value){level=Math.min(1,Math.max(0,value));if(!level)stop();else active.forEach(volume)}
  return {play,stop,set,stats,get count(){return active.size}}
 }
 return {cues,source,beds,environments,pool,shelf,prepare,take,release}
})()
