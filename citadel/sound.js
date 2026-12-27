'use strict'
// Native playback of recordings. Keep music, ambience and one-shots independent.
// Browsers may require the first play() to happen during a user gesture.
let mixer=null
function initSound(){
 if(window.farbound?.waiting||!prefs.audio||document.hidden||typeof Audio!=='function')return
 if(!mixer){
  Foley.prepare()
  mixer=Score.create()
  mixSound()
 }else if(mixer.state==='paused')mixSound()
 else mixer.resume()
}
for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,initSound,{capture:true,passive:true})

function soundScene(){
 const home=atHome(),fighting=phase==='fight'&&(!!trial||leg.danger)
 const role=modal==='homecoming'?'homecoming':home?'town':
  phase==='victory'?'clear':phase==='lose'?'setback':
  fighting?(leg.isBoss?(Postwhale.active()?'postwhale':'boss'):'battle'):'camp'
 return {role,ch:home?0:terrain?.chapter||0,quiet:!!modal&&role!=='homecoming',token:leg}
}
function mixSound(){
 if(!mixer)return
 mixer.mix(window.Ferry?.music||soundScene(),prefs)
 fieldSound(true)
}
function footfall(){
 if(window.Tide?.arena())return 'step-wood'
 const home=atHome(),q=home?Town.where:toMetres(hero),map=home?Town.map.s:terrain
 const a=Atlas.index(q.x,q.z),s=map.samples
 if(home&&s.deck[a]>-80)return 'step-wood'
 if(home&&s.track[a]<0)return 'step-stone'
 if(s.deck[a]>-80&&map.bridges?.some(b=>b.style==='timber'&&Math.hypot(q.x-b.x,q.z-b.z)<b.length*.64+1)||map.chapter===1&&s.stone[a]<0)return 'step-wood'
 if(s.stone[a]<0)return 'step-stone'
 if(!home&&map.chapter===3)return 'step-snow'
 return !home&&[1,4].includes(map.chapter)?'step-grit':'step-grass'
}
function sound(type,x,scale=1){
 const id=type==='step'?footfall():type
 window.Ferry?.cue(id)
 const m=mixer
 if(!prefs.audio||!m||m.state!=='running'||document.hidden||!prefs.effects)return
 const distance=x==null||!hero?0:Math.abs(x-hero.x)/Math.max(260,(world3D?.width||21)*METRE*.55)
 const clip=m.effects.play(id,scale/(1+distance*.55))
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
 const guest=window.Ferry?.music
 if(guest)m.beds(guest.ch,guest.levels)
 else m.beds(atHome()?0:terrain.chapter,fieldLevels())
}
function fieldLevels(){
 if(!terrain||!hero)return {}
 const home=atHome(),ch=home?0:terrain.chapter
 const {x,z}=home?Town.where:toMetres(hero),w=(home?Town.map.s:terrain).samples.water
 let near=0,falls=0
 for(const [dx,dz] of [[-4,0],[4,0],[0,2],[0,-3]]){
  near=Math.max(near,bound(1-Atlas.sample(w,x+dx,z+dz)/8,0,1))
 }
 for(const [u,v,k] of home?[[CityMap.source.x,CityMap.source.z,1]]:terrain.book.falls){
  falls=Math.max(falls,1-Math.hypot(u-x,v-z)/(k*2.9+8))
 }
 const levels={}
 if(home)levels.harbor=.15+near*.63
 if(ch===0||ch===2)levels.stream=(1-falls)*near*.68
 if(falls>.02)levels.falls=falls*.91
 return levels
}
