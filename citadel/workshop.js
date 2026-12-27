'use strict'
// The laboratory has its own checkpoint and undo stack. Never write either into a campaign.
const pathSets=new Proxy({}, {
 get(_,key){return Object.hasOwn(paths,key)?recipePattern(key):undefined},
 ownKeys(){return Object.keys(paths)},getOwnPropertyDescriptor(){return {enumerable:true,configurable:true}}
})
const labSections={G:'技能',S:'輔助',T:'質變',W:'武器',A:'防具',R:'飾物',C:'補給'}
function resetField(){
 hero.dir='NE';hero.flash=hero.shield=hero.dash=hero.chill=0
 clearing=0;elapsedFight=0;anim=null;clearActions();bolts=[];droplets=[]
 mobs=[];landings=[];fx=[];skills=[];coins=[];tasks=[];hazards=[]
 modal='';$('toast').hidden=true;resetChoice();restarting=false
}
function enterLab(){
 if(!prep()||lab||!Voyage.allow('lab'))return
 lab={bagOpen,real:snapshot(),history:historyStack,bench:{},tab:'G',sample:-1,held:null,summary:null}
 resetField();phase='shop';wave=4;gold=0;historyStack=[]
 perks=[];run={stance:run.stance||0,kills:0,seconds:0,revived:false,crafts:0,damage:0,record:[],choices:[],cleared:0,wounds:0}
 report=null;materials={M01:99,M02:99,M03:99,M04:99}
 hero.max=hero.hp=maxLife()
 playMove('B06','SE');renderUI()
}
function exitLab(){
 if(lab?.tide)return TideRoom.close()
 if(!lab)return
 const {real,history,replay,fitting,rehearsal18}=lab;bagOpen=lab.bagOpen;lab=null
 resetField();applySnapshot(real);historyStack=history
 if(replay){playMove('A07','SE');renderUI();return}
 if(rehearsal18&&home){playMove('A01','E');renderUI();Road.menu();return}
 if(fitting&&home){playMove('A01','E');openModal('relics');return}
 playMove(atCamp()?'A01':'B06','E')
 $('toast').hidden=true;renderUI();say(home?'已返回風渡城':'已返回第 '+wave+' 區')
}
function borrowPath(k){
 if(!eligiblePaths().includes(k)||!prep()||drag)return
 const stage=bound(wave,1,finalWave)
 if(!lab)enterLab()
 if(!lab)return
 modal='';wave=stage;lab.tab='T'
 labLoadout(-1,k)
}
function labLoadout(j,k){
 if(!lab||!prep()||modal||drag)return
 checkpoint();resetChoice();lab.sample=j;lab.summary=null
 materials={M01:99,M02:99,M03:99,M04:99};stash=Array(slots).fill(null)
 inventory=[];delete run.study;run.order=[]
 if(k)run.study=k
 if(k||j>=0)borrowPattern(j,k)
 changed();sound('forge')
}
function labResult(clear,stopped=false){
 if(lab?.tide)return TideRoom.result(clear,stopped)
 if(lab.practice)return exitLab()
 const layout=JSON.parse(JSON.stringify(lab.test))
 const parts=orderedSpells().slice(0,2).map(i=>nameOf(i)+(i.cut?'·'+db[i.cut].name:''))
 const title=(paths[run.study]?.[0]||'自選')+'　'+(parts.join(' ＋ ')||'近戰')
 const data={clear,stopped,title,paths:stageStats.paths,parries:stageStats.parries,kills:stageStats.kills,damage:stageStats.damage,seconds:elapsedFight,combos:stageStats.combos,
  taken:stageStats.taken,healed:stageStats.healed,absorbed:stageStats.absorbed,sources:stageStats.sources,total:waveSize,
  lines:skills.map(s=>({name:nameOf(s.i),form:s.form,casts:s.casts,damage:s.damage,healed:s.healed,absorbed:s.absorbed}))}
 resetField();applySnapshot(lab.test);historyStack=lab.historyBeforeTest
 lab.previous=lab.bench[wave]||null
 lab.bench[wave]={data,layout}
 lab.summary=data
 playMove(clear?'A08':'B06','SE');sound(clear?'win':'drop');renderUI()
}
function previousLayout(){
 if(!prep()||!lab?.summary||!lab.previous||drag||modal)return
 checkpoint()
 applySnapshot(JSON.parse(JSON.stringify(lab.previous.layout)))
 lab.summary=null;renderUI();sound('drop');say('已換回上次試戰的配置')
}
const labDps=r=>Math.round(r.damage/Math.max(1,r.seconds))
const labOutcome=r=>r.clear?'清場':r.stopped?'中止':'倒下'
function labCompare(box,r,prev){
 const panel=node('div',box,null,'comparison')
 textLine(panel,'上次'+labOutcome(prev)+'　·　'+prev.title)
 const bar=node('div',panel)
 for(const [label,current,prior,less] of [
  ['每秒傷害',labDps(r),labDps(prev),false],
  ['承受傷害',Math.round(r.taken),Math.round(prev.taken),true],
  r.clear&&prev.clear?['通關秒數',round(r.seconds),round(prev.seconds),true]:['擊退敵人',r.kills,prev.kills,false]
 ]){
  const cell=node('div',bar)
  const change=round(current-prior)
  node('small',cell,label+'　'+prior+' → '+current)
  node('strong',cell,change>0?'+'+change:change<0?String(change):'持平',!change?'tie':(change<0)===less?'better':'worse')
 }
}
function labInsert(i){
 if(!lab||modal||!prep())return
 const q=vacancy(i)
 if(q)commitPlacement(i,q)
 else sendToStash(i)
}
function renderLab(){
 const box=$('lab')
 box.hidden=!lab||!prep()||!!modal||!!selected
 if(box.hidden)return
 lab.held=null
 box.replaceChildren()
 const hd=node('header',box);node('h2',hd,run.study?'工房 · '+paths[run.study][0]:'試裝工坊')
 const select=node('select',hd);select.ariaLabel='試戰區域'
 for(let k=1;k<=finalWave;k++)select.add(new Option('第 '+k+' 區'+(k%4===0?' · 首領':''),String(k)))
 select.value=String(wave)
 select.onchange=()=>{wave=Number(select.value);lab.summary=null;renderUI()}
 button(hd,'返回冒險',exitLab,'teal')
 if(lab.summary){
  const r=lab.summary
  node('h3',box,labOutcome(r)+'　·　'+r.title)
  textLine(box,'耗時 '+round(r.seconds)+' 秒　·　擊退 '+r.kills+' / '+r.total+'　·　承受 '+Math.round(r.taken)+' 傷害')
  textLine(box,'總傷害 '+Math.round(r.damage)+'　·　每秒 '+labDps(r)+'　·　融合 '+r.combos+' 次　·　流派 '+r.paths+' 次')
  if(lab.previous)labCompare(box,r,lab.previous.data)
  else textLine(box,'再次挑戰第 '+wave+' 波，可比較兩次戰果。','value')
  const list=node('div',box,null,'labResults')
  textLine(list,'回復 '+Math.round(r.healed)+' 生命　·　護盾吸收 '+Math.round(r.absorbed)+'　·　精準格擋 '+r.parries+' 次')
  for(const s of reportLines(r))if(s.damage||s.casts)textLine(list,spellReport(s))
  const foot=node('footer',box)
  if(lab.previous)button(foot,'換回上次配置',previousLayout)
  button(foot,'繼續試排',()=>{lab.summary=null;renderUI()})
  button(foot,'更換流派',()=>openModal('stats'),'teal')
  button(foot,'再戰',start,'green')
  return
 }
 const nav=node('nav',box)
 for(const [type,name] of Object.entries(labSections)){
  button(nav,name,()=>{lab.tab=type;renderLab()},lab.tab===type?'active':'')
 }
 const grid=node('div',box,null,'catalogue')
 grid.classList.toggle('short',lab.tab!=='W')
 const info=node('div',box,null,'labInfo')
 const hint=patternSet().byPath[run.study]?.hint||'拖入背包，或試用下方配置。每種素材 99 份。'
 info.textContent=hint
 grid.onpointerleave=()=>{info.textContent=hint;info.scrollTop=0}
 for(const item of Object.values(db).filter(i=>i.id[0]===lab.tab&&canWear(i.id))){
  const b=button(grid,null,e=>{
   if(e.detail===0){lab.held=make(item.id);labInsert(lab.held)}
  })
  b.dataset.id=item.id;b.ariaLabel=item.name
  icon(b,item.id);node('span',b,item.name)
  b.onpointerenter=()=>{info.textContent=item.name+'　·　'+(item.effect||equipmentText({id:item.id,l:1}))}
  b.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||drag)return
   lab.held=make(item.id);placeFromOther(e,lab.held)
  }
 }
 const ft=node('footer',box)
 node('small',ft,'只供試用，不會改動存檔。')
 button(ft,'流派試配',()=>openModal('stats'),'teal')
 button(ft,'清空試排',()=>labLoadout(-1))
}
// The test room uses all 56 slots. Retain the original canvas hit grid
// (including drag, swap and spin), but use the same materials as the pack.
function drawTestCase(){
 ui.save()
 rounded(ui,676,23,483,630,24,'#17473d')
 ui.strokeStyle='#85aa8f';ui.lineWidth=1;ui.setLineDash([4,6])
 ui.beginPath();ui.roundRect(686,32,463,610,16);ui.stroke()
 ui.restore()
 for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
  rounded(ui,708.5+x*53,60.5+y*52,50,49,8,'#0b302a')
 }
 label(ui,'試排',756,606,19,'#fbf4db','',0)
 label(ui,'清空',989,607,16,'#fef4d7','',0)
}
function drawSamples(){
 const samples=patternSet().shortcuts
 for(let j=0;j<samples.length;j++){
  const {id,title}=samples[j],x=751+j*111,d=db[id],s=Math.min(70/d.width,61/d.height)
  ui.save();TableArrival.place(j,true,x,516)
  rounded(ui,x-51,456,102,109,13,lab.sample===j?'#396f62':'#133c33')
  drawSprite(ui,images[id],x-d.width*s/2,495-d.height*s/2,d.width*s,d.height*s)
  label(ui,title,x,544,17,lab.sample===j?'#ffda78':'#fff9e9','',0)
  ui.restore()
 }
}
