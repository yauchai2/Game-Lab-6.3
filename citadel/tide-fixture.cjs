'use strict'
// Prepare a legal pre-wave bag in a disposable browser. The expedition
// and live resume tests share this setup, independent of the rehearsal.
module.exports=(p,which,zone=12,extra=false,startFight=true)=>p.evaluate(({which,zone,extra,startFight})=>{
  modal='';prefs.motion=true;prefs.minimal=true;home=false;lab=trial=null
  profile=blankSky();profile.completed=31;profile.clears=29;job=which;prefs.selectedChapter=1
  profile.routes={1:{mode:2,level:Dungeons.level(),variant:0}}
  const k=TideRelay.kit()
  reset(false,k.slot);run.school9=k.school;run.tide19=Tide.fresh()
  wave=zone;run.cleared=wave-1;phase='shop';stash=Array(slots).fill(null);run.flourish=wave-1;run.lastPick=wave
  inventory=k.rows.split(' ').map(row=>{const [id,v]=row.split(':');return {...make(id,+v[0]+1,+v[1]),r:+(v[2]||0)}})
  const find=id=>inventory.find(i=>i.id===id)
  find(k.host).cut=Schools.info()[2];find(k.skill).mate=find(k.partner).uid;find(k.partner).mate=find(k.skill).uid
  run.order=[find(k.partner).uid,find(k.skill).uid]
  if(extra){inventory=inventory.filter(i=>i.id!==k.mod)}
  hero.max=hero.hp=maxLife();roll();bought=offers[0]
  if(extra&&!TideKit.borrow())throw Error('no loan')
  const ok=validate({...snapshot(),profile,home:false})
  if(!ok)throw Error('Invalid camp fixture')
  saveGame()
  if(!startFight){renderUI();return [job,wave,phase]}
  start();Object.assign(hero,toGame(destination()));enterClearing()
  return [wave,job,leg.active,!!Tide.arena(),saveOK,run.tide19.loan]
 },{which,zone,extra,startFight})
