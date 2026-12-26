'use strict'
// Save, restore, upgrade, embark and remove actual gems. Test in a disposable
// browser so an invalid archive and the quota simulation cannot touch player data.
const scene=require('./scene-fixture.cjs'),assert=require('node:assert/strict')

function seed(){
 prefs.audio=prefs.motion=false
 profile=blankSky();profile.completed=31;prefs.crowns=31;profile.clears=36
 profile.serial=3;profile.vault=['T11','T07','T12'].map((id,i)=>({key:i+1,id,rank:1,mods:['edge'],plus:2}))
 home=true;job='knight';modal='';reset(false);renderUI()
 window.openPack=(ids=['T11'])=>{
  const layout=Voyage.arrange([Voyage.arm(job,run.stance),inventory.find(skill).id,...ids])
  Outfit.open(ids[0])
  if(!layout||!Outfit.storePack(layout,'',ids[0])||!saveOK)throw Error('bad town kit '+job+'/'+run.stance)
  return layout
 }
 window.must=(ok,msg)=>{if(!ok)throw Error(msg+' at '+[job,run.stance,phase,wave,modal])}
 window.archiveOK=()=>!!inspectArchive(makeArchive())
 window.slotOf=id=>cells(inventory.find(i=>i.id===id))[0].join('-')
}
function padPages(){
 const must=(ok,msg)=>{if(!ok)throw Error(msg+' · '+innerWidth+'×'+innerHeight)}
 const pad={mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true})
 const tick=k=>{pad.buttons.forEach((b,i)=>{b.pressed=k===i});pollGamepad(1/60)}
 const tap=k=>{tick(k);tick()}
 tick();tap(3);tap(3)
 must(document.getElementById('kitPages'),'open inventory')
 // Traverse the actual D-pad focus graph. Content must remain reachable
 // even when the bag and drawer are stacked and the latter scrolls.
 const explore=root=>{
  const first=document.activeElement,queue=[first],found=new Set(queue)
  while(queue.length){
   must(found.size<250,'unstable focus graph')
   const b=queue.shift()
   for(const k of [12,13,14,15]){
    b.focus({preventScroll:true});tap(k)
    const target=document.activeElement
    if(!found.has(target)){queue.push(target);found.add(target)}
   }
  }
  for(const b of root.querySelectorAll('button:enabled,summary')){
   if(!b.closest('[hidden],[inert]')&&b.getClientRects().length)
    must(found.has(b),'cannot reach '+(b.ariaLabel||b.textContent))
  }
 }
 explore(document.querySelector('#outfit'))
 document.getElementById('kitPages').focus();tap(0)
 const drawer=document.querySelector('#outfit .kitBench')
 must(!!drawer.querySelector('[data-peek]'),'open pages')
 explore(drawer)
 const target=drawer.querySelector('[data-peek]')
 target.focus();tap(0)
 must(target.ariaExpanded==='true','pad preview')
 explore(drawer)
 tap(1);must(modal==='outfit'&&document.activeElement.id==='kitPages','return without losing focus')
 tap(1);must(!modal,'close bag')
 delete navigator.getGamepads
 pollGamepad(1/60)
}
function allKits(){
 for(const k of jobs)for(let n=0;n<3;n++){
  if(modal)leave()
  home=true;job=k;Voyage.set(k,n);reset(false,n)
  const weapon=Voyage.arm(k,n),list=openPack(['T11','A01','T12'])
  must(Outfit.pin('T11',weapon)&&Outfit.pin('T12','A01'),'two cuts')
  const preview=Outfit.estimate('T11')
  must(preview.kit.length===list.length&&preview.trialBag.length===list.length-2,'trial layout')
  must(preview.trialBag.find(o=>o.id===weapon).cut==='T11'&&!inventory.some(o=>o.cut),'read-only preview')
  must(Outfit.savePage(0)&&!Outfit.savePage(1),'duplicate page')
  for(const i of [1,2]){
   leave();Schools.pick((n+i)%5);Outfit.open('T11')
   must(Outfit.savePage(i),'save school '+i)
  }
  must(!Outfit.savePage(3),'fourth page')
  must(Outfit.recall(0)&&Schools.at()===TravelKits.read().pages[0].school,'recall')
  must(archiveOK(),'archive at home')
  const vault=JSON.stringify(profile.vault)
  leave();start()
  must(phase==='fight'&&run.boot18&&inventory.length===list.length-2&&saveOK,'embark')
  const pieces=JSON.stringify(inventory)
  Relics.prepare()
  must(JSON.stringify(inventory)===pieces,'duplicate embark')
  must(inventory.find(q=>q.id===weapon)?.socketBonus?.origin===1&&inventory.find(q=>q.id==='A01')?.socketBonus?.origin===3,'lineage')
  must(JSON.stringify(profile.vault)===vault,'permanent inventory')
 }
 return Object.values(profile.kits18).reduce((n,q)=>n+q.pages.length,0)
}
function guards(){
 const before=JSON.parse(makeArchive())
 const clean=before.adventure.profile
 must(TravelKits.valid(clean)&&Object.keys(clean.kits18).length===15,'template keys')
 const old=structuredClone(clean)
 delete old.kits18
 must(Voyage.validProfile(old),'older save')
 Relics.merge(old,clean)
 must(TravelKits.valid(old)&&old.kits18['mage.1'].pages.length===3,'older import')
 const restored=structuredClone(clean)
 delete restored.vault
 must(TravelKits.valid(restored)&&!Voyage.valid(restored.kits18['knight.0'].pages[0].layout,'knight',0,restored),'unavailable kit')
 const corrupt=[
  (p,q)=>p.kits18['mage.9']=q,(p,q)=>q.pages.push(q.pages[0]),(p,q,t)=>t.school=5,
  (p,q,t)=>t.layout[0].uid=22,(p,q,t)=>t.pins.T07=t.layout[0].id,(p,q,t)=>t.pins.T11='G01',
  (p,q,t)=>t.layout[0].x=-1,(p,q,t)=>t.layout[1]=t.layout[0],(p,q,t)=>t.layout[0].id='unknown',
  (p,q,t)=>t.layout[0].r=4,(p,q,t)=>t.bonus='edge',(p,q,t)=>t.pins.T12='A02',
  (p,q,t)=>t.layout[0]=null,(p,q)=>q.pins={T12:123},(p,q)=>q.pages=null,(p,q)=>q.pins=null
 ]
 for(const f of corrupt){
  const file=structuredClone(before),p=file.adventure.profile,q=p.kits18['knight.0']
  f(p,q,q.pages[0])
  must(!TravelKits.valid(p)&&!inspectArchive(JSON.stringify(file)),'accepted broken template '+f)
 }
 return corrupt.length
}

