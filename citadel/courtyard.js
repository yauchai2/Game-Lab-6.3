'use strict'
// Windcross changes as the five replies arrive. Place everything on an
// existing prop. No new obstacle, collectible, marker or save flag.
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
  if(!atHome()||!atCamp()||modal||drag||!visible(o.i))return
  if(selected===places[o.i]&&elapsed-then>=0&&elapsed-then<.23)return
  then=elapsed;selected=places[o.i]
  sound(o.i===5?'lettersHome':'letter18'+o.i)
  say(o.line)
 }
 function hit(p,hover=false){
  if(hover)warm=null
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
  return triggers.find(o=>visible(o.i)&&hypot(o.x-p.x,o.z-p.z)<(o.i===4?1.32:1.11))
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
