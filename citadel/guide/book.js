'use strict'
// This page never opens a save or writes to browser storage. Use the exact masks,
// gem cut art, formulae, pair rules and workshop layouts from the adventure.
resetBag(undefined,false)
const el=id=>document.getElementById(id)
const detail=el('entry'), listEl=el('list'), query=el('query')
const narrowScreen=matchMedia('(max-width: 780px)')
const types={G:'技能',T:'質變',S:'輔助',W:'武器',A:'防具',R:'飾物',C:'補給',M:'素材',H:'信物'}
const allItems=Object.keys(types).flatMap(c=>Object.keys(db).filter(k=>k.startsWith(c)).sort())
const bookNames={skill:'技能融合',cut:'質變切割',support:'雙效輔助',gear:'裝備鍛造',material:'素材改造'}
const recipeList=books.flatMap(b=>b.rules.map(r=>({
 ...r,id:b.type+'-'+r.key,type:b.type,fee:costRules[r.key]||(b.cost?[b.cost,b.amount]:null),
 out:r.key==='brew'?'C01':r.out
})))
const studies=workshopCatalogue()
const blueprint=id=>pathPlan(studies[id].key,studies[id].role)
const whoText=keys=>keys.length===jobs.length?'全職業通用':keys.map(k=>profession(k).name).join('、')
const sharesClass=(a,b)=>ownerOf(a).some(k=>canWear(b,k))
// Same five schools, activation tests, weapons and compatible sockets as
// the road. The visitor only edits objects owned by this guide.
const schools=Object.fromEntries(jobs.flatMap(role=>Schools.list[role].map((spec,n)=>{
 const [name,base,cut,support]=spec,[chord,beat]=Resonance.book[role][n]
 const starters=guild[role].kit.filter(b=>Schools.fit(b.id).includes(n))
 const weapons=starters.flatMap(b=>b.items)
 const holders=[...new Set([...weapons,...guild[role].signature,...allItems])]
  .filter(id=>canWear(id,role)&&accepts(cut,{id}))
 return [role+'-'+n,{spec,role,name,base,cut,support,chord,beat,holders,starters}]
})))
const sections={path:['試配',Object.keys(studies)],school:['流派',Object.keys(schools)],item:['物品',allItems],recipe:['合成',recipeList.map(r=>r.id)],sky:['天賦',wings]}
const recipeFor=k=>recipeList.find(r=>r.id===k)
const titleFor=id=>db[id].name
const sources={}
for(const [id,src] of Object.entries(illustrations)){
 const [format,payload]=src.split(',')
 if(format!=='data:image/png;base64'&&format!=='data:image/webp;base64')throw Error('Invalid illustration '+id)
 const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
 sources[id]=URL.createObjectURL(new Blob([bytes],{type:format.slice(5,-7)}))
}
const guideIcons={}
preloadItems((id,url)=>{
 const im=guideIcons[id]=new Image()
 im.src=sources[id]||'../'+url
})
const img=(id,cls='')=>'<img class="'+cls+'" src="'+guideIcons[id].src+'" alt="" draggable="false">'
const span=(s,cls='')=>'<span class="'+cls+'">'+s+'</span>'
const coord=(x,y)=>String.fromCharCode(65+x)+(y+1)
const joinIds=arr=>arr.filter(Boolean).map(i=>i+' '+titleFor(i)).join(' ')
const contains=(q,a)=>q.every(p=>a.toLowerCase().includes(p))
const recipeInvolves=(r,id)=>id===r.fee?.[0]||id===r.out||
 (r.key==='level'?'WAR'.includes(id[0]):r.key==='infuse'?id[0]==='G':r.key==='sew'?id[0]==='A':id===r.a||id===r.b)
