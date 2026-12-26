'use strict'
// Windcross changes as the five replies arrive. Place everything on an
// existing prop. Picnic gifts live on the outer islands and leave paths free.
const Courtyard=(()=>{
 const {sin,cos,PI,hypot}=Math
 const places=[
  [94.755,98.311,1.23,'花溪的新蜜','蜂后送來一粒種子。今天開花了。'],
  [108.974,96.997,1.33,'珍珠號','船長說，瓶子太小，只好把船寄來。'],
  [103.025,86.362,.65,'守夜菇','天亮了，牠還在替遲歸的人留燈。'],
  [101.548,84.263,.93,'雪嶺熱茶','兩個杯子。總有人等你歇一會。'],
  [104.107,87.033,3.33,'捎信的風','晨鐘長了翅膀。聲音能傳到很遠的地方。'],
  [108.937,95.966,4.04,'郵鯨風標','風穿過五個地方，唱起了同一首歌。']
 ].map(([x,z,h,title,line],i)=>({x,z,h,title,line,i,kind:'gift',label:'聽聽'}))
 const rightPier={...places[4],x:places[4].x+4.136,z:places[4].z+.407}
 const triggers=[...places,rightPier]
 const visible=i=>i===5?!!profile.rounds18:!!(profile.completed&1<<i)
 let selected=null,then=-Infinity,warm=null
 function play(o){
  if(o.pic!==undefined)return Picnic.take(o)
  if(!atHome()||!atCamp()||modal||drag||!visible(o.i))return
  if(selected===places[o.i]&&elapsed-then>=0&&elapsed-then<.23)return
  then=elapsed;selected=places[o.i]
  sound(o.i===5?'lettersHome':'letter18'+o.i)
  say(o.line)
 }
 function hit(p,hover=false){
  if(hover)warm=null
  const parcel=Picnic.hit(p,hover)
  if(parcel)return parcel
  if(!p||!profile.completed)return
  // When walking in front of the set, the player keeps the bag shortcut.
  const close=(o,h,r)=>{
   const a=world3D.project(o.x,o.z,h)
   return hypot(a.x-p.x,a.y-p.y)<world3D.units*r
  }
  if(close(Town.where,.87,.79))return
  const o=triggers.find(o=>visible(o.i)&&close(o,o.h,touchMode()?.68:.54))
  if(!o)return
  if(hover){warm=places[o.i];Town.unhover()}
  return {title:o.title,label:'聽聽',run:()=>play(o)}
 }
 function nearby(){
  const p=Town.where
  return Picnic.nearby()||triggers.find(o=>visible(o.i)&&hypot(o.x-p.x,o.z-p.z)<(o.i===4?1.32:1.11))
 }
 const honey='ffbe24',rim='fff9df',sea='136775'
 function bee(b){
  b.orb(0,0,0,.188,.159,.226,honey)
  b.scope(Sculpt.transform(0,0,0,0,PI/2),()=>b.ring(0,0,0,.158,.042,'512c21',15,7))
  for(const d of [-1,1]){
   b.orb(.168*d,.152,-.041,.147,.041,.099,'cdedff')
   b.orb(.069*d,.045,.193,.022,.042,.022,'23172a')
  }
 }
 function cups(b){
  b.box(0,0,.008,1.27,.073,.588,sea,.042)
  for(const i of [-1,1]){
   const x=i*.401
   b.rod([x,.05,.08],[x,.277,.08],.115,rim,13,.144)
   b.rod([x,.271,.08],[x,.282,.08],.112,'d78437')
   b.ring(x,.236,.08,.136,.019,i===1?sea:'d43a23')
  }
  b.orb(0,.248,-.076,.263,.201,.232,'e3482f')
  b.ring(0,.369,-.076,.19,.029,honey)
  b.orb(0,.465,-.076,.064,.063,.064,honey)
  b.tube([[-.145,.17,-.013],[-.301,.358,-.014],[-.372,.413,.006]],[.097,.042,.063],'ae3c21',8)
  b.tube([[.18,.154,-.065],[.333,.212,-.06],[.304,.381,-.06],[.166,.361,-.06]],[.035,.039,.035,.041],honey,7)
 }
 function wings(b){
  for(const d of [-1,1])for(let i=0;i<3;i++){
   b.scope(Sculpt.transform(d*(.41+i*.081),.12*i-.093,.051,0,0,d*(.24+i*.144)),()=>{
    b.orb(0,0,0,.226+.086*i,.093,.105,i===0?'ffbf35':rim,12,6)
   })
  }
  b.orb(0,0,0,.255,.258,.241,'f49829')
  b.orb(0,.091,.172,.117,.129,.126,'4cdeeb')
 }
 function weathercock(b){
  b.rod([0,-.89,0],[0,0,0],.043,'b46b23')
  b.orb(0,-.56,0,.127,.127,.127,honey)
  b.rod([-.864,-.664,0],[.864,-.664,0],.049,'ffcd57')
  b.rod([.73,-.661,0],[1.01,-.663,0],.152,'fdab22',8,.018)
  b.box(-.79,-.664,0,.301,.218,.072,'e74b22')
 }
 function place(draw,t,builders,motion){
  if(!profile.completed)return
  if(Homecoming.picnicTime>=0){Picnic.serve(draw,Homecoming.picnicTime);return}
  Picnic.place(draw,t,motion)
  const age=elapsed-then
  const pulse=i=>{
   const start=selected?.i===5&&i<5?age-i*.167:age
   return motion&&start>=0&&start<.92&&(selected===places[i]||selected?.i===5)?sin(PI*start/.92):0
  }
  for(const o of places){
   const {i,x,z,h}=o
   if(!visible(i))continue
   const f=pulse(i),r=motion&&warm?.i===i ? .114 : 0,u=f+r
   if(i===0){
    draw('blossom18',builders[0],x,z,.661,1.036+.17*u,.26,.119*sin(1.93*t)+.18*f)
    const a=t*1.88
    draw('hive18',bee,x+.47*cos(a),z+.36*sin(a),1.849+.117*sin(3*a)+.475*u,1,1.31*sin(a),.236*sin(t*9))
   }else if(i===1){
    draw('launch18',builders[1],x+.108,z+.018,.876+.23*f,.71+.111*r,-.255+.19*sin(t*1.21),.061*sin(t*2.41)+.317*f)
   }else if(i===2){
    draw('evening18',builders[2],x,z,0,.923+u*.192,.318,.035*sin(t*2.69),1,.54)
    for(let j=0;j<3;j++){
     const a=j*2.096+t*1.77
     draw('lantern-fly18',b=>b.orb(0,0,0,.062,.062,.062,'d7ff75',8,5),x+.556*cos(a),z+.45*sin(a),.85+.413*sin(a*2)+u,.87+.31*sin(j+5*t))
    }
   }else if(i===3){
    draw('cuppa18',cups,x,z,.61,1.03,-.233)
    for(let j=0;j<3;j++){
     const a=(t*.82+j/3)%1
     draw('steam18',b=>b.orb(0,0,0,.109,.128,.102,rim,8,5),x-.38+a*.188+.057*cos(6*a),z,1.018+a*(.65+.33*u),sin(PI*a)*(.774+u))
    }
   }else if(i===4){
    for(const d of [0,1])draw('wings18',wings,x+4.136*d,z+.407*d,h+.135*u,.944+.064*r,-.097,(d?1:-1)*.18*sin(t*2.87)*u)
   }else{
    const a=-.963+.308*cos(t*1.17)+(f?2*PI*(.5-.5*cos(PI*age/.92)):0)
    draw('mast18',weathercock,x,z,h,1,a)
    draw('weathervane18',WhaleSculpt.miniature,x,z,h+.232+.083*sin(t*3),.381+.073*u,a,.117*sin(t*2.3))
   }
   if(f>0)draw('tune18',b=>b.ring(0,0,0,.42,.036,honey,21,5),x,z,h+.56+.41*f,.36+.86*f)
  }
 }
 return {place,hit,nearby,play,places,get busy(){return !!warm||elapsed-then>=0&&elapsed-then<1.86}}
})()

