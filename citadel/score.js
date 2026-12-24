'use strict'
// Both players use the same scene rules. Each browser plays its own recordings.
// The guest needs neither a save nor a local copy of the world.
const Score=(()=>{
 const files=/*SCORE_FILES*/{}
 const accents=new Set(['rival','clear','setback','homecoming'])
 // The role list drives both in-game playback and the Studio index. The
 // original chapter data remains available for the unchanged arrangements.
 const features=['title','town','rival','setback','clear','homecoming','postwhale']
 const arrangements=new Set(['realm1_boss','realm2_battle','realm2_boss','realm3_battle','realm3_boss','realm4_battle','realm4_boss'])
 const chapterTrack=(ch,role)=>ch?'realm'+ch+'_'+role:role
 function catalogue(chapters){
  const list=features.map(id=>({id,once:accents.has(id)}))
  for(const ch of chapters.keys())for(const role of ['camp','battle','boss']){
   const id=chapterTrack(ch,role)
   list.push({id,role,ch,remade:arrangements.has(id)})
  }
  return list
 }
 function source(id){
  if(files[id])return files[id]
  if(id==='title'&&window.farbound?.titleSong)return window.farbound.titleSong
  if(arrangements.has(id)||features.includes(id)&&id!=='town'&&id!=='clear')return 'score/'+id.replaceAll('_','-')+'.mp3'
  const src=window.soundBank?.[id]||window.realmMusic?.[id]
  if(src)return /^(?:assets\/|data:)/.test(src)?src:'data:audio/mpeg;base64,'+src
 }
 const clamp=n=>Math.min(1,Math.max(0,n))
 function create(limit=10){
  const loadErrors=[]
  function report(id){if(!loadErrors.includes(id))loadErrors.push(id)}
  const clips=Object.create(null)
  const m={state:'running',active:'',last:{},clips,loadErrors,report,
   effects:Foley.pool(limit,report),soundNext:0,blocked:false,clearDone:false,
   scene:'',denied:0,token:null,accent:'',mix,beds,stop,resume,track}
  let timer=0,stage=null,settings=null
  // Return to the same performance between rooms instead of repeating the
  // opening bar every time the hero briefly leaves melee range.
  const resumeAt=new Map()
  const remember=id=>/(?:^|_)(camp|battle)$/.test(id)||id==='town'
  function retire(id){
   const t=clips[id]
   if(!t)return
   if(remember(id)&&t.started&&t.player.currentTime>.1){
    resumeAt.set(id,{time:t.player.currentTime,stamp:performance.now()})
   }
   delete clips[id]
   Foley.release(t.player)
  }
  function schedule(){
   if(!timer&&m.state==='running')timer=setTimeout(fade,32)
  }
  function fade(){
   timer=0
   for(const [id,t] of Object.entries(clips)){
    if(t.target&&!t.started)continue
    // On some phones the system volume is read-only. Never run a timer
    // indefinitely trying to read back the value we just wrote.
    const d=t.target-t.gain
    if(Math.abs(d)>.0025){
     t.gain+=d*(t.target&&accents.has(id)?.4:.19)
     t.player.volume=clamp(t.gain);schedule()
    }else if(!t.target)retire(id)
    else t.player.volume=t.gain=t.target
   }
  }
  function finish(id){
   if(id!==m.accent)return
   m.accent=''
   if(id==='clear')m.clearDone=true
   if(stage&&settings&&m.state==='running')mix(stage,settings)
  }
  function denied(t){
   if(!t.blocked)m.denied++
   t.started=false;t.blocked=m.blocked=true
  }
  function start(id,t){
   if(!t.target||t.waiting||t.starting||t.blocked||!t.player.paused||m.state!=='running')return
   const a=t.player,run=++t.run
   t.starting=true
   // Starting at volume 0 and subsequently raising it can cause an
   // automatic pause in WebKit. Start softly at a nonzero gain instead.
   a.volume=t.gain=Math.max(.001,t.target*(accents.has(id)?.82:.10))
   const fail=err=>{
    if(clips[id]!==t||run!==t.run)return
    t.starting=false
    if(err.name==='NotAllowedError'){denied(t);return}
    if(err.name==='AbortError')return
    report(id);retire(id);finish(id)
   }
   try{
    a.play().then(()=>{if(t.run===run)t.starting=false},fail)
   }catch(err){fail(err)}
  }
  function track(id,target,environment=false,waiting=false){
   let t=clips[id]
   target=clamp(target)
   if(!t){
    if(!target)return
    const url=environment?Foley.source(id):source(id)
    if(!url){report(id);return}
    const a=Foley.take()
    t=clips[id]={player:a,environment,target,started:false,blocked:false,run:0,gain:0}
    a.loop=!accents.has(id)
    a.preload='auto'
    a.muted=false
    a.onplaying=()=>{
     if(clips[id]!==t)return
     if(!t.target||m.state==='paused'){a.pause();return}
     t.started=true;t.blocked=false;schedule()
    }
    a.onpause=()=>{
     if(clips[id]===t&&a.paused&&!a.ended&&m.state==='running'&&t.target&&!document.hidden)denied(t)
    }
    a.onended=()=>{
     if(clips[id]!==t||!accents.has(id))return
     retire(id);finish(id)
    }
    a.onerror=()=>{
     if(clips[id]!==t||!a.error)return
     report(id);retire(id);finish(id)
    }
    a.src=url
    const position=resumeAt.get(id)
    if(position&&performance.now()-position.stamp<120000){
     try{a.currentTime=position.time}catch{}
    }
   }
   t.waiting=waiting;t.target=target
   if(target)start(id,t)
   if(!target||t.started)schedule()
  }
  function stop(reset=false){
   m.state='paused';m.effects.stop();clearTimeout(timer);timer=0
   for(const [id,t] of Object.entries(clips)){
    if(reset||!t.target){retire(id);continue}
    ++t.run;t.starting=t.started=t.blocked=false
    t.player.pause()
   }
   if(reset){
    m.active=m.scene=m.accent='';m.token=null;stage=settings=null
    resumeAt.clear();m.clearDone=m.blocked=false
   }
  }
  function resume(){
   if(m.state!=='running'||!m.blocked)return
   m.blocked=false
   for(const [id,t] of Object.entries(clips)){
    if(!t.target||!t.blocked)continue
    t.blocked=false
    start(id,t)
   }
  }
  function mix(next,prefs){
   if(!next){stop(true);return}
   if(!prefs.audio||document.hidden){stop();return}
   m.state='running';settings=prefs;stage=next
   const {ch,role,token,quiet}=next
   const scene=role+':'+ch
   const boss=role==='boss'||role==='postwhale',fighting=boss||role==='battle'
   if(scene!==m.scene||boss&&token!==m.token){
    // A re-render, a pause, or a brief break in combat may not restart a sting.
    if(m.accent){
     if(m.accent===role||boss&&m.accent==='rival')retire(m.accent)
     else track(m.accent,0)
    }
    m.scene=scene;m.clearDone=false
    m.accent=boss&&token!==m.token?'rival':accents.has(role)?role:''
    if(boss)m.token=token
    if(role==='town'||role==='clear'||role==='setback')m.token=null
   }
   const volume=clamp(prefs.music)*.57
   if(!volume&&m.accent){
    if(m.accent==='clear')m.clearDone=true
    m.accent=''
   }
   const end=role==='homecoming'
   const bed=role==='town'||end?'town':role==='postwhale'?role:chapterTrack(ch,fighting?role:'camp')
   const level=quiet?.40:role==='setback'?.22:1
   m.effects.set(clamp(prefs.effects))
   m.bed=clamp(prefs.ambience)*(end?.09:quiet?.14:fighting?.16:.33)
   m.active=m.accent&&m.accent!=='rival'?m.accent:bed
   for(const [id,t] of Object.entries(clips)){
    if(!t.environment&&id!==m.active&&id!==m.accent)track(id,0)
   }
   // Preload the encounter music during the entrance flourish. Its first
   // beat should not fight a second melody or depend on writable volume.
   track(m.active,volume*(m.accent&&m.accent!=='rival'?1:level),false,m.accent==='rival')
   if(m.accent==='rival')track('rival',volume)
  }
  function beds(ch,levels){
   if(m.state!=='running')return
   const values={...levels,[Foley.environments[ch]]:.78}
   for(const name of Foley.beds)track(name,(values[name]||0)*m.bed,true)
  }
  return m
 }
 return {catalogue,source,create,chapterTrack}
})()