const zoneInfo=k=>Object.values(sky).find(i=>i[5]===k)
const fullBag=k=>{
 const plan=studies[k]
 const bag=plan.list.map(([id,x,y,cut,r])=>({...make(id,x,y),cut,r}))
 if(plan.mate){bag[0].mate=bag[1].uid;bag[1].mate=bag[0].uid}
 return bag
}
const partsOf=k=>studies[k].list.flatMap(([id,,,cut])=>[id,cut]).filter(Boolean)
const partners=(id,j)=>{
 if(!sharesClass(id,j))return false
 const a=make(id),b=make(j),[s,g]=skill(a)?[b,a]:[a,b]
 if(!skill(g)||!gear(s)&&!support(s))return false
 const pos=offsets(s).sort((m,n)=>n[0]-m[0])[0],pos2=offsets(g).sort((m,n)=>m[0]-n[0])[0]
 g.x=1+pos[0]-pos2[0];g.y=pos[1]-pos2[1]
 return s.id==='S12'||supports(s,g,[s,g])||gearLink(s,g)||pathHint(g,s)
}
const relevantPaths=id=>Object.keys(studies).filter(k=>partsOf(k).includes(id)||studies[k].reserve===id||blueprint(k).skillIds.includes(id)||blueprint(k).ids.includes(id))
const itemDetails=id=>equipmentText(make(id))||''
const professions=Object.fromEntries(jobs.map(k=>[k,profession(k).name]))
const filters={path:professions,school:professions,item:types,recipe:bookNames,sky:{}}
const route=(section,id)=>'#'+section+'/'+id
const href=(kind,id,body,cls='',attrs='')=>'<a class="'+cls+'" href="'+route(kind,id)+'" '+attrs+'>'+body+'</a>'
const pill=id=>href('item',id,img(id)+titleFor(id),'pill')
const smallLink=(kind,id,txt)=>href(kind,id,txt+' <b aria-hidden="true">›</b>','more')
const pills=ids=>'<div class="pills">'+ids.map(pill).join('')+'</div>'
const tagList=a=>'<div class="tags">'+a.map(t=>span(t)).join('')+'</div>'
const subTitle=txt=>'<h3>'+txt+'</h3>'
const group=(txt,html)=>html?'<section>'+subTitle(txt)+html+'</section>':''
const rect=(item,rows)=>'grid-area:'+(item.y+1)+' / '+(item.x+1)+' / span '+rows.length+' / span '+rows[0].length
const emptyState='<div class="quiet">沒有相符項目。<button id="resetQuery">清除篩選</button></div>'
const routeState=Object.fromEntries(Object.keys(sections).map(key=>[key,{kind:'',term:'',prev:sections[key][1][0],scroll:0}]))
let page='',current='',bag=[],chosen=0,rot=0,level=1
const textIndex={path:{},school:{},recipe:{},item:{},sky:{}}
for(const [key,s] of Object.entries(schools)){
 textIndex.school[key]=[guild[s.role].name,s.name,s.base,s.chord,s.beat,...s.starters.map(b=>b.name),joinIds([s.cut,s.support,...s.holders])].join(' ')
}
for(const k in studies){
 const p=paths[studies[k].key],t=studies[k]
 textIndex.path[k]=[profession(t.role).name,discipline(t.role,t.stance).name,...p.slice(0,4),t.hint,joinIds([...partsOf(k),t.reserve,...blueprint(k).skillIds,...blueprint(k).ids])].join(' ')
}
for(const id of allItems)textIndex.item[id]=[id,titleFor(id),whoText(ownerOf(id)),itemDetails(id),types[id[0]],...db[id].tags,cuts[id]?cutDescription(id):''].join(' ')
for(const r of recipeList)textIndex.recipe[r.id]=[bookNames[r.type],r.name,r.effect,joinIds(allItems.filter(id=>recipeInvolves(r,id)))].join(' ')
for(const k of wings)textIndex.sky[k]=[sky[k][0],sky[k][4],trails[k].name,trails[k].rule,...zoneInfo(k)].join(' ')
const packName=r=>r.key==='level'?'同款同級裝備 × 2':r.key==='infuse'?'技能 ＋ 魔晶砂 × 3':r.key==='sew'?'防具 ＋ 金線軸':r.key==='brew'?'露草 × 2':titleFor(r.a)+' ＋ '+titleFor(r.b)
function row(kind,k){
 let title,txt,art
 if(kind==='path'){
  const p=paths[studies[k].key],t=studies[k].list
  title=profession(studies[k].role).name+'　'+p[0];txt=titleFor(t[0][0])+' ＋ '+titleFor(t[1][0]);art=img(t[0][0])+img(t[1][0],'second')
 }else if(kind==='school'){
  const s=schools[k]
  title=guild[s.role].name+'　'+s.name;txt=s.chord+' · '+s.starters.map(b=>b.name).join('、')
  art=img(s.cut)+img(s.support,'second')
 }else if(kind==='recipe'){
  const r=recipeFor(k);title=r.name;txt=packName(r);art=r.out?img(r.out):img(r.a)+img(r.b,'second')
 }else if(kind==='item'){
  title=titleFor(k);txt=types[k[0]]+'　'+k;art=img(k)
 }else{
  title=sky[k][0];txt=trails[k].name;art=img(sky[k][1])
 }
 return href(kind,k,span(art,'thumb')+span('<strong>'+title+'</strong><small>'+txt+'</small>','labels')+span('›','chevron'),'choice','data-id="'+k+'"')
}
function tabs(){
 document.querySelector('nav').innerHTML=Object.entries(sections).map(([key,[name,ids]])=>
  href(key,routeState[key].prev,name+span(ids.length),'tab',key===page?'aria-current="page"':'')).join('')
}
function populate(){
 const q=query.value.toLowerCase().trim().split(/\s+/).filter(Boolean),view=routeState[page]
 view.term=query.value
 const records=sections[page][1].filter(k=>(!view.kind||(page==='recipe'?recipeFor(k).type:page==='path'?studies[k].role:page==='school'?schools[k].role:k[0])===view.kind)&&contains(q,textIndex[page][k]))
 listEl.innerHTML=records.map(k=>row(page,k)).join('')||emptyState
 const filtersEl=el('categories'),entries=Object.entries(filters[page])
 filtersEl.innerHTML=entries.length?[['','全部'],...entries].map(([id,n])=>'<button data-select="'+id+'" aria-pressed="'+(view.kind===id)+'">'+n+'</button>').join(''):''
 listEl.querySelectorAll('a').forEach(a=>a.setAttribute('aria-current',a.dataset.id===current?'true':'false'))
 if(el('resetQuery'))el('resetQuery').onclick=()=>{query.value=view.kind='';populate();query.focus()}
}
function headline(kicker,name,extra=''){
 return '<div class="title"><div><small>'+kicker+'</small><h2>'+name+'</h2></div>'+extra+'</div>'
}
function go(){
 const [section,id]=location.hash.slice(1).split('/')
 const valid=Object.hasOwn(sections,section)&&sections[section][1].includes(id)
 const previous=page
 if(previous)routeState[previous].scroll=listEl.scrollTop
 page=valid?section:'path';current=valid?id:'cinder'
 const state=routeState[page]
 state.prev=current;rot=0;level=1;chosen=0
 if(page==='path'){
  job=studies[current].role;run.stance=studies[current].stance;bag=fullBag(current)
 }
 query.value=state.term
 query.placeholder={item:'搜尋名稱、編號或標籤',path:'搜尋試配、裝備或技能',school:'搜尋職業、招式或寶石',recipe:'搜尋成品、原料或效果',sky:'搜尋區域、試煉或天賦'}[page]
 tabs();populate()
 if(!listEl.querySelector('[aria-current=true]')&&(previous!==page||!narrowScreen.matches)){
  query.value='';state.kind='';populate()
 }
 listEl.scrollTop=state.scroll
 const active=listEl.querySelector('[aria-current=true]')
 if(active&&!narrowScreen.matches){
  const r=active.getBoundingClientRect(),s=listEl.getBoundingClientRect()
  if(r.top<s.top||r.bottom>s.bottom)listEl.scrollTop+=r.top-s.top-40
 }
 document.title=(page==='path'?paths[studies[current].key][0]:page==='item'?titleFor(current):page==='school'?schools[current].name:page==='sky'?sky[current][0]:recipeFor(current).name)+' · 五境圖鑑'
 document.body.classList.toggle('show-detail',narrowScreen.matches&&valid)
 repaint()
 detail.scrollTop=0
 window.scrollTo(0,0)
}
function repaint(){
 detail.innerHTML='<button class="return" data-back>‹　'+sections[page][0]+'目錄</button>'+({path:renderPath,school:renderSchool,item:renderItem,recipe:renderRecipe,sky:renderSkyEntry}[page])(current)
 if(page==='path')selectPiece(chosen)
 if(page==='school')checkChord()
}