scene(async(p,capture)=>{
 const ev=s=>p.evaluate(s),key=k=>p.keyboard.press(k)
 const restart=async()=>{
  await p.reload()
  if(await p.locator('#venture').count())await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  await ev('prefs.audio=prefs.motion=false')
 }
 await ev('Outfit.open("C01")')
 assert.equal(await p.locator('#kitPages').count(),0,'no extra controls for beginners')
 await key('Escape')
 await ev(seed)
 await ev('openPack(["T11","T07"])')
 const source=await ev('slotOf("T11")'),dest=await ev('slotOf(Voyage.arm(job,0))')
 const cell=key=>'#outfit [data-slot="'+key+'"]'
 await p.dragAndDrop(cell(source),cell(dest))
 assert.equal(await ev('TravelKits.read().pins.T11'), 'W03')
 await p.click('[data-stock="T07"]')
 assert.equal(await p.isDisabled('[data-mount="W03"]'),true)
 await p.click('#kitPages')
 await key('Enter')
 assert.equal(await ev('TravelKits.read().pages.length'),1)
 await key('Escape');await key('Escape')
 await ev('Schools.pick(3);Outfit.open("T11")')
 await p.click('[data-mount="W03"]')
 await p.click('#kitPages');await p.click('#kitRemember')
 await p.click('[data-apply="0"]')
 assert.deepEqual(await ev('[Schools.at(),TravelKits.read().pins.T11,archiveOK()]'),[0,'W03',true])
 await key('z')
 assert.deepEqual(await ev('[Schools.at(),TravelKits.read().pins.T11]'),[3,undefined])
 await p.click('#kitPages')
 await p.click('[data-apply="0"]')
 await key('Escape')
 await restart()
 assert.deepEqual(await ev('[Schools.at(),TravelKits.read().pins.T11,TravelKits.read().pages.length]'),[0,'W03',2])
 await ev('profile.vault[0].plus=4;reset(false);Outfit.open("T11")')
 await p.setViewportSize({width:360,height:720})
 await p.click('#kitPages')
 await capture('saved-gear')
 await p.click('[data-apply="1"]')
 await p.click('#kitPages')
 // Wearing an existing page must not offer a duplicate as an update.
 assert.equal(await p.locator('[data-replace]').count(),0)
 const state=await ev('JSON.stringify([profile.kits18,profile.vault,inventory,Schools.at(),nextId,localStorage.getItem(storageKey)])')
 await p.click('[data-peek="0"]')
 assert.equal(await p.locator('.previewCaption').textContent(),'預覽　·　配搭 1')
 assert.equal(await p.locator('.felt .cutTag').count(),1)
 assert.equal(await p.locator('.felt .samePlace').count(),2,'only the changed socket and stone stand out')
 assert.ok(await p.locator('.felt .newPlace').count()>=2)
 await capture('changed-stone')
 assert.equal(await ev('JSON.stringify([profile.kits18,profile.vault,inventory,Schools.at(),nextId,localStorage.getItem(storageKey)])'),state)
 await p.click('[data-forget="0"]')
 assert.equal(await p.locator('[data-forget="0"]').textContent(),'確認忘記')
 await p.click('[data-forget="0"]')
 assert.deepEqual(await ev('[TravelKits.read().pages.length,Schools.at(),inventory.length,!!TravelKits.read().pins.T11]'),[1,3,4,false])
 await key('z')
 assert.equal(await ev('TravelKits.read().pages.length'),2)
 await key('Escape')
 await key('Escape')
 await ev('Schools.pick(1);Outfit.open("T11")')
 await p.click('#kitPages')
 const replace=p.locator('[data-replace="0"]')
 await replace.click()
 assert.equal(await replace.textContent(),'確認更新')
 await replace.click()
 assert.deepEqual(await ev('TravelKits.read().pages.map(q=>q.school)'),[1,3])
 await p.click('#kitUndoPage')
 assert.deepEqual(await ev('TravelKits.read().pages.map(q=>q.school)'),[0,3])
 await key('Escape')
 await p.click('#kitPages');await p.click('[data-apply="0"]');await key('Escape')
 for(const [width,height] of [[1366,768],[320,568],[390,844],[844,390]]){
  await p.setViewportSize({width,height})
  await ev(padPages)
 }
 await p.setViewportSize({width:1280,height:720})
 await ev('Outfit.open("T11")')
 await p.click('#kitPages')
 await p.hover('[data-peek="1"]')
 assert.equal(await p.locator('.felt .cutTag').count(),0)
 await p.mouse.move(5,5)
 assert.equal(await p.locator('.felt .cutTag').count(),1)
 await p.click('[data-peek="1"]',{button:'right'})
 assert.equal(await p.getAttribute('[data-peek="1"]','aria-expanded'),'true')
 await key('Escape');await key('Escape')
 await key('Enter')
 assert.deepEqual(await ev('[phase,home,inventory.find(i=>i.cut)?.socketBonus?.plus,run.boot18,saveOK]'),['fight',false,4,true,true])
 await restart()
 assert.deepEqual(await ev('[inventory.filter(i=>i.cut).length,inventory.filter(i=>i.id==="T11").length,run.boot18]'),[1,0,true])
 if(await p.locator('#recoverGo').isVisible())await p.click('#recoverGo')
 await ev(`Object.assign(hero,toGame(destination()))
  if(!leg.active)enterClearing()
  mobs=[];landings=[];hazards=[];droplets=[];remaining=0;finishWave()
  if(phase==='blessing')chooseBoon(run.choices[0])
  removeGem(inventory.find(i=>i.cut))`)
 assert.deepEqual(await ev('[stash.find(i=>i?.id==="T11")?.plus,profile.vault[0].plus]'),[4,4])
 await p.setViewportSize({width:1366,height:768})
 await ev(seed)
 const total=await ev(allKits)
 assert.equal(total,45)
 await ev('home=true;reset(false);renderUI();saveGame();must(saveOK&&archiveOK(),"save 45")')
 const rejected=await ev(guards)
 await ev(`profile.lit=wings.slice();job='knight';reset(false);Outfit.open("T11")
  for(const id of ['A06','A08'])profile.vault.push({key:++profile.serial,id,rank:1,mods:['edge'],plus:1})
  const ids=[Voyage.arm(job,2),...guild[job].signature.slice(0,2),'T11','T12','A01','C01','A05','H01','A06','A08']
  const a=Voyage.arrange(ids)
  must(a&&Voyage.valid(a,job,2)&&Outfit.storePack(a)&&saveOK&&Outfit.savePage(0)&&archiveOK(),'all 11 side-pocket entries')
  Outfit.reset()
  const state=JSON.stringify(profile.kits18)
  const real=Storage.prototype.setItem
  try{
   Storage.prototype.setItem=()=>{throw Error('quota')}
   must(!Outfit.savePage(0)&&JSON.stringify(profile.kits18)===state,'failed write')
  }finally{Storage.prototype.setItem=real}
 `)
 console.log('Departure kits · 15 weapons, '+total+' templates, double sockets, rewind, reload, upgrade, archive and '+rejected+' invalid fixtures passed')
}).catch(e=>{console.error(e);process.exitCode=1})
