'use strict'
// Native playback of recordings. Keep music, ambience and one-shots independent.
// Browsers may require the first play() to happen during a user gesture.
let mixer=null
function initSound(){
 if(window.farbound?.waiting||!prefs.audio||document.hidden||typeof Audio!=='function')return
 if(!mixer){
  const loadErrors=[]
  const report=id=>{if(!loadErrors.includes(id))loadErrors.push(id)}
  mixer={state:'running',active:'',last:{},clips:{},loadErrors,report,
   effects:Foley.pool(10,report),soundNext:0,blocked:false,clearDone:false}
  mixSound()
 }else if(mixer.blocked||mixer.state==='paused'){
  mixer.blocked=false
  mixSound()
 }
}
document.addEventListener('pointerdown',initSound,{capture:true})
document.addEventListener('keydown',initSound,{capture:true})

function fadeTracks(){
 const m=mixer
 m.fade=0
 let again=false
 for(const [id,t] of Object.entries(m.clips)){
  const a=t.player
  if(!t.started&&t.target>0)continue
  const d=t.target-a.volume
  if(Math.abs(d)>.004){a.volume+=d*.21;again=true}
  else{
   a.volume=t.target
   if(!t.target){
    a.pause()
    if(id==='clear'&&!a.error)a.currentTime=0
    if(t.environment||id.startsWith('realm'))delete m.clips[id]
   }
  }
 }
 if(again)m.fade=setTimeout(fadeTracks,38)
}
function track(id,target,environment=false){
 const m=mixer
 let t=m.clips[id]
 target=bound(target,0,1)
 if(!t){
  if(!target)return
  const data=environment?Foley.source(id):window.soundBank?.[id]||window.realmMusic?.[id]
  if(!data){m.report(id);return}
  const player=new Audio()
  t=m.clips[id]={player,target,started:false,environment}
  player.volume=0
  player.loop=id!=='clear'
  player.onplaying=()=>{
   if(m.clips[id]!==t||!t.target||m.state==='paused'){player.pause();return}
   t.started=true
   if(!m.fade)fadeTracks()
  }
  player.onended=()=>{
   if(id==='clear'&&m.active===id&&t.target){m.clearDone=true;mixSound()}
  }
  player.onerror=()=>{
   if(m.clips[id]===t){m.report(id);delete m.clips[id]}
  }
  player.src=environment||/^(?:assets\/|data:)/.test(data)?data:'data:audio/mpeg;base64,'+data
 }
 t.target=target
 if(target&&t.player.paused&&!t.starting){
  t.starting=true
  t.player.play().catch(e=>{
   if(e.name==='NotAllowedError')m.blocked=true
   else if(e.name!=='AbortError')m.report(id)
  }).finally(()=>{t.starting=false})
 }
 if(!m.fade)m.fade=setTimeout(fadeTracks,38)
}
function mixSound(){
 const m=mixer
 if(!m)return
 if(document.hidden||!prefs.audio){
  m.state='paused';m.effects.stop()
  clearTimeout(m.fade);m.fade=0
  for(const t of Object.values(m.clips)){t.player.pause();t.player.volume=0;t.started=false}
  return
 }
 m.state='running'
 const fighting=phase==='fight'&&(!!trial||leg.danger),paused=!!modal,lose=phase==='lose'
 const guest=window.Ferry?.music
 if(phase!=='victory'&&guest?.name!=='clear')m.clearDone=false
 const role=phase==='victory'&&!m.clearDone?'clear':fighting?(leg.isBoss?'boss':'battle'):'camp'
 const ch=guest?guest.ch:atHome()?0:terrain?.chapter||0
 const song=guest?guest.name==='clear'&&m.clearDone?'camp':guest.name:atHome()?'town':ch&&role!=='clear'?'realm'+ch+'_'+role:role
 const level=(guest?guest.quiet:paused)?.4:lose?.22:1
 m.effects.set(bound(prefs.effects,0,1))
 m.bed=bound(prefs.ambience,0,1)*(paused?.14:fighting?.16:.33)
 m.active=song
 for(const [id,t] of Object.entries(m.clips))if(!t.environment&&id!==song)track(id,0)
 track(song,bound(prefs.music,0,1)*level*.57)
 fieldSound(true)
}
function footfall(){
 const home=atHome(),q=home?Town.where:toMetres(hero),map=home?Town.map.s:terrain
 const a=Atlas.index(q.x,q.z),s=map.samples
 if(home&&s.deck[a]>-80)return 'step-wood'
 if(home&&s.track[a]<0)return 'step-stone'
 if(s.deck[a]>-80&&map.bridges?.some(b=>b.style==='timber'&&Math.hypot(q.x-b.x,q.z-b.z)<b.length*.64+1)||map.chapter===1&&s.stone[a]<0)return 'step-wood'
 if(s.stone[a]<0)return 'step-stone'
 if(!home&&map.chapter===3)return 'step-snow'
 return !home&&[1,4].includes(map.chapter)?'step-grit':'step-grass'
}
function sound(type,x){
 window.Ferry?.cue(type)
 const m=mixer
 if(!prefs.audio||!m||m.state!=='running'||document.hidden||!prefs.effects)return
 const id=type==='step'?footfall():type
 const distance=x==null||!hero?0:Math.abs(x-hero.x)/Math.max(260,(world3D?.width||21)*METRE*.55)
 const clip=m.effects.play(id,1/(1+distance*.55))
 if(clip){
  m.last[type]=performance.now()/1000
  m.lastCue={id,clip}
 }
}
function fieldSound(force=false){
 const m=mixer
 if(!m||!prefs.audio||document.hidden||!terrain||!hero||m.state!=='running')return
 const now=performance.now()
 if(!force&&m.soundNext>now)return
 m.soundNext=now+180
 const home=atHome(),ch=window.Ferry?.music?.ch??(home?0:terrain.chapter)
 const {x,z}=home?Town.where:toMetres(hero),w=(home?Town.map.s:terrain).samples.water
 let near=0,falls=0
 for(const [dx,dz] of [[-4,0],[4,0],[0,2],[0,-3]]){
  near=Math.max(near,bound(1-Atlas.sample(w,x+dx,z+dz)/8,0,1))
 }
 for(const [u,v,k] of home?[[CityMap.source.x,CityMap.source.z,1]]:terrain.book.falls){
  falls=Math.max(falls,1-Math.hypot(u-x,v-z)/(k*2.9+8))
 }
 const levels={[Foley.environments[ch]]:.78}
 if(home)levels.harbor=.15+near*.63
 if(ch===0||ch===2)levels.stream=(1-falls)*near*.68
 if(falls>.02)levels.falls=falls*.91
 for(const name of Foley.beds)track(name,(levels[name]||0)*m.bed,true)
}