const axisText=(str,cls)=>'<div class="axis '+cls+'">'+[...str].map(x=>span(x)).join('')+'</div>'
function grid(items,k){
 const marks=[]
 const focus=k?null:pathLinks(items)[studies[current].key]
 const focusPoints=new Set()
 if(focus)for(const i of cells(focus.i))for(const j of cells(focus.w)){
  if(Math.abs(i[0]-j[0])+Math.abs(i[1]-j[1])!==1)continue
  focusPoints.add('<span class="bond" style="left:'+((i[0]+j[0]+1)*6.25)+'%;top:'+((i[1]+j[1]+1)*100/14)+'%">◆</span>')
 }
 const slots=Array.from({length:56},(_,j)=>{
  const x=j%8,y=Math.floor(j/8),i=at(x,y,null,items),z=region(x,y)
  const style='style="grid-area:'+(y+1)+' / '+(x+1)+'"'
  if(i){
   const p=items.indexOf(i)
   const leading=offsets(i)[0]
   return '<button class="sq tile" '+style+' data-piece="'+p+'" aria-label="'+coord(i.x,i.y)+' '+titleFor(i.id)+'" '+(i.x+leading[0]===x&&i.y+leading[1]===y?'':'tabindex="-1"')+'></button>'
  }
  const tint=!z?'':k===z?'lit':k?'dim':''
  return '<span class="sq '+tint+'" '+style+'>'+(k===z&&z?'◆':'')+'</span>'
 }).join('')
 items.forEach((i,p)=>{
  const shape=mask(i),aspect=shape[0].length/shape.length
  const fix=i.r%2?'width:'+(100/aspect)+'%;height:'+(100*aspect)+'%;':'width:100%;height:100%;'
  const art=img(i.id).replace('<img','<img style="'+fix+'max-width:none;max-height:none;transform:'+itemTransform(i,items)+'"')
  marks.push('<span data-figure="'+p+'" class="tileArt" style="'+rect(i,shape)+'">'+art+'</span>')
  if(i.cut){
   const [x,y]=offsets(i).at(-1)
   marks.push('<span class="stone" style="grid-area:'+(i.y+y+1)+' / '+(i.x+x+1)+'">'+img(i.cut)+'</span>')
  }
 })
 return '<div class="chess">'+axisText('ABCDEFGH','cols')+axisText('1234567','rows')+'<div class="board">'+slots+marks.join('')+[...focusPoints].join('')+'</div></div>'
}
function renderPath(k){
 const [name,cat,,desc]=paths[studies[k].key],p=studies[k],{i,w}=pathLinks(bag)[p.key]
 const needs=[...new Set(bag.flatMap(o=>cells(o).map(([x,y])=>region(x,y))).filter(Boolean))]
 const layout=grid(bag)
 const pair=fusion(bag[0],bag)
 return headline(profession(p.role).name+'　·　'+discipline(p.role,p.stance).name+'　·　'+cat,name, '<button data-default class="restore">還原配置</button>')+
 '<p class="lead">'+desc+'</p><div class="spread"><div>'+layout+
 '<p class="caption">◆ '+titleFor(i.id)+' 與 '+titleFor(w.id)+' 共邊<br>點選拼圖可查看效果</p></div><div id="inspector" aria-live="polite"></div></div>'+
 group('原配置的試戰手法','<p>'+p.hint+'</p><div class="pills">'+(pair?smallLink('recipe','skill-'+pair.key,'技能融合　'+pair.name):'')+pill(p.reserve)+span('備用拼圖','label')+'</div>')+
 group('在冒險中排出這套配置','<p>可用'+blueprint(k).skillIds.map(titleFor).join('或')+'，搭配下列其中一件裝備。兩件拼圖須共用至少一條格邊。</p>'+pills(blueprint(k).ids)+
 '<p>'+(needs.length?'照圖擺放需開通下列區域。':'這套配置用到的格子已在開局解鎖。')+'</p><div class="pills">'+needs.map(z=>smallLink('sky',z,sky[z][0])).join('')+'</div>')+
 '<p class="note">首章通關後，按 T 選「'+name+'」的「試配」即可借用原配置。這裡的改動只供比較。</p>'
}
function selectPiece(p,focus=false){
 chosen=p
 const i=bag[p]
 const s=skill(i)?stats(i,bag):null
 const paired=bag.filter(o=>o!==i&&edge(o,i)&&(supports(o,i,bag)||supports(i,o,bag)||gearLink(o,i)||gearLink(i,o)||pathHint(o,i)||pathHint(i,o)||o.mate===i.uid))
 detail.querySelectorAll('[data-piece]').forEach(button=>{
  const own=+button.dataset.piece===p
  button.classList.toggle('partner',paired.includes(bag[button.dataset.piece]))
  button.setAttribute('aria-pressed',own)
 })
 detail.querySelectorAll('[data-figure]').forEach(icon=>icon.classList.toggle('chosen',+icon.dataset.figure===p))
 const cutsHere=Object.keys(cuts).filter(k=>accepts(k,i))
 const cards=cutsHere.length?'<div class="swatches"><button data-gem="" aria-pressed="'+(!i.cut)+'">無</button>'+cutsHere.map(k=>
 '<button data-gem="'+k+'" aria-pressed="'+(i.cut===k)+'">'+img(k)+titleFor(k)+'</button>').join('')+'</div>':''
 const selectedCut=i.cut?'<p class="stoneText">'+cuts[i.cut][2]+' '+smallLink('item',i.cut,'查看'+titleFor(i.cut))+'</p>':''
 const statsText=s?'<strong class="measure">'+statLine(s)+'</strong>'+(extraLine(s)?span(extraLine(s),'caption'):''):''
 el('inspector').innerHTML='<div class="pieceLine">'+span(coord(i.x,i.y),'coord')+'<b>'+titleFor(i.id)+'</b>'+smallLink('item',i.id,'詳情')+'</div>'+
  statsText+(!s||!i.cut?'<p>'+equipmentText(i)+'</p>':'')+
  (cards?'<h4>試換質變</h4>'+cards+selectedCut:'')+
  (paired.length?'<h4>共邊配搭</h4>'+pills(paired.map(o=>o.id)):'<p class="caption">沒有共邊加成</p>')
 if(focus)el('inspector').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
}
function renderSchool(k){
 const s=schools[k],role=guild[s.role]
 const options=s.holders.map(id=>'<option value="'+id+'">'+titleFor(id)+'</option>').join('')
 const toggle=(tag,id,caption)=>'<button type="button" data-chord="'+tag+'" aria-pressed="true">'+
  img(id)+'<span><b>'+titleFor(id)+'</b><small>'+caption+'</small></span></button>'
 const two=recipeList.find(r=>r.out===s.cut&&r.type==='cut')
 return headline(role.name+'　·　流派',s.name,span('推薦　'+s.starters.map(b=>b.name).join('、'),'price'))+
  '<p class="lead">'+s.base+'</p>'+
  '<div class="chord">' +
   '<div class="chordSetup"><label>'+img(s.holders[0],'socketArt')+'<select aria-label="選擇可鑲嵌的物品" id="socketHost">'+options+'</select></label>'+
   toggle('cut',s.cut,'鑲入物品')+toggle('support',s.support,'放入背包')+'</div>'+
   '<div class="chordResult" aria-live="polite"><small>流派共鳴</small><h3>'+s.chord+'</h3><p id="chordAction"></p></div>'+
   '<p class="caption">點寶石可試裝或取下。輔助須放在背包，放進暫存格便會失效。</p>'+
  '</div>'+
  '<div class="pills">'+pill(s.cut)+pill(s.support)+(two?smallLink('recipe',two.id,'切割配方'):'')+'</div>'+
  group('借裝試招','<p>通過兩區後，單人回城按 <kbd>Shift</kbd> ＋ <kbd>H</kbd>。選「'+s.name+'」，展開「共鳴 · '+s.chord+'」即可試招。退出後會還原原來的裝備。</p>')+
  group(role.name+'的其他流派',Object.keys(schools).filter(id=>schools[id].role===s.role&&id!==k).map(id=>row('school',id)).join(''))
}
function checkChord(){
 const s=schools[current],host=el('socketHost')
 host.onchange=checkChord
 detail.querySelector('.socketArt').src=guideIcons[host.value].src
 const cut=detail.querySelector('[data-chord=cut]').getAttribute('aria-pressed')==='true'
 const support=detail.querySelector('[data-chord=support]').getAttribute('aria-pressed')==='true'
 const trial=[{id:host.value,cut:cut&&accepts(s.cut,{id:host.value})?s.cut:null}]
 if(support)trial.push({id:s.support})
 const ready=Resonance.ready(s.spec,trial)
 const card=detail.querySelector('.chordResult')
 card.dataset.ready=String(ready)
 card.querySelector('small').textContent=ready?'每三次主攻命中':'尚未共鳴'
 el('chordAction').textContent=ready?s.beat:[
  !cut?'把「'+titleFor(s.cut)+'」鑲入「'+titleFor(host.value)+'」':'',
  !support?'將「'+titleFor(s.support)+'」放入背包':''
 ].filter(Boolean).join('，再')+'。'
}
function renderItem(id){
 const i=make(id),d=db[id],c=id[0],mat=c==='M'
 i.l=level;i.r=rot
 const shape=mask(i)
 const possible=Object.keys(cuts).filter(k=>accepts(k,i))
 const hosts=c==='T'?allItems.filter(k=>accepts(id,make(k))):[]
 const matches=allItems.filter(j=>partners(id,j))
 const relevant=recipeList.filter(r=>recipeInvolves(r,id)).sort((a,b)=>Number(b.out===id)-Number(a.out===id))
 const equipped=gear(i)
 const indicator=c==='H'?'第 '+Number(id.slice(1))+' 章 · 永久信物 · '+d.area+' 格':mat?'材料庫':(c==='T'?'鑲嵌後不佔格':d.area+' 格')+'　·　'+(c==='C'?'消耗品':'戰區拾取只限本趟')
 const visual='<div class="itemArt"><div style="transform:rotate('+rot*90+'deg)">'+img(id)+'</div></div>'
 const stencil=mat?'':'<div class="shape" aria-label="目前格形" style="grid-template-columns:repeat('+shape[0].length+',1fr)">'+shape.join('').split('').map(v=>span('','mask'+v)).join('')+'</div>'
 const controls='<div class="pills">'+(!mat&&d.area>1?'<button class="restore" data-rotate>↻　旋轉</button>':'')+(equipped?['一階','二階','三階'].map((n,k)=>'<button data-level="'+(k+1)+'" aria-pressed="'+(level===k+1)+'">'+n+'</button>').join(''):'')+'</div>'
 return headline(id+'　·　'+types[c],d.name,span(indicator,'price'))+
 '<div class="sample">'+visual+stencil+'<div>'+tagList([whoText(ownerOf(id)),...d.tags])+'<p>'+equipmentText(i)+'</p>'+
 (skill(i)?'<strong class="measure">'+statLine(stats(i,[i]))+'</strong>':'')+controls+'</div></div>'+
 group(c==='T'?'可以裝到':'可用質變',possible.length?pills(possible):hosts.length?pills(hosts):'')+
 group('共邊配搭',matches.length?pills(matches)+(id==='S12'||matches.includes('S12')?'<p class="caption">「共鳴」這顆輔助寶石，須同時貼住兩塊不同技能，才能強化兩者。</p>':''):'')+
 group('關聯配方',relevant.map(r=>row('recipe',r.id)).join(''))+
 group('流派共鳴',Object.keys(schools).filter(k=>[schools[k].cut,schools[k].support].includes(id)).map(k=>row('school',k)).join(''))+
 group('工坊試配',relevantPaths(id).map(k=>row('path',k)).join(''))+
 (mat?'<p class="note">'+({M01:'每區獲得一份。',M02:'每 3 區獲得一份。',M03:'通過奇數區獲得一份。',M04:'第 2 區起，每 4 區獲得一份。'})[id]+'</p>':
 '<p class="note">戰區四選一的物品只在本趟生效。擊敗章末首領後，標有「收藏」的戰利品可帶回城。</p>')
}

