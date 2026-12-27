'use strict'
// The expedition, training room and exported field guide all use this table.
// A recipe enhances the equipped school. It never changes a weapon or consumes
// the support, and its follow-up hits do not count towards another activation.
const Resonance=(()=>{
 const book={
  knight:[
   ['迎浪','震開面前敵人。命中人數越多，護盾越厚。'],
   ['歸航','盾沿三角路線飛回。接盾時自己獲盾，附近同伴可擋一次攻擊。'],
   ['燈芯','在你與目標之間點出一條火路，連燒三次。'],
   ['十字槍','向前貫穿，再從目標側面夾擊。'],
   ['城門','留下守圈。留在圈內得盾，離圈則震退追兵。']],
  warrior:[
   ['逐浪','跟著你的腳步連掃三圈，最後一圈擊退。'],
   ['分水嶺','在目標處開裂，兩支裂隙向斜前方延伸。'],
   ['紅熱','震開貼身敵人，加快接下來 1.4 秒的主攻。'],
   ['飛紅','撕開目標傷口，將傷口濺到附近敵人身上。'],
   ['破堤','向前擊出拳風。稍後從你所在的位置補出更寬的一拳。']],
  mage:[
   ['霜花','凍住小怪，再從受擊處碎出冰片。'],
   ['引雷','閃電從目標起跳，在最多四名其他敵人之間傳遞。'],
   ['三星落','第一顆隕石落在目標處，兩顆小隕石落在左右兩側。'],
   ['雙子','兩隻光靈伴你左右，各向近敵連射兩次。'],
   ['潮汐','連吸三次，把敵人拉入中心再引爆。']],
  ranger:[
   ['雙軌','雙箭並行穿透，折返時瞄準你移動後的位置。'],
   ['滿弓','向四周射出十二支穿透箭，每名敵人最多中一箭。'],
   ['青煙','在目標腳下留下毒霧，分三次傷害踏入的敵人。'],
   ['夾道','在目標及身後各留一個陷阱，踩中便凍住附近小怪。'],
   ['燕返','左右兩側各出一箭，先交於目標，再飛回你身邊。']],
  assassin:[
   ['追魂','從背後出刀，再繞到另一名近敵身後。落單的目標會再吃一刀。'],
   ['對鏡','兩道劍影從目標兩側依次橫斬，封鎖退路。'],
   ['風車','八道飛鏢向外散開，再朝你現在的位置收回。'],
   ['縫影','在原地留下影子，稍後以影線連起你、影子與目標。'],
   ['蛇蛻','引爆毒印，稍後更大一圈毒霧會令敵人緩速。']]
 }
 const current=()=>book[job][Schools.at()]
 const parts=([,,cut,support]=Schools.info(),bag=inventory)=>[equippedCut(cut,bag),active(support,bag)]
 const ready=(row,bag)=>parts(row,bag).every(Boolean)
 // Reserve at most one fitting piece when returning players can pursue
 // their chosen school. Skipping an offer leaves the following hand free.
 function seek(pool){
  if(!profile.completed||!Voyage.ready('cuts')||wave<3||ready())return []
  const [,,cut,support]=Schools.info()
  const [socketed,carried]=parts()
  const last=run.lastShelves?.at(-1)||[]
  if(socketed)return !last.includes(support)&&!active(support,owned())?[support]:[]
  if(active(cut,owned()))return []
  if(Adventure8.host(cut))return !last.includes(cut)?[cut]:[]
  if(!carried&&wave%3!==0)return []
  // The host must be wearable and socketable for THIS character. Prefer a
  // new shape over a spare of something whose socket is already occupied.
  const hosts=pool.filter(id=>accepts(cut,{id})&&!last.includes(id))
  const fresh=hosts.filter(id=>!active(id,owned()))
  return fresh.length?fresh:hosts
 }
 function completes(plan){
  if(!plan||!Techniques.enabled()||ready())return false
  const [,,cut,support]=Schools.info()
  return plan.i.id===cut&&!!plan.host&&active(support)||
   plan.i.id===support&&!!(plan.q||plan.edit?.kept)&&equippedCut(cut)
 }
 function brief(){
  const [name,move]=current()
  return name+' · '+move.split(/[，。]/)[0]
 }
 function describe(i,plan){
  if(!Techniques.enabled()||!Voyage.ready('cuts'))return ''
  const [,,cut,support]=Schools.info(),[name,move]=current()
  if(i.cut!==cut&&i.id!==cut&&i.id!==support){
   if(!ready()&&!Adventure8.host(cut)&&!equippedCut(cut)&&accepts(cut,i)&&!i.cut)
    return '可鑲'+db[cut].name+'，配'+db[support].name+'觸發'+name
   return ''
  }
  if(completes(plan)||ready())return name+' · 每三次主攻命中，'+move
  if(i.id===support)return name+' · '+(equippedCut(cut)?'放進背包':'還需鑲上'+db[cut].name)
  return name+' · '+(active(support)?'鑲好後生效':'還需帶上'+db[support].name)
 }
 // Populate the disposable practice bag only after Lodge captured the
 // caller's ids, undo history and map. No synthetic item touches the vault.
 function borrow(){
  if(!lab?.rehearsal18)return
  const [,,cut,support]=Schools.info()
  const match=inventory.find(i=>i.cut===cut)||Adventure8.host(cut)
  const arm=handPiece()?.id||discipline().items[0]
  inventory=[]
  const put=id=>{
   const item=vacancy(make(id))
   inventory.push(item)
   return item
  }
  const hand=put(arm)
  const id=match?.id||(accepts(cut,hand)?arm:Object.keys(db).find(k=>canWear(k)&&accepts(cut,{id:k})))
  const host=id===arm?hand:put(id)
  host.cut=cut;put(support)
  run.order=[];run.flourish=3
 }
 function start(a,h,p,d,uid){
  if(!ready())return
  if(window.Tide?.flight())TideRelay.main(p,h,d,uid)
  a.chords18??=[]
  a.chords18.push({h,p,d,uid,i:0,at:elapsedFight})
  if(!(a.rang18>elapsedFight)){
   sound('resonance',p.x)
   if(!a.rang18||!prefs.minimal)effect('gift',p.x,p.y-78,.68,{str:current()[0],color:a.c})
   a.rang18=elapsedFight+2
  }
 }
 const point=(o,d,f,r=0)=>({x:o.x+d.x*f-d.y*r,y:o.y+d.y*f+d.x*r})
 function spot(o,d,f,r=0){
  const t=point(o,d,f,r);stopAtWall(o,t,.14);return t
 }
 function nearby(p,r){
  return nearest(p).filter(m=>!m.crystal&&!m.practiceHidden&&dist(p,m)<=r&&clearShot(p,m,.1))
 }
 // Return the delay to the next beat. Plain coordinates, uids and counters
 // keep shots, traps and direction changes intact across a live checkpoint.
 function beat(a,z){
  const {h,p,d,uid}=z,i=z.i++,color=a.c,name=book[job][Schools.at()][0]
  const touched=new Set()
  const mark=(m,mul,kind='',center=h)=>{
   // Converging beams share one hit per beat, including at point blank.
   if(touched.has(m))return
   touched.add(m)
   if(kind==='ice'&&m.k!==3)m.frozen=Math.max(m.frozen,.58)
   if(kind==='pull')shove(m,p,-Math.min(37,dist(m,p)*.7))
   if(kind==='push')shove(m,center,58,.2)
   if(kind==='poison')m.venom=elapsedFight+1.45
   if(kind==='wound'&&m.uid!==uid)m.wound=Math.min(2,(m.wound||0)+1)
   hit(m,a.p*mul,color,kind==='ice'||kind==='slow'?.42:0,null,name)
  }
  const ring=(pos,r,life=.31)=>effect('nova',pos.x,pos.y,life,{r,inner:r*.67,color})
  const pulse=(pos,r,mul,kind='')=>{
   ring(pos,r);for(const m of nearby(pos,r))mark(m,mul,kind,pos)
  }
  const flash=(from,to,bolt=false)=>{
   effect(bolt?'bolt':'missile',from.x,from.y-31,.22,{tx:to.x,ty:to.y-31,flight:.11,color,lift:31,targetLift:31})
  }
  const blade=(from,aim,mul,w=35,kind='')=>{
   const to=loc(aim);stopAtWall(from,to,.14)
   flash(from,to)
   for(const m of nearby(from,dist(to,from)+w))if(along(m,from,to)<w)mark(m,mul,kind)
   return to
  }
  switch(a.id){
   case 'knight0':{
    ring(h,173)
    for(const m of nearby(h,173))if((m.x-h.x)*d.x+(m.y-h.y)*d.y>=-10)mark(m,1.25,'push')
    schoolShield(3+Math.min(4,touched.size)*2,2.2)
    break
   }
   case 'knight1':{
    const turn=spot(p,d,0,109)
    if(!i)blade(h,p,.65,52)
    else if(i===1)blade(p,turn,.5,48)
    else{
     if(!clearShot(turn,hero,.14)){blade(turn,hero,.62);break}
     blade(turn,hero,.68,52);schoolShield(7,2.8)
     const friend=Duet.actor()
     if(friend?.hp>0&&dist(friend,hero)<200&&clearShot(friend,hero,.1)){
      friend.ward=Math.max(friend.ward,2.8);flash(hero,friend);ring(friend,51)
     }
     break
    }
    return .16
   }
   case 'knight2':
    blade(h,p,.61,61);sparkle(p.x,p.y,'#ffad5f',4)
    if(i<2)return .36
    break
   case 'knight3':
    if(!i){blade(h,point(p,d,158),.97,48);return .16}
    blade(spot(p,d,0,-177),point(p,d,0,177),1.08,47);break
   case 'knight4':
    if(!i){pulse(h,114,.63);ring(h,114,.64);return .64}
    if(dist(hero,h)<=114){schoolShield(13,3);ring(hero,58)}
    else pulse(h,185,1.45,'push')
    break
   case 'warrior0':
    pulse(hero,118+i*21,i===2?.83:.54,i===2?'push':'')
    if(i<2)return .24
    break
   case 'warrior1':
    if(!i){pulse(p,92,1);return .13}
    for(const side of [-1,1])pulse(spot(p,d,61*i,46*i*side),85,.67)
    if(i<3)return .13
    break
   case 'warrior2':
    pulse(hero,134,.91,'push');a.boost=Math.max(a.boost,elapsedFight+1.4);break
   case 'warrior3':
    ring(p,153)
    for(const m of nearby(p,153)){
     if(m.uid===uid){mark(m,1.5+.28*(m.wound||0));m.wound=0}
     else{flash(p,m);mark(m,.73,'wound')}
    }
    break
   case 'warrior4':
    blade(hero,point(hero,d,i?282:202),i?1.22:.77,i?86:56)
    if(!i)return .31
    break
   case 'mage0':
    if(!i){pulse(p,114,.64,'ice');return .37}
    for(let j=0;j<6;j++)blade(p,point(p,turned(d,TAU*j/6),181),1.14,43,'slow')
    break
   case 'mage1':{
    z.visited??=[];z.from??=h
    const m=!i?mobs.find(m=>m.uid===uid&&m.hp>0):nearby(z.from,233).find(m=>!z.visited.includes(m.uid))
    if(!i&&!m){z.from=p;return .08}
    if(!m||!clearShot(z.from,m,.1))break
    flash(z.from,m,true);mark(m,i?.86:1.38);z.visited.push(m.uid);z.from=loc(m)
    if(i<4)return .09
    break
   }
   case 'mage2':{
    const q=spot(p,d,0,[0,-94,94][i])
    effect('missile',q.x+26,q.y-226,.24,{tx:q.x,ty:q.y,flight:.13,color:'#ffc05c',lift:226,targetLift:0})
    pulse(q,i?85:98,i?.74:1.45)
    if(i<2)return .18
    break
   }
   case 'mage3':{
    const q=spot(hero,d,-28,i%2?69:-69),m=nearby(q,368)[0]
    sparkle(q.x,q.y-42,color,6)
    if(m){flash(q,m);mark(m,.53)}
    if(i<3)return i%2?.34:.13
    break
   }
   case 'mage4':
    if(i<3){pulse(p,168-i*19,.19,'pull');return .19}
    pulse(p,102,1.39);break
   case 'ranger0':
    if(!i){z.ends=[-1,1].map(s=>blade(spot(h,d,0,s*27),point(h,d,491,s*27),.91,42));return .35}
    for(const q of z.ends)blade(q,hero,1.05,43)
    break
   case 'ranger1':
    for(let j=0;j<12;j++)blade(h,point(h,turned(d,TAU*j/12),362),1.48,35)
    break
   case 'ranger2':
    pulse(p,116,.62,'poison')
    if(i<2)return .49
    break
   case 'ranger3':
    z.pits??=[p,spot(h,d,-108)]
    if(!i)z.until=elapsedFight+3.6
    z.pits=z.pits.filter(q=>{
     if(nearby(q,64).length){pulse(q,105,1.32,'ice');return false}
     if(i%4===0)ring(q,64,.42)
     return true
    })
    if(z.pits.length&&elapsedFight<z.until)return .12
    break
   case 'ranger4':
    if(!i){z.wings=[-1,1].map(s=>blade(h,point(h,d,dist(h,p)*.5,s*138),.61));return .12}
    if(i===1){for(const q of z.wings)blade(q,p,1.04,46);return .19}
    blade(p,hero,1.01,42);break
   case 'assassin0':{
    const target=nearby(p,192)
    const m=(i?target.find(m=>m.uid!==uid):target.find(m=>m.uid===uid))||target[0]
    if(m)blade(spot(m,d,69),m,i?.94:1.09,38)
    if(!i)return .18
    break
   }
   case 'assassin1':{
    const side=i?1:-1
    blade(spot(p,d,0,138*side),point(p,d,0,-138*side),1,57)
    if(!i)return .27
    break
   }
   case 'assassin2':
    if(!i){z.ends=Array.from({length:8},(_,j)=>blade(h,point(h,turned(d,TAU*j/8),239),.74));return .34}
    for(const q of z.ends)blade(q,hero,.9)
    break
   case 'assassin3':
    if(!i){ring(h,49);return .41}
    blade(h,p,1.88,48);blade(p,hero,1.88,48);blade(hero,h,1.88,48);break
   case 'assassin4':
    pulse(p,i?159:92,i?.81:1.06,i?'slow':'')
    if(!i)return .39
    break
  }
  return 0
 }
 function tick(a){
  if(!a.chords18?.length)return
  a.chords18=a.chords18.filter(z=>{
   if(elapsedFight<z.at)return true
   const next=beat(a,z)
   if(next)z.at=elapsedFight+next
   return !!next
  })
 }
 return {book,current,parts,ready,start,tick,seek,completes,brief,describe,borrow}
})()
