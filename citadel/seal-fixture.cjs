'use strict'
// Shared real-cast setup used by state recovery and decal checks.
module.exports=async p=>{
 await p.evaluate(()=>{
  prefs.audio=prefs.motion=false;prefs.tips=prefs.minimal=true
  window.ok18=(a,msg)=>{if(!a)throw Error(msg+' '+[journey.chapter,wave,phase,modal])}
  window.set18=(c,mode=0,pair=false)=>{
   if(Duet.mode)Duet.stop()
   pausedJourney=null;profile=blankSky();profile.completed=31;profile.clears=36
   profile.routes={[c]:Dungeons.restore(c,{mode})}
   prefs.selectedChapter=c;job='ranger';home=false;modal='';reset(false,0)
   journey.seed=8912;phase='shop';wave=Dungeons.size();start()
   Object.assign(hero,toGame(destination()))
   enterClearing();Wilds.tick(.016);Postroad.step(.02)
   mobs=[];landings=[];hazards=[];spawn=12;remaining=0
   if(pair)ok18(Duet.start('couch','mage'),'invite')
   const q=leg.post18
   if(q.boat){
    for(let j=0;j<310&&!q.done;j++){
     Object.assign(hero,loc(q.boat));Postroad.step(1/60)
    }
   }else for(const a of q.spots){
    Object.assign(hero,loc(a))
    if(c===4)playMove('C08','SE')
    Postroad.step(.02)
   }
   ok18(q.done,'delivery')
   playMove('A01','SE')
   const o=toGame(destination())
   Object.assign(hero,o)
   if(pair)Object.assign(Duet.actor(),o)
   Postroad.step(.68)
   const m=mob(0,o.x-180,o.y+40)
   mobs=[m];m.hp=m.max*.7;Seasons.tell(m)
   ok18(!q.seal18,'first form')
   hazards=[];m.hp=m.max*.58
   return q
  }
  window.cast18=(n=0)=>{
   const q=leg.post18,m=mobs[0]
   m.castCount=n
   // Another enemy and the previous invocation must both survive the return.
   const o=loc(hero)
   mobs.push(mob(1,o.x-85,o.y+76))
   Seasons.tell(mobs[1]);hazards.push({...hazards[0],m})
   Seasons.tell(m)
   return q.seal18
  }
  window.show18=()=>{
   Postroad.step(.27);for(const h of hazards)h.t+=.27
   frameStep=.09;world3D.snap=true;paintField()
  }
  window.reply18=(p2=false)=>{
   const q=leg.post18,s=q.seal18,m=mobs[0],a=p2?Duet.actor():hero
   Object.assign(a,loc(s));a.roll=0
   Postroad.step(.02);ok18(!s.sent,'standing')
   if(p2)a.roll=.2
   else playMove('C08','NE')
   const hp=m.hp
   m.breakUntil=elapsedFight+2.3
   Postroad.step(.02)
   ok18(s.sent&&s.by===(p2?2:1)&&!!s.to,'wrong sender')
   ok18(m.hp===hp&&m.breakUntil>=elapsedFight+2.3&&m.stun>0,'extra damage or shorter opening')
   ok18(hazards.length===2&&hazards[0].m!==m&&hazards[1].m===m,'collateral removal')
   const when=s.sent
   Seasons.tell(m);Postroad.step(.04)
   ok18(when===q.seal18.sent&&!Postroad.present(q)&&!hazards.some(h=>h.seal18),'double reward')
  }
 })
}