// The postman's day off. Gifts arrive at a familiar landmark after each of
// the first four chapters. The town holds the shared invitation, so there is
// no quest tracker, bag item, timer, or battle advantage to duplicate.
const Picnic=(()=>{
 const {PI,sin,cos,hypot}=Math
 const invites=[
  [99.65,64.55,'蜂蜜麵包','風車麥坡，麵包窯前。','趁麵包還熱，分一半給小郵差。'],
  [72.23,87.37,'夕陽橘子','橘子灣，橘子屋前的小徑。','挑了最甜的那顆，還黏著兩片葉子。'],
  [131.32,93.41,'貝殼碟','潮音燈港，船鐘西面。','把碟子放在耳邊，還聽得見浪聲。'],
  [102.42,116.4,'鈴花束','鈴花水庭，琴鍵南面。','輕輕吹一口氣，花就會點頭。']
 ].map(([x,z,title,clue,line],pic)=>({x,z,title,clue,line,pic,h:.73,kind:'gift',label:'收下'+title}))
 const ready=()=>profile.picnic18===15
 const available=o=>!!(profile.completed&1<<o.pic)&&!(profile.picnic18&1<<o.pic)&&!Lodge.isolated()
 const next=()=>invites.find(available)
 const open=()=>atHome()&&atCamp()&&!modal&&!drag&&!lab&&!trial&&!showingPanel()
 const near=(o,q)=>hypot(o.x-q.x,o.z-q.z)<1.47
 const close=o=>near(o,Town.where)||Duet.active()&&Duet.actor()?.hp>0&&near(o,toMetres(Duet.actor()))
 let flash,hot,when=-100
 function take(o){
  if(!open()||!available(o))return
  profile.picnic18=(profile.picnic18||0)|(1<<o.pic)
  when=elapsed;flash=o;hot=null
  sound(['oven','orange','letter181','pond3'][o.pic])
  saveGame()
  say(!saveOK?'未能儲存，可先匯出存檔':ready()?'都備好了，找小郵差去野餐吧。':o.line)
 }
 function hit(p,hover){
  if(hover)hot=null
  if(!p||!open())return
  const w=world3D
  for(const o of invites){
   if(!available(o)||hypot(o.x-w.x,o.z-w.z)>w.width*.76+1)continue
   const at=w.project(o.x,o.z,o.h)
   if(hypot(p.x-at.x,p.y-at.y)>w.units*(touchMode()?.87:.66))continue
   if(hover){hot=o;Town.unhover()}
   return {title:o.title,label:'收下',run:()=>take(o)}
  }
 }
 function nearby(){return open()&&invites.find(o=>available(o)&&close(o))}
 const ink='183845',cream='fff6db',berry='d6332a',mint='068779',gold='ffb31c',blue='148fa7'
 function loaf(b){
  b.orb(0,.226,0,.401,.253,.276,(u,v)=>Sculpt.mix('f9d979','cf6118',.36+.46*v),16,10,0,0,.88)
  for(const k of [-1,0,1]){
   const dx=.175*k
   b.tube([[dx-.034,.386-.047*k*k,.179],[dx,.469-.036*k*k,.044],[dx+.068,.457-.048*k*k,-.1]],[.015,.029,.008],'ffe89b',7)
  }
  b.rod([-.279,.12,.232],[.274,.12,.232],.018,'f8cd67',8)
 }
 function orange(b){
  b.orb(0,.294,0,.307,.303,.313,'ff8610',16,10)
  b.orb(0,.578,0,.055,.063,.056,'92522c')
  b.scope(Sculpt.transform(.116,.603,0,0,0,.41),()=>b.orb(0,0,0,.179,.058,.09,'60ae31',11,7))
  b.scope(Sculpt.transform(-.08,.597,.037,0,0,-.42),()=>b.orb(0,0,0,.107,.031,.079,'9cd331',11,7))
  b.orb(-.097,.46,.221,.035,.027,.023,'ffdf6a')
 }
 function shell(b){
  for(let i=-3;i<=3;i++){
   const a=i*.41
   b.scope(Sculpt.transform(sin(a)*.192,.129,cos(a)*.221-.098,a,-.24),()=>b.orb(0,0,0,.114,.077,.29,i%2?'fff1d1':'ffd7ae',10,7))
  }
  b.orb(0,.142,-.138,.203,.097,.219,'e59178')
  b.orb(0,.274,.124,.13,.138,.128,'88ddf5')
  b.orb(-.037,.352,.206,.047,.028,.036,'ffffff')
 }
 function bouquet(b){
  b.orb(0,.177,0,.209,.154,.193,blue)
  b.ring(0,.267,0,.156,.031,cream,14,6)
  for(let j=-1;j<=1;j++){
   const x=.232*j,y=.71-.14*Math.abs(j)
   b.rod([0,.177,0],[x,y,0],.024,'519721',6)
   for(let i=0;i<5;i++){
    const a=i*PI*.4
    b.orb(x+.125*sin(a),y+.125*cos(a),.03,.089,.103,.066,j?cream:'ff909f',8,6)
   }
   b.orb(x,y,.104,.083,.081,.066,gold)
  }
 }
 const stuff=[loaf,orange,shell,bouquet]
 function basket(b){
  b.rod([0,.03,0],[0,.324,0],.387,'ba5623',12,.496)
  for(let i=0;i<=3;i++)b.ring(0,.074+.088*i,0,.386+.033*i,.037,i===3?cream:'f59b37',16,6)
  b.box(0,.14,.445,.211,.24,.061,berry,.021)
  b.orb(0,.17,.493,.045,.045,.018,gold)
  for(const k of [-1,1])b.scope(Sculpt.transform(k*.112,.292,.501,0,0,k*.54),()=>b.orb(0,0,0,.138,.063,.04,berry,12,7))
  for(const k of [-1,1])b.scope(Sculpt.transform(k*.553,.211,0,0,0,k*.48),()=>b.orb(0,0,0,.163,.084,.186,cream))
 }
 function blanket(b){
  b.box(0,.035,0,4.68,.071,2.49,'bf2720',.033)
  for(let i=-5;i<=5;i++)for(let j=-2;j<=2;j++){
   b.box(.411*i,.081,.439*j,.413,.03,.441,i%2&&j%2?'cd3729':i%2||j%2?'fb9074':'fff2ba')
  }
  for(const d of [-1,1])for(let i=-9;i<=9;i++)b.rod([.235*i,.067,d*1.144],[.235*i,.045,d*1.356],.036,cream,6)
 }
 function mascot(b){
  b.orb(0,.368,0,.557,.419,.493,(u,v,w)=>Sculpt.mix('74fff9','048fdf',Math.min(1,.63+.63*v-.21*u)),22,14,0,0,.87)
  for(const k of [-1,1]){
   // Closed, happy eyes and an orange-coloured picnic neckerchief.
   b.tube([[.173*k-.086,.463,.458],[.173*k,.535,.437],[.173*k+.085,.453,.448]],[.018,.026,.018],ink,8)
   b.orb(.303*k,.38,.413,.067,.039,.035,'ffa696')
   b.scope(Sculpt.transform(.211*k,.902,0,0,0,k*.526),()=>b.orb(0,0,0,.249,.082,.126,k===1?'98de29':'6cbd1e',15,8))
  }
  b.rod([0,.714,0],[0,.894,0],.044,'648f1d',8)
  b.orb(0,.37,.488,.079,.063,.023,ink)
  b.orb(0,.338,.504,.042,.033,.012,'f36663')
  b.orb(-.187,.678,.21,.103,.026,.063,'eeffff')
  b.ring(0,.183,0,.459,.071,berry,22,7)
  b.orb(.26,.18,.411,.082,.084,.067,gold)
 }
 function serve(draw,t){
  const z=116.61,x=100.64
  const pop=v=>{v=bound(v,0,1);return v*v*(3-2*v)+.159*sin(v*PI)}
  const gentle=prefs.motion,base=gentle?pop(t*2):1
  draw('picnic-rug',blanket,x,z,.078,base,-.013)
  for(const [i,[dx,dz]] of [[-1.35,.57],[1.32,.57],[-1.74,-.392],[1.81,-.288]].entries()){
   const v=gentle?pop((t-.54-i*.368)*2.31):1
   draw('picnic-dish'+i,stuff[i],x+dx,z+dz,.169+.511*sin(PI*v),1.263*v,i===1?-.6:.26,0,1,.36)
  }
  const e=gentle?t:7.42
  const m=Math.max(0,1-e/2.8),bounce=Math.max(0,sin(e*5.3))
  const toss=bound((e-5.091)/.962,0,1)
  const hop=gentle?Math.max(0,sin(PI*bound((e-5.756)/.643,0,1))):0
  const catchY=.395*hop
  draw('picnic-postman',mascot,x+m*3.4,z-.138,.225+catchY+bounce*bounce*(m*.624+.127),1.484,-.251+.166*sin(e*2.22),.069*sin(e*4.1),1+.11*bounce,.49)
  if(Postroad.uniform())draw('picnic-hat',cap,x+m*3.4,z-.065,1.288+catchY+bounce*bounce*(m*.624+.214),1.23,-.21+.166*sin(e*2.22),.085*sin(e*4.1))
  if(e>=5.091){
   const dx=-1.10+.976*toss,y=.36+.36*toss+2.12*sin(toss*PI)+catchY
   draw('picnic-dish0',loaf,x+dx,z+.51,y,.797,-.461,PI*2*toss)
   if(gentle&&e>6.162)for(let i=0;i<5;i++){
    const q=bound((e-6.162-i*.093)/.633,0,1)
    draw('bread-crumb18',b=>b.orb(0,0,0,.044,.042,.041,'ffbf36',7,5),x-.1+q*.59*sin(i*7),z+.65+.27*q,.74+.43*sin(q*PI)-q*.515,1-q*q)
   }
  }
  if(gentle&&t>6.03){
   for(let i=0;i<21;i++){
    const q=(t-6.03-i*.05)/3.14
    if(q<=0||q>=1)continue
    draw('picnic-bloom'+i%3,b=>b.orb(0,0,0,.129,.038,.071,[cream,'ff93af',gold][i%3],8,5),
     x-3.041+6.1*q+.735*sin(i*2),z+1.187*cos(i*3)+.404*sin(5*q),.37+4.23*sin(q*PI),sin(q*PI)**.58,6*q+i,q*19)
   }
  }
 }
 function cap(b){
  b.orb(0,0,0,.423,.167,.391,mint,16,8)
  b.orb(0,-.051,.253,.367,.051,.288,'154d61',14,8)
  b.orb(0,.065,.364,.096,.081,.035,gold)
 }
 function place(draw,t,motion){
  const age=elapsed-when
  for(const o of invites){
   const f=flash===o&&age>=0&&age<.604
   if(!f&&!available(o))continue
   const a=f?age/.604:0
   const k=o===hot||close(o)
   const yaw=.12*(o.pic-1)+.088*sin(t*1.41)
   const y=.16+(motion?.117*sin(t*2.7+o.pic):0)
   const s=(1-a*a)*(k&&motion?1.37:1.16)
   const jump=motion?a*(1.89-a):0
   draw('lunch-basket',basket,o.x,o.z,.149+y+jump,s,yaw,0,1,.462)
   draw('picnic-dish'+o.pic,stuff[o.pic],o.x,o.z,.442+y+jump,s*1.13,yaw,0,1)
   if(motion&&f)draw('collect-lunch',b=>b.ring(0,0,0,.56,.032,gold,18,6),o.x,o.z,.6+a,Math.sin(a*PI)*1.51)
  }
 }
 return {hit,nearby,take,place,serve,ready,next,invites}
})()
