'use strict'
// Executed in an isolated browser with an empty profile. All references here
// are to the live game's classic-script bindings, never a player save.
function readGame(){
 const rows=[],maps=[]
 function row(id,group,kind,name,detail,extra={}){
  rows.push({id,group,kind,name,detail:detail||'',...extra})
 }
 const field=(id,label,value,unit='')=>({id,label,value,unit})
 const roles=keys=>keys.map(k=>guild[k].name)
 for(const i of Object.values(db)){
  const {id,name,category,tags,mask,fit,stats={}}=i
  const names={v:id==='G07'?'護盾量':id==='G08'?'治療量':'基礎傷害',c:'冷卻',p:'射彈數',r:'半徑',t:'持續時間',b:'彈跳次數',n:'召喚數'}
  const units={c:'秒',r:'米',t:'秒',p:'枚',n:'隻',b:'次'}
  const fields=Object.entries(stats).filter(([k,v])=>Number.isFinite(v)).map(([k,v])=>field('stats.'+k,names[k]||k,v,units[k]))
  if(weaponRules[id]){
   const [power,tag,mode,amount]=weaponRules[id]
   fields.push(field('weapon.power','主攻威力加成',power),field('weapon.'+mode,'相鄰'+tag+({v:'威力',r:'半徑',t:'時長',c:'冷卻縮減'}[mode]||mode),+(amount*100).toFixed(4),'%'))
  }
  if(i.stack>1)fields.push(field('stack','堆疊上限',i.stack,'件'))
  if(!/^G/.test(id)&&!fields.length){
   // Numbers in a sentence are review targets, not safe code-edit paths.
   const sentence=equipmentText(make(id))||i.effect||''
   for(const m of sentence.matchAll(/\d+(?:\.\d+)?/g)){
    const before=sentence.slice(0,m.index).split(/[。．，、；]/).at(-1).trim()
    const after=sentence.slice(m.index+m[0].length)
    const unit=after.match(/^(%|秒|格|點|枚|次|米|隻|個|層|件|倍)/)?.[0]||''
    fields.push(field('text.'+fields.length,before.slice(-14)||'說明數值 '+(fields.length+1),+m[0],unit))
   }
  }
  const owners=ownerOf(id)
  row(id,/^[GST]/.test(id)?'skills':'items',category,name,equipmentText(make(id))||i.effect||i.art,
   {icon:id,fields,tags:tags||[],mask:mask||i.rotations?.[0],fit,owners:roles(owners),
    source:weaponRules[id]?'citadel/common/rules.js':id[0]==='T'?'citadel/common/gems.js':id[0]==='H'||/^G(1[3-9]|2\d)/.test(id)?'citadel/vocations.js':'items.js'})
 }
 for(const b of books)for(const rule of b.rules){
  const {key,a,b:second,name,effect}=rule
  row('pair:'+key,'build',b.title+'合成',name,effect,{icon:a,links:[a,second],source:'citadel/common/craft.js'})
 }
 for(const [key,job] of Object.entries(guild)){
  const {name,title,trait,talent,finisher,technique,signature,skills}=job
  row('job:'+key,'jobs','職業',name,title+'　·　'+trait+'，'+talent+'\n'+finisher+'　'+technique,
   {icon:signature[0],tags:[trait,finisher],links:[...new Set([...skills,...job.kit.map(k=>'stance:'+k.id)])],
    fields:[field('life','初始生命',job.life),field('speed','移速倍率',job.speed,'倍'),field('armour','護甲',job.armour),field('dash','翻滾冷卻',job.dash,'秒')],source:'citadel/guild.js'})
  for(const kit of job.kit){
   const [support,skill,detail]=Techniques.book[kit.id]||[]
   row('stance:'+kit.id,'jobs','起手架式',kit.name,kit.desc+(skill?'\n'+skill+'　'+detail:''),
    {icon:kit.items[0],tags:[name],links:['job:'+key,...kit.items,support].filter(Boolean),source:'citadel/guild.js'})
  }
  for(const [i,[label,desc,gem,support]] of Schools.list[key].entries()){
   const id='school:'+key+':'+gem+':'+support
   row(id,'jobs','流派',label,desc,{icon:gem,tags:[name],links:['job:'+key,gem,support],source:'citadel/schools.js'})
   const [move,detail]=Resonance.book[key][i]
   row('resonance:'+key+':'+gem+':'+support,'jobs','共鳴',move,name+'　·　'+label+'\n'+detail,{
    icon:gem,tags:[name,label,db[gem].name,db[support].name],links:[id,gem,support,'feature:kit'],source:'citadel/resonance.js'})
  }
 }
 for(const [key,[name,icon,,,detail,req]] of Object.entries(sky))
  row('talent:'+key,'build','天賦',name,detail,{icon,links:req?['talent:'+req]:[],source:'citadel/common/stars.js'})
 for(const [key,[name,icon,detail]] of Object.entries(boons))
  row('boon:'+key,'build','祝福',name,detail,{icon,source:'citadel/common/rules.js'})
 for(const [kind,group] of [['詞條',Relics.traits],['傳承',Relics.gifts]])for(const [key,[name,detail]] of Object.entries(group))
  row('relic:'+kind+':'+key,'build',kind,name,detail,{source:'citadel/relics.js'})
 for(const [key,s] of Object.entries(Duet.styles))row('duet:'+key,'jobs','雙人協力',s.name,guild[key].name+'　·　'+s.note,{
  icon:guild[key].signature[0],links:['job:'+key,'feature:duet','feature:online'],fields:[field('beat','出招間隔',s.beat,'秒'),field('hit','攻擊倍率',s.hit,'倍'),field('cd','技能冷卻',s.cd,'秒'),field('reach','攻擊距離',s.reach,'戰鬥單位')],source:'citadel/duet.js'})
 for(const [i,[name,cost,need,perk]] of Village.works.entries())row('village:'+i,'build','城鎮建設',name,need+'　·　'+perk,{
  fields:[field('cost','建造費用',cost,'金幣')],links:['feature:town'],source:'citadel/hollows.js'})
 for(const [i,[,,w,h,max,note]] of Voyage.steps.entries())row('bag:'+i,'build','背包進度',i?Voyage.unlock(i):'起始背包',note,{
  fields:[field('w','背包寬度',w,'格'),field('h','背包高度',h,'格'),field('max','攜帶上限',max,'件')],links:['feature:bag'],source:'citadel/voyage.js'})
 const places=[...TownCourse.points,...TownCourse.doors.map(p=>({...p,key:'door-'+p.key}))]
 const round=v=>Math.round(v*10000)/10000
 for(const p of places)row('town:'+p.key,'world',p.spot?'地區':'建築',p.name,p.caption||'風渡城　·　互動位置',
  {fields:[field('x','互動 X',round(p.to.x),'米'),field('z','互動 Z',round(p.to.z),'米')],site:p.key,
   source:p.spot?'citadel/town-survey.js':'citadel/city-map.js'})
 for(const p of Picnic.invites){
  const chapter=Atlas.chapters[p.pic]
  row('picnic:'+chapter.id,'world','野餐邀請',p.title,p.clue+'\n'+p.line,{
   fields:[field('x','拾取 X',p.x,'米'),field('z','拾取 Z',p.z,'米')],
   tags:['風渡城',chapter.name],links:['chapter:'+chapter.id,'feature:picnic'],map:'survey',source:'citadel/courtyard.js'})
 }
 const members=['近戰','重甲','遠程','首領','蜂群']
 defaults.forEach((hp,i)=>row('enemy:'+i,'world','敵人',members[i]||'類型 '+i,'基礎值。出現時會按戰區、首領與菁英規則換算。',
  {fields:[field('hp','基礎生命',hp),field('pace','基礎步速',pace[i])],source:'citadel/battle.js'}))
 const landmarks=places.map(p=>({id:p.key,name:p.name,at:p.at,x:round(p.to.x),z:round(p.to.z)}))
 maps.push({id:'town',name:'風渡城',kind:'3D 旅圖',space:'旅圖',spots:landmarks,source:'citadel/town-model.js'})
 const survey=landmarks.map(({at,...p})=>p)
 for(const [i,bridge] of TownSurvey.links.entries()){
  const pt=bridge.line[Math.floor(bridge.line.length/2)]
  survey.push({id:'bridge-'+i,name:'橋梁 '+(i+1),x:round(pt.x+100),z:round(pt.z+90)})
 }
 maps.push({id:'survey',name:'風渡城',kind:'步行平面圖',space:'世界',spots:survey,bounds:[60,54,80,72],source:'citadel/town-survey.js'})
 for(const [c,book] of Atlas.chapters.entries()){
  const data=Seasons.profile(c)
  row('chapter:'+book.id,'world','章節',book.name,book.land+'　·　'+Dungeons.times[c]+' 分鐘',
   {fields:[field('size','主線戰區',Dungeons.sizes[c],'區')],icon:'H0'+(c+1),map:book.id+'-0-0',source:'citadel/journey.js'})
  row('ranged:'+book.id,'world','遠程敵人',data.archer,book.name+'　·　'+data.shot,
   {fields:[field('speed','速度倍率',data.speed,'倍')],links:['chapter:'+book.id],source:'citadel/seasons.js'})
  book.boss.forEach((name,i)=>{
   const guardian=!c&&!i,g=Crossing.grove,fields=[]
   if(guardian){
    for(const [key,label] of Object.entries({watch:'開場觀察',wind:'衝鋒預警',lock:'鎖定後反應時間',swing:'橫掃預警',fire:'火印預警',fireFast:'半血火印預警',rest:'反擊空檔',cadence:'火印間隔',fastCadence:'半血火印間隔'}))fields.push(field(key,label,g[key],'秒'))
    fields.push(field('radius','火印半徑',g.radius,'戰鬥單位'),field('damage','火印基礎傷害',g.damage),field('guardianLife','首領生命倍率',g.guardianLife,'倍'),field('escortHeal','擊倒護衛回復',g.escortHeal,'點'))
   }
   row('boss:'+book.id+':'+i,'world','首領',name,data.shouts[i]+'　'+data.tips[i]+(guardian?' 半血後三枚火印沿攻擊方向展開，往側面走可避開。':''),
    {fields,tags:[book.name],map:book.id+'-0-0',links:['chapter:'+book.id],source:guardian?'citadel/crossing.js':'citadel/seasons.js'})
  })
  const prefix='chapter:'+book.id,chart=book.id+'-0-0'
  const [,, ,guard,weak]=Postroad.stops[c]
  row('keeper:'+book.id,'world','郵路守關者',guard,weak,{
   links:[prefix],map:chart,tags:[book.name],source:'citadel/postroad.js'})
  const [spell,cue]=PostRelay.letter(c)
  row('reply:'+book.id,'world','航路回信',spell,Postroad.objects[c]+'　·　'+cue+'\n送達後，下一區翻滾取信。同行共用一次。',{
   links:[prefix,'feature:end'],tags:['大航路','無盡回程'],source:'citadel/longway.js'})
  for(const [i,[kind,level,keeper,title]] of Postroad.layouts[c].entries()){
   const stop=Postroad.routeTo(c,i),tags=[book.name,'第 '+(i+1)+' 區'],links=[prefix]
   const text=[tags.join('　·　')]
   if(stop.short)text.push('短途第 '+stop.wave+' 區')
   if(kind!==5){
    text.push(Postroad.directions[kind],Homecoming.note(c,i))
    links.push('reply:'+Atlas.chapters[kind].id)
    if(kind===1)links.push('feature:escort')
   }
   if(keeper)links.push('keeper:'+book.id)
   if(c&&i===Postroad.layouts[c].length-1)links.push('feature:counter')
   row('post:'+book.id+':'+i,'world',kind===5?'旅程地點':'家書郵戳',title,text.join('\n'),{
    map:chart,links,tags,site:'zone-'+(i+1),source:'citadel/postroad.js',
    fields:kind===1?[field('time','單人護船',round(Postroad.escort.seconds+level*Postroad.escort.extra),'秒')]:[]})
  }
  for(const [mode,modeName] of Dungeons.modes.entries())for(let variant=0;variant<3;variant++){
   const route=terrainRoute(c,Dungeons.restore(c,{mode,variant}))
   const plan=Atlas.plan(c,route)
   const spots=plan.zones.slice(0,route.size+1).map((p,i)=>({id:'zone-'+i,name:(i?'第 '+i+' 區　':'')+p.name,x:p.x,z:p.z,boss:!!p.boss}))
   maps.push({id:book.id+'-'+mode+'-'+variant,name:book.name,chapter:c,chapterId:book.id,mode,modeName,variant,
    kind:modeName+' · 路線 '+(variant+1),space:'世界',bounds:[0,0,Atlas.W,Atlas.D],spots,source:'citadel/atlas.js'})
  }
 }
 row('boss:postwhale','world','首領','逆風郵鯨','五境大航路　·　回航戰',{source:'citadel/postwhale.js'})
 // Pin the harbour stops on the coral route. An ordinary expedition
 // shares the road coordinates but has different encounters.
 const coral=Atlas.chapters[1],harbour={map:coral.id+'-2-0',tags:['大潮遠征','燈港',coral.name]}
 const zones=[9,10,11,12],stops=zones.map(i=>({id:'zone-'+i,name:'第 '+i+' 區　'+Tide.title(i)}))
 const stopId=n=>n===12?'boss:tide':'tide:port:'+n
 const kitIds=Object.keys(TideRelay.kits).map(k=>'tide:relay:'+k)
 const {timing}=TideRelay
 row('feature:tide','world','大潮遠征','燈港與接力','第五章後從旅圖出航。第三章後可在旅人小屋試招。',{
  ...harbour,site:'zone-9',tide:stops,links:['chapter:'+coral.id,...zones.map(stopId),...kitIds],
  fields:[field('window','接力時限',timing.window,'秒'),field('cooldown','接力冷卻',timing.cooldown,'秒')],source:'citadel/tide-relay.js'})
 for(const z of zones){
  const final=z===12
  row(stopId(z),'world',final?'首領':'燈港戰區',Tide.title(z),final?TideCrab.acts.slice(1).join(' → '):'大潮遠征　·　第 '+z+' 區　·　三波來襲',{
   ...harbour,tide:stops,site:'zone-'+z,links:['feature:tide',...kitIds],
   fields:final?Object.entries(TideCrab.span).map(([k,v])=>field('span.'+k,TideCrab.names[k]+'時長',v,'秒')):[],
   source:final?'citadel/tide-crab.js':'citadel/tide.js'})
 }
 for(const [job,k] of Object.entries(TideRelay.kits)){
  const [label,,gem,support]=Schools.list[job][k.school]
  row('tide:relay:'+job,'jobs','燈港接力',k.name,guild[job].name+'　·　'+label+'\n'+k.tip,{
   icon:k.skill,tags:['大潮遠征',guild[job].name,label],source:'citadel/tide-relay.js',
   links:[...new Set(['feature:tide','job:'+job,'school:'+job+':'+gem+':'+support,k.host,k.skill,k.partner,k.mod,k.other])]})
 }
 const {escort,counter}=Postroad
 row('feature:escort','world','地形互動','伴船同行','走進水紋內，陪採珠船靠岸。離開水紋會停船。',{
  fields:[field('radius','護船範圍',escort.radius,'戰鬥單位'),field('seconds','基本航程',escort.seconds,'秒'),field('extra','逐級增加',escort.extra,'秒'),field('pair','雙人速度',escort.pair,'倍')],
  links:['feature:duet'],source:'citadel/postroad.js'})
 row('feature:counter','world','首領機制','翻滾回信','第二至五章完成最終戰區的委託後，在首領第二階段翻滾穿過信封，打斷這一招。',{
  fields:[field('fraction','生命門檻',round(100*counter.fraction),'%'),field('radius','翻滾接觸範圍',counter.radius,'戰鬥單位'),field('window','最長回信時機',counter.window,'秒'),field('opening','破綻時間',counter.opening,'秒')],
  links:['boss:postwhale','feature:combat'],source:'citadel/postroad.js'})
 row('feature:picnic','world','城鎮故事','小郵差的假日','收齊野餐食物與用品，在家書裡打開邀請。',{
  links:['feature:town'],map:'survey',source:'citadel/homecoming.js'})
 row('feature:kit','build','旅裝','出發配搭與預鑲','首章回城後，在旅裝中記住流派、位置和鑲嵌。強化取自目前的收藏。',{
  fields:[field('capacity','每種架式配搭',TravelKits.capacity,'套')],links:['feature:bag','feature:progress'],source:'citadel/outfit.js'})
 const songs=[
  ['title','追上那張地圖','封面','在封面與騎士、史萊姆互動或開啟聲音時播放。'],
  ['town','風渡城','城鎮','返回城鎮及廣場。'],
  ['rival','強敵現身','登場','每場首領戰首次接敵時，短樂句接入該章首領曲。'],
  ['setback','稍歇再出發','戰敗','戰敗後播放一次，再淡入放輕的探索曲。'],
  ['clear','凱旋','通關','完成旅程時播放一次。'],
  ['homecoming','最後一封信','結局','第五章初次回城及重看結局。'],
  ['postwhale','逆風郵鯨 · 回信','回航首領','五境大航路的第十二區。低弦描出海浪，圓號和低音管在風中應答。']
 ]
 const arrangements={
  realm1_boss:'「橫行的船長」　小提琴和木琴在碼頭上交替踏步。',
  realm2_battle:'「孢子捉迷藏」　撥弦和木琴在林下追逐。',
  realm2_boss:'「月蛾的舞步」　木管迴旋。月蛾藏入霧氣時，音樂短暫放輕。',
  realm3_battle:'「踏雪」　短弓推進，雙簧管在山脊上揚起。',
  realm3_boss:'「極光之下」　低弦和圓號踏出巨獸的步伐。',
  realm4_battle:'「乘風」　輕快的長笛和弦樂穿過雲橋。',
  realm4_boss:'「日輪」　高低聲部互相追趕，銅管和定音鼓帶出決戰。'
 }
 const scenes={camp:'探索',battle:'戰鬥',boss:'首領'}
 const uses={camp:'抵達、趕路及整備。',battle:'進入交戰範圍。',boss:'首領出現後的戰鬥。'}
 for(const {id,role,ch,once} of Score.catalogue(Atlas.chapters)){
  const book=Atlas.chapters[ch],sample='music-'+id.replaceAll('_','-')
  const [,name,scene,detail]=songs.find(t=>t[0]===id)||[id,book.name+' · '+scenes[role],scenes[role],arrangements[id]||uses[role]]
  const source=id==='title'?'citadel/title/screen.js':'citadel/score.js'
  row('music:'+id,'audio','配樂',name,detail,{
   samples:[sample],tags:[scene,once?'單次':'循環'],
   links:book?['chapter:'+book.id]:id==='postwhale'?['boss:postwhale']:[],map:book?book.id+'-0-0':undefined,source})
 }
 for(const [event,{samples,gain,gap,priority}] of Object.entries(Foley.cues)){
  row('fx:'+event,'audio','動作',event,'',{samples,fields:[field('gain','相對音量',+(gain*100).toFixed(3),'%'),field('gap','重播間隔',gap,'毫秒'),field('priority','播放優先級',priority)],source:'citadel/foley.js'})
 }
 for(const [i,key] of Foley.beds.entries())row('bed:'+key,'audio','環境',Atlas.chapters[i]?.name||({harbor:'風渡城港灣',stream:'溪水',falls:'瀑布'}[key]||key),
  '循環環境聲',{samples:[key],source:'citadel/sound.js'})
 for(const [key,label] of Object.entries({zoom:'鏡頭',music:'音樂',effects:'音效',ambience:'環境聲',motion:'動態效果',numbers:'傷害數字',minimal:'簡約顯示',detail:'畫質',tips:'新手提示',touchBar:'觸控操作'})){
  const v=prefs[key]
  row('pref:'+key,'system','預設設定',label,'全新存檔的初始設定',{fields:[field(key,'初始值',typeof v==='number'?Math.round(100*v):v,typeof v==='number'?'%':'')],source:'citadel/settings.js'})
 }
 const g=Crossing.grove,c=Dungeons.curve
 row('curve:all','system','戰鬥','共同難度','所有玩家採用同一套戰鬥規則。章節、戰區及職業仍有各自的設定。',{
  fields:[field('life','敵人基礎生命倍率',c.life,'倍'),field('power','敵人基礎傷害倍率',c.power,'倍'),field('extra','戰區增援',c.extra,'隻')],links:['feature:combat'],source:'citadel/journey.js'})
 row('curve:grove','world','戰鬥','花溪遺跡巡隊','第二區兩翼支援，第三區加入衝鋒與火印。',{
  fields:[...[2,3].flatMap(v=>[field('pairs.'+v,'第 '+v+' 區增援隊形',g.pairs[v],'組'),field('breath.'+v,'第 '+v+' 區增援間隔',g.breath[v],'秒'),field('life.'+v,'第 '+v+' 區生命倍率',g.patrolLife[v],'倍')]),field('floor','首領前最低回復線',Math.round(100*g.restFloor),'%')],
  links:['chapter:brook','boss:brook:0','feature:combat'],map:'brook-0-0',source:'citadel/crossing.js'})
 row('control:stride','system','操作','翻滾與奔跑','輕按空白鍵翻滾，長按奔跑。',{
  fields:[field('bonus','奔跑速度加成',Math.round(Stride.bonus*100),'%')],links:['feature:control'],source:'citadel/pace.js'})
 const sections=[
  ['all','整體體驗',''],['intro','封面與載入','title/screen.js'],['first','新手引導','first-steps.js'],['control','操作與鏡頭','controls.js'],
  ['combat','戰鬥與難度','battle.js'],['bag','背包與拖放','packing.js'],['loot','戰利品與掉落','adventure8.js'],['progress','經濟與成長','voyage.js'],
  ['town','城鎮互動','town.js'],['route','地圖與導航','chart.js'],['end','終局與遠征','longway.js'],['duet','同屏合作','duet.js'],
  ['online','連線合作','ferry.js'],['save','存檔與載入','transfer.js'],['interface','介面與美術','interface.js'],
  ['text','文字與翻譯',''],['performance','效能與穩定性',''],['access','無障礙與易用性',''],['new','其他構想','']
 ]
 for(const [id,name,file] of sections)row('feature:'+id,'system','功能',name,id==='save'?
  '城鎮和清場時可匯出或預覽載入。戰鬥途中從存檔與旅程匯出戰況，載入後在城中接續。無法取得當前戰況時可備份本區出發點。':'',{source:file?'citadel/'+file:''})
 return {maps,rows,chapters:Atlas.chapters.map(({id,name})=>({id,name})),jobs:Object.fromEntries(jobs.map(k=>[k,guild[k].name]))}
}
module.exports=readGame