const generic={level:'兩件同款、同級的武器、防具或飾物，先取下鑲石。',infuse:'任選一塊未經魔晶砂淬鍊的技能。',sew:'任選一件還沒有護符的防具。',brew:'露草存放在材料庫。這項配方不需要共邊。'}
const bookIntro={gear:'兩件裝備必須共邊且沒有鑲石。合成後繼承較高的階級。',skill:'保留兩塊技能拼圖。需要共邊才能啟用融合，拆解會歸還虹晶簇。',support:'兩顆單效輔助須共邊。合成後只佔一格，兩種效果分別按相鄰的技能判定。',cut:'兩顆單效輔助須共邊。切割後，將質變寶石直接拖到相容物品上。'}
const ingredient=(id,n)=>href('item',id,img(id)+span(titleFor(id)+(n>1?' × '+n:'')),'ingredient')
function renderRecipe(k){
 const r=recipeFor(k),b=r.type
 const hint=generic[r.key]||bookIntro[b],total=r.out
 const fee=r.fee
 const parts=generic[r.key]?({level:[span('兩件同款同級裝備')],infuse:[span('一塊技能')],sew:[span('一件防具')],brew:[]})[r.key]:[ingredient(r.a),ingredient(r.b)]
 if(fee)parts.push(ingredient(...fee))
 const eligible=generic[r.key]?allItems.filter(id=>recipeInvolves(r,id)&&id[0]!=='M'&&id!==r.out):[]
 const kits=Object.keys(studies).filter(k=>b==='skill'?pairKey(...studies[k].list.slice(0,2).map(row=>row[0]))===r.key:r.out&&partsOf(k).includes(r.out))
 const additional=b==='support'?[...new Set([r.a,r.b].flatMap(s=>allItems.filter(id=>partners(s,id))))]:[]
 return headline(whoText(jobs.filter(j=>usableRule(r,j)))+'　·　'+bookNames[b],r.name,span('遊戲中按 C','price'))+
 '<div class="formula">'+parts.join('<b>＋</b>')+'<b>→</b>'+(total?ingredient(total):span(r.name,'result'))+'</div>'+
 '<p class="lead">'+r.effect+'</p><p>'+hint+'</p>'+
 group('適用物品',eligible.length?pills(eligible):'')+
 group('可鑲嵌於',b==='cut'?pills(allItems.filter(id=>accepts(total,make(id)))):'')+
 group('至少可觸發其中一種輔助的技能',additional.length?pills(additional):'')+
 group('工房配置',kits.map(z=>row('path',z)).join(''))+
 (fee?'<p class="note">素材由波次結算取得，存放在合成表，無需佔用棋盤格。</p>':'')
}
function renderSkyEntry(k){
 const t=trails[k],info=sky[k],tal=zoneInfo(k)
 const uses=Object.keys(studies).filter(key=>fullBag(key).some(i=>cells(i).some(([x,y])=>region(x,y)===k)))
 return headline('背包試煉',info[0],span('永久增加 5 格','price'))+
 '<p class="lead">'+info[4]+'</p><div class="spread"><div>'+grid([],k)+'<p class="caption">◆ 解鎖後開放的格子</p></div>'+
 '<div class="tale"><small>'+('完成第 '+Math.max(t.lock,2)+' 區後開放')+'</small><h3>'+t.name+'</h3><p>'+t.time+' 秒內'+t.rule+'。通過試煉即可永久開通這一區。</p><h4>進階天賦　·　4 天賦點</h4><p>'+img(tal[1],'inline')+'<b>'+tal[0]+'</b></p><p>'+tal[4]+'</p></div></div>'+
 group('其他開通方式','<p>按 N 進入天賦。優先使用擴充券。沒有券時，擴充四次依次需要 3、4、5、6 點。找回風渡城的五封信，或通過第 3、7、11 區，可得擴充券。</p>')+
 group('用到本區的工房配置',uses.map(p=>row('path',p)).join(''))
}
query.addEventListener('input',()=>{listEl.scrollTop=0;populate()})
el('categories').onclick=e=>{
 const button=e.target.closest('[data-select]')
 if(!button)return
 routeState[page].kind=button.dataset.select
 listEl.scrollTop=0;populate()
 el('categories').querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
const showList=()=>{
 document.body.classList.remove('show-detail')
 window.scrollTo(0,0)
 const link=listEl.querySelector('[aria-current=true]')
 if(link)link.scrollIntoView({block:'nearest'})
}
document.addEventListener('click',e=>{
 const tab=e.target.closest('nav a')
 if(tab&&narrowScreen.matches){
  e.preventDefault()
  const change=tab.hash!==location.hash
  if(change)history.pushState(null,'',tab.hash)
  go();showList();return
 }
 const choice=e.target.closest('a.choice')
 if(choice&&choice.hash===location.hash){e.preventDefault();go();return}
 const button=e.target.closest('button')
 if(!button||!detail.contains(button))return
 const data=button.dataset
 if('back' in data){showList();return}
 if('chord' in data){
  button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'))
  checkChord();return
 }
 if('piece' in data){selectPiece(+data.piece);return}
 if('gem' in data){
  const active=bag[chosen]
  if(data.gem)active.cut=data.gem
  else delete active.cut
  const tile=detail.querySelector('.board')
  tile.parentElement.outerHTML=grid(bag)
  selectPiece(chosen,true)
  return
 }
 let restore=''
 if('rotate' in data){rot=(rot+1)%4;restore='[data-rotate]'}
 if('level' in data){level=+data.level;restore='[data-level="'+level+'"]'}
 if('default' in data){bag=fullBag(current);chosen=0;restore='[data-default]'}
 if(restore){repaint();detail.querySelector(restore).focus({preventScroll:true})}
})
window.addEventListener('hashchange',go)
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&narrowScreen.matches&&document.body.classList.contains('show-detail'))showList()
 if(e.key==='/'&&document.activeElement!==query&&!(e.ctrlKey||e.metaKey||e.altKey)){
  e.preventDefault();if(narrowScreen.matches)showList()
  query.focus()
 }
})
narrowScreen.addEventListener('change',go)
go()
