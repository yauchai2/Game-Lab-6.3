'use strict'
// Little games outside the bell court. The only state is what a player can
// see or hear. No quest log, timer, or changes to currency and equipment.
const TownLife=(()=>{
 const {PI,sin,cos,hypot}=Math
 const dark='462332',white='fff6d4',gold='ffb424',blue='117fa0',red='ec3a27',green='139c71'
 const rests=new Map(),toys=[],R=TownSurvey
 let hot,played,at=-20,phrase=0,coda=-30
 const onKey=[null,null],notes=Array(5).fill(-30)
 const answers=[Array(5).fill(-30),Array(5).fill(-30)]
 let playedBy=-1
 const unit=x=>Math.min(1,Math.max(0,x))
 const smooth=v=>{const w=unit(v);return w*w*(3-2*w)}
 const away=()=>hypot(Town.where.x-100,Town.where.z-90)>17.8
 const keys=['df4758','fc8823','7ac331','12b8bd','9a6ee4']
 function add(kind,x,z,h,r,title,label,reach=2.4,n=0){
  toys.push({kind,x:x+100,z:z+90,h,r,title,label,reach,n})
 }
 R.pinwheels.forEach(([x,z],i)=>add('wind',x,z,1.43,.71,'紙風車','吹風',2.42,i))
 add('baker',.894,-26.872,.83,.94,'麥坡麵包窯','拍手')
 R.grove.forEach(([x,z,k],n)=>add('tree',x,z,2.024*k,1.315*k,'橘子樹','搖一搖',2.771,n))
 add('bell',R.chime[0]+.51,R.chime[1],1.659,.942,'潮音燈港','搖鈴',3.15)
 const signs=R.posts.map(([x,z],i)=>{
  add('sign',x,z,2.018,.858,R.districts[i].name,'看地圖',1.95,i)
  return toys.at(-1)
 })
 const pads=R.pads.map(([x,z],i)=>{
  add('pad',x,z,.272,.525,'鈴花琴','奏樂',1.493,i)
  return toys.at(-1)
 })
 // In a portrait view the sides of the wide camera are cropped. Ease the
 // eyeline toward the far end of each duet, without taking away steering.
 function frame(state){
  // A gust moves through the real stalks first. The vanes, and later
  // the sails of the mill, answer the same gust in world coordinates.
  if(state.motion&&!state.paused){
   const q=rests.get('wind'),t=when('wind')
   if(q&&t>=0&&t<3.5)state.city.breeze={x:q.target.x,z:q.target.z,t}
   const swell=when('bell')
   if(swell>=0&&swell<4)state.city.swell=swell
  }
  if(!narrow)return
  const {x,z}=state,gate=(d,w)=>Math.max(0,Math.min(1,1-d/w))
  const port=gate(Math.max(0,hypot(x-132.493,z-95.451)-1.251),4.63)
  const water=gate(Math.max(0,hypot(x-100.76,z-114.31)-1.4),4.03)
  const move=port*Math.min(3.328,Math.max(0,137.138-x)*.535)-water*Math.min(3,Math.max(0,x-95.6)*.441)
  state.offsetX=(state.offsetX||0)+move
  if(port+water>0)state.span+=Math.max(0,41.83/state.zoom-state.span)*(port+water)
 }
 function step(where=Town.where,seat=0){
  const {x,z}=where
  if(z<108||Math.abs(x-100)>12){
   onKey[seat]=null
   if(!seat&&(!Duet.active()||!onKey[1]))phrase=0
   return
  }
  if(modal||trial||lab||drag||showingPanel())return
  const k=pads.find(o=>Math.abs(x-o.x)<.518&&Math.abs(z-o.z)<.763)
  if(k&&k!==onKey[seat])touch(k,seat)
  onKey[seat]=k
 }
 function closest(p=Town.where){
  if(!Town.map||!atHome()||!atCamp()||modal||lab||trial||drag||showingPanel())return
  let best,range=Infinity
  for(const o of toys){
   const d=hypot(p.x-o.x,p.z-o.z)
   if(d<o.reach&&d<range){best=o;range=d}
  }
  // A service counter still owns its approach. Walkers can use the
  // outward edge of the street to read the sign without opening a shop.
  if(best?.kind==='sign'&&CityMap.sites.some(s=>hypot(p.x-s.x,p.z-s.z)<range))return
  return best
 }
 function hit(point,hover){
  if(hover)hot=null
  if(!point)return
  const u=world3D.units
  const center=world3D.project(Town.where.x,Town.where.z,.87)
  const self=hypot(point.x-center.x,point.y-center.y)/u
  if(self<.555)return
  let target,r=Infinity
  for(const o of toys){
   if(Math.abs(world3D.x-o.x)>world3D.width*.63+2)continue
   const a=world3D.project(o.x,o.z,o.h)
   const d=hypot(a.x-point.x,a.y-point.y)/(o.r*u)
   if(d<r&&d<(touchMode()?1.22:1)){target=o;r=d}
  }
  if(target&&(self>.86||r<.53)){
   if(hover){hot=target;Town.unhover()}
   return {title:target.title,label:target.label,run:()=>touch(target)}
  }
 }
 const when=kind=>elapsed-(rests.get(kind)?.time??-30)
 const bump=(a,length)=>a<0||a>length?0:sin(PI*a/length)
 function touch(o,seat=0){
  if(!o||!atHome()||!atCamp()||modal||drag||showingPanel())return
  const t=elapsed
  if(o===played&&t-at<.226&&t>=at&&(playedBy===seat||o.kind!=='pad'))return
  const last=rests.get(o.kind)
  rests.set(o.kind,{target:o,time:t,count:(last?.count||0)+1})
  played=o;playedBy=seat;at=t
  if(o.kind==='sign'){
   sound('leaf')
   if(!seat){
    hot=null;Town.halt()
    openModal('atlas',o.n)
   }
   return
  }
  if(o.kind==='pad'){
   notes[o.n]=answers[seat][o.n]=t
   phrase|=1<<o.n
   if(phrase===31){coda=t;phrase=0}
   sound('pond'+o.n+(coda===t?'!':''))
  }
  if(o.kind==='wind')sound('pinwheel')
  if(o.kind==='baker')sound('oven')
  if(o.kind==='tree')sound('orange')
  if(o.kind==='bell'){
   sound('wake18')
   if(profile.completed&2)TideSound.play('bell',profile.tideBell19 ? .59 : .265)
  }
  if(!prefs.motion&&o.kind!=='pad')say(o.title+'　·　'+o.label)
 }
 // The post by the east pier carries the returning whale, too. Use
 // its short reach first and leave the wider approach for the street sign.
 // The prompt and the actual F / A action must agree, even after a tour.
 function action(){
  if(!atHome()||!atCamp()||modal||lab||trial||drag||showingPanel()||Homecoming.near())return
  if(!(Waywind.atForge&&Spring.ready())){
   const gift=Courtyard.nearby()
   if(gift)return gift
  }
  return closest()
 }
 function hint(){
  if(!prefs.tips||!atHome()||modal||drag||showingPanel()||elapsed-at<(played?.kind==='bell'?5.05:1.41))return
  if(hot)return // The pointer tooltip already names this object.
  const o=action()
  if(!o||o.kind==='gift'&&Courtyard.busy)return
  const a=world3D.project(o.x,o.z,o.h)
  const key=touchMode()&&!usingPad?'':(usingPad?'A':'F')+'  '
  const point=world3D.project(Town.where.x,Town.where.z,1.84)
  if(a.x<64||a.x>1136||a.y<55||a.y>701)return
  const y=Math.min(a.y-1.1*world3D.units,Math.abs(a.x-point.x)<71?point.y-.58*world3D.units:621)
  label(ctx,key+(o.kind==='sign'?o.title:o.label),a.x,Math.max(35,y),narrow?17:18,'#fff9da','#463521',4)
 }
 function wheel(b,color){
  for(let j=0;j<4;j++)b.scope(Sculpt.transform(0,0,0,0,0,PI*j*.5),()=>{
   // Paper folds over the shaft.
   b.scope(Sculpt.transform(-.083,.255,0,.29,.075,.29),()=>{
    b.orb(0,0,0,.145,.295,.043,color,9,5,0,0,.67)
    b.rod([-.102,.21,.084],[.113,-.243,.04],.038,white,6,.081)
   })
  })
  b.orb(0,0,.141,.131,.131,.068,'ffbd21',10,7)
 }
 function baker(b){
  // The baker matches the six little rolls on the counter.
  b.orb(0,.388,0,.491,.459,.455,(u,v)=>Sculpt.mix('d07917','ffdd82',.592+.34*v),15,10,0,0,.83)
  for(const d of [-1,1]){
   b.orb(d*.167,.464,.417,.038,.079,.038,dark)
   b.orb(d*.258,.328,.394,.076,.049,.033,'f88350')
   b.orb(d*.224,.05,.125,.187,.107,.211,'974219')
  }
  b.orb(0,.309,.451,.064,.071,.025,'7e3525')
  b.rod([0,.787,0],[0,1.001,0],.308,white,12,.335)
  b.ring(0,.854,0,.312,.047,green)
  for(const d of [-1,0,1])b.orb(d*.265,1.089-Math.abs(d)*.083,0,.244,.284,.314,white,10,7)
 }
 function roll(b){
  b.orb(0,0,0,.349,.178,.184,'f19023',13,8)
  for(const d of [-1,0,1])b.at(d*.156,.152,0,-.39,()=>b.orb(0,0,0,.034,.018,.077,'ffe5a7'))
 }
 function hill(draw,t,motion){
  const wind=rests.get('wind'),h=motion?when('wind'):20
  for(const [i,[x,z]] of R.pinwheels.entries()){
   const source=wind?.target
   const d=source?hypot(x+100-source.x,z+90-source.z):0
   const a=h-.135-d*.054
   const gust=motion&&a>=0&&a<=1.85?1:0
   const spin=gust*PI*6*(1-(1-a/1.85)**3)
   const colors=[red,'27bdb1','f4602f','2f91d7','ea2e5d']
   const scale=1+(hot===toys[i]&&motion ? .157 : 0)+.189*bump(a,1.71)
   draw('windToy'+i%5,b=>wheel(b,colors[i%5]),x+100,z+90.089,1.436,scale,.084,-1.71*t+.23*i+.316*sin(x+t*1.47)-spin)
   if(gust)for(let j=0;j<2;j++){
    const q=(a-.072*j)/.74
    if(q<=0||q>=1)continue
    draw('husk',b=>b.orb(0,0,0,.117,.047,.052,'ffff96',8,4),x+100+q*2.39,z+90.18+.38*sin(q*3+j),1.51+sin(PI*q)*(.734+j*.237),sin(PI*q),t,6*q)
   }
  }
  const press=motion?when('baker'):30
  const f=bump(press,.741)
  const q=.041*sin(t*4.02)+f*.391
  const x=100.894,z=63.128
  draw('ovenChef',baker,x,z,.101+q,.902,-.277,.081*sin(t*3)+f*.293,1,.471)
  for(const d of [-1,1])draw('ovenPaw',b=>b.orb(0,0,0,.118,.126,.146,'ffe78d'),x+d*(.413-.312*f)-f*.081,z+.17+.347*f,.461+q+.18*f)
  if(f>0){
   const hit=bump(press-.21,.27)
   draw('warmRoll',roll,x-.407*f,z+.221,1.19+1.48*f,1.14*f,.502,press*8.47)
   // A single warm rim on the loaf instead of repeated sparks.
   if(hit>0)draw('flour',b=>b.ring(0,0,0,.241,.026,'fff7be',16,5),
    x-.407*f,z+.221,1.17+1.48*f,1.03+.38*hit,.502,press*8.47,hit)
  }
 }
 function chip(b){
  const brown='c05524',eye='291923'
  b.orb(0,.438,0,.326,.366,.312,'a84622',14,8)
  b.orb(0,.46,.139,.256,.271,.237,'ffe8ae')
  b.orb(0,.837,.058,.434,.408,.413,brown,16,9)
  for(const d of [-1,1]){
   b.orb(.271*d,1.143,.04,.153,.188,.138,brown,9,6)
   b.orb(.27*d,1.158,.128,.101,.117,.066,'f97d58')
   b.orb(.184*d,.736,.288,.213,.143,.187,'ffd799',12,7)
   b.orb(.167*d,.929,.411,.054,.076,.047,eye)
   b.orb(.159*d-.018,.948,.457,.016,.02,.01,white)
   b.orb(.173*d,.134,.125,.137,.082,.181,'733121')
   b.orb(.267*d,.541,.354,.104,.102,.145,'873421')
  }
  b.orb(0,.792,.468,.057,.047,.035,eye)
  b.box(.001,.699,.473,.088,.077,.033,white,.01)
 }
 function plume(b){
  b.tube([[0,0,0],[0,.089,-.345],[0,.333,-.635],[0,.654,-.751],[0,.969,-.651],[0,1.066,-.328],[0,.914,-.261]],
   [.079,.165,.258,.296,.268,.224,.059],(i,t)=>Sculpt.mix('b6431d','fab755',t),12)
 }
 function grove(draw,t,motion){
  const event=rests.get('tree')
  const a=motion?when('tree'):40,k=event?.target?.n??0
  const [x,z,size]=R.grove[k]
  for(const [j,[u,v,s]] of R.grove.entries()){
   const hovered=motion&&hot?.kind==='tree'&&j===hot.n
   const sway=k===j&&a<.952?sin(30*a)*bump(a,.952):0
   const tilt=.126*sway+.021*sin(t*1.93+v)+(hovered ? .035 : 0)
   draw('citrusCrown'+j%3,Riverside.leaves,100+u-.105*sway,90+v,2.024*s,s,j*1.17,tilt)
   if(k===j&&a<1.126)for(let h=0;h<6;h++){
    const r=a-h*.043
    if(r<0||r>.877)continue
    draw('leafRattle',b=>b.orb(0,0,0,.148,.045,.081,'dbed38',7,4),100+u+1.416*sin(2.39*h)*r,90+v+.38+.898*cos(h)*r,2.301*s-2.119*r*r,sin(PI*r/.877),h+r*7,12*r)
   }
  }
  const direction=x> -26?-1:1
  const approach=smooth((a-.195)/.78),reach=smooth((a-.967)/.48)
  const ax=x+100+direction*(1.14+.61*(1-approach)),az=z+90+1.69*size
  const look=bump(a-.046,.73)
  const bearing=-direction*(.325+.325*look)+.082*sin(t*2)
  const feet=.036+.156*bump(a-.23,.294)+.129*bump(a-.564,.233)+.14*bump(a-1.35,.46)
  const scale=1.123+.059*bump(a-1.14,.281)
  const tuck=bump(a-1.033,.343)
  draw('chip',chip,ax,az,feet,scale,bearing,.048*sin(t*2)+.081*direction*look,1+.023*sin(t*4)-.134*tuck,.413,.211*tuck-.208*look)
  draw('plume',plume,ax,az,feet+.188,scale,bearing+1.041*direction+.296*sin(t*2.6),.194*sin(t*3.27))
  if(a>.095&&a<2.94){
   // One fruit rolls by half a turn to the waiting paws. Fall, contact,
   // pickup and chewing share the same position and timeline.
   const drop=unit((a-.237)/.493),roll=smooth((a-.73)/.413)
   const lean=bump(a-.095,.191),nibble=bump(a-1.43,.427)
   const side=.69*size+.092*lean+.341*roll
   const px=(100+x+direction*side)*(1-reach)+(ax+sin(bearing)*.46)*reach
   const pz=(90+z+(.546+.71*drop+.39*roll)*size)*(1-reach)+(az+.48)*reach
   const height=.256+(2.28*size-.256)*(1-drop*drop)+.14*bump(a-.73,.21)
   const lift=height*(1-reach)+(feet+.637+.211*nibble)*reach
   const f=smooth((a-.095)*9)*(1-smooth((a-2.41)/.53))
   draw('orangeDrop',b=>Riverside.orange(b,0,0,0,.257),
    px,pz,lift,f,1.88+.355*drop,.138*lean-direction*PI*roll,1,.229)
  }
 }
 function gull(b){
  b.orb(0,.208,0,.244,.21,.308,white)
  b.orb(0,.374,.143,.203,.198,.217,'fffefa')
  for(const d of [-1,1]){
   b.orb(.154*d,.42,.265,.031,.044,.036,dark)
   b.orb(.179*d,.238,-.108,.092,.11,.28,'85acc3')
   b.rod([d*.084,.136,0],[d*.091,-.006,0],.024,gold)
  }
  b.rod([0,.344,.233],[0,.314,.531],.092,gold,7,.018)
 }
 function tideBell(b){
  b.rod([0,.05,0],[0,-.24,0],.046,'53382a')
  b.orb(0,-.24,0,.218,.188,.222,'d47b40',14,7)
  b.rod([0,-.55,0],[0,-.24,0],.281,'a65531',14,.217)
  b.ring(0,-.499,0,.257,.044,'ffcb68',14,5)
  b.rod([0,-.55,0],[0,-.674,0],.04,'532e26')
  b.orb(0,-.67,0,.092,.103,.092,'79d9bf')
 }
 function port(draw,t,motion){
  const [a,z,k]=R.beacon
  const [u,v]=R.chime,signal=motion?when('bell'):when('bell')<4.9?2.387:40
  const eager=motion&&hot?.kind==='bell'
  const step=profile.completed&2&&motion?bump(signal-.57,1.91):0
  draw('beaconLens',Riverside.optics,100+a-.18*step,90+z,5.008*k+step*.16*Math.abs(sin(3.22*(signal-.57))),k,-.516+1.19*t,.012+.11*step)
  draw('seaChime',Riverside.postbell,u+100.694,v+90,2.155,1,0,.056*sin(2.67*t)+(eager ? .134 : 0)+.826*sin(11.51*signal)*Math.max(0,1-signal/2.03))
  if(profile.tideBell19){
   const echo=bump(signal-.44,2.16)
   draw('returningBell',tideBell,u+100.13,v+90.018,2.148,.86,0,.025*sin(2.83*t)+.69*sin(13.4*signal)*echo)
   if(echo>0)draw('lanternAnswer',b=>b.orb(0,0,0,1,.56,1,'fffab1'),100+a,90+z,5.008*k,.69*echo)
  }
  for(const [x0,z0,y,i] of [[25.349,-1.352,1.206,0],[30.126,10.53,.843,1],[32.846,3.899,.933,2]]){
   const q=bump(signal-.082*i,1.136)
   draw('shorebird',gull,x0+100,z0+90,y+.029*sin(t*3)+q*.849,1.187,i*.86+.36*sin(t+i),0,1-.06*cos(t*4+i))
  }
  if(motion&&signal>.36&&signal<1.92){
   const k=(signal-.36)/1.56
   const x=137.41,z0=93.62
   draw('bellWake',b=>b.ring(0,0,0,1,.026,'cbfff0',36,4),x,z0,.132-world3D.data.height(x,z0),
     (.25+2.64*k)*smooth((1-k)*5))
  }
  if(signal<.481||signal>4.9)return
  const d=signal-.481,u0=Math.min(1,d/4.419)
  const crest=bump(d,4.419)
  const s=.844*Math.min(1,crest*2.59)
  const x=137.852-.856*crest,z0=93.828+3.752*u0
  const level=(x,z)=>.086-world3D.data.height(x,z)
  const lift=.831*crest+.199*sin(d*7)*crest
  draw('pilotWhale',WhaleSculpt.miniature,x,z0,level(x,z0)+lift-.292,s,-.832+.352*sin(d*1.17),.094*sin(t*4),1,0,.233*cos(d*3.2))
  for(let i=0;i<3;i++){
   const q=(d*.99+i/3)%1
   draw('whaleWake',b=>b.ring(0,0,0,.861,.044,'9cfff7',27,4),x,z0,level(x,z0)+.046*i,(.648+1.317*q)*Math.min(1,crest*1.714)*Math.min(1,(1-q)*5))
  }
  if(!motion)return
  for(let i=0;i<17;i++){
   const q=(d-.92-i*.033)*.742
   if(q<=0||q>=1)continue
   const dx=x+.61-2*q+.267*sin(i*1.43)*q,dz=z0-.19+.759*cos(4.77*i)*q
   draw('seaDrops',b=>b.orb(0,0,0,.117,.19,.111,'bbeffa',8,5),dx,dz,level(dx,dz)+1.312*(1-q)+(2.09+.189*(i%6))*sin(PI*q),sin(PI*q)**.37,.17,2.36*q)
  }
 }
 function duck(b,j){
  const down=j===5?'fff5cd':'ffcd31'
  b.orb(0,.128,0,.392,.31,.49,down,13,8)
  b.orb(0,.47,.153,.354,.344,.334,down,14,9)
  for(const d of [-1,1]){
   b.orb(.161*d,.523,.439,.038,.062,.036,dark,9,5)
   b.orb(.215*d,.431,.387,.084,.042,.049,'ff8a40')
   b.orb(.332*d,.168,-.062,.145,.135,.329,j===5?'fff5da':'ffe578',10,6,.018,-.116)
  }
  b.orb(0,.397,.515,.174,.079,.139,'f36915')
  b.orb(0,.284,-.406,.113,.156,.192,down,8,5,.2,.6)
  if(j===5){
   b.orb(0,.798,.16,.149,.067,.146,'77bf26')
   for(let i=0;i<5;i++)b.at(0,.856,.185,i*1.256,()=>b.orb(0,0,.103,.091,.066,.122,'ff728a',7,4))
   b.orb(0,.931,.183,.078,.071,.077,gold)
  }else b.ring(0,.284,.124,.291,.065,keys[j],13,6)
 }
 function garden(draw,t,motion){
  const age=elapsed-coda,chorus=age>=0&&age<1.46
  for(const o of pads){
   const {n,x,z}=o,since=elapsed-notes[n]
   const spark=since>=0&&since<.42
   const q=motion?bump(since,.33):0
   const rise=hot===o&&motion ? .086 : 0
   draw('piano'+n,b=>Riverside.keys(b,keys[n]),x,z,-.053-.071*q+rise)
   if(spark||chorus){
    const j=motion?Math.sin(Math.PI*(spark?since/.42:age/1.46)):1
    draw('keyFlower',b=>b.ring(0,0,0,.299,.031,'ffffad',19,5),x,z,.266+.296*j,.73+.569*j)
   }
  }
  // Each chick wears the colour of its own key. A last, quieter voice
  // echoes the whole chord when all five have been heard.
  const places=[[-5.592,24.94],[-5.069,24.056],[-4.467,25.695],[-3.415,24.758],[-2.829,25.608],[-4.259,24.735]]
  const lunch=Homecoming.picnicTime
  for(const [i,[u,v]] of places.entries()){
   // The pond is shallow at its east end. Leave room for the nearest pair
   // of boots and let the duckling look up only once the group has settled.
   const a=t*(.816+i*.013)+i*3.217
   const approach=lunch>=0&&i===4?bound((lunch-1.46)/1.93,0,1):1
   const x=100+u+.138*sin(a)-(lunch<0?0:(i===4?.558:.287)+.36*(1-approach))
   const z=90+v+.148*cos(a*.759)+(lunch>=0&&i===4?.26*(1-approach):0)
   const y=.112-world3D.data.height(x,z)
   const left=i<5?bump(elapsed-answers[0][i]-.077,.401):0
   const right=i<5?bump(elapsed-answers[1][i]-.121,.414):0
   const bounce=bump(age-.24-i*.118,.48)
   const q=motion?Math.max(left,right,bounce):0
   const scale=i===5?1.09:.739
   const look=hot===pads[i]&&i!==5
   const yaw=lunch>=0?1.62+.23*approach+.173*sin(a):.892+.395*sin(a+1.54)-.944*q
   draw('duck'+i,b=>duck(b,i),x,z,y+.028*sin(t*3.11+i)+.396*q,scale,yaw,.052*cos(3.08*t+i)+(motion?.172*(left-right):0),1+.097*q,0,-.253*q)
   const ring=motion ? .33+.162*sin(t*3.85+i):0
   draw('poolRing',b=>b.ring(0,0,0,.378,.031,'a0f9ed',19,4),x,z,y-.033,scale*(1.083+ring+.477*q+(look ? .33 : 0)))
  }
  if(!motion)return
  for(let j=0;j<(chorus?9:2);j++){
   const [x,z,k]=R.cherries[(j*5+2)%R.cherries.length],f=j<2?(.191*t+.38196*j)%1:unit((age-.029*j)/1.172)
   const a=7.14*f+j*8.11,u=x+100+k*(1.533*cos(j)+.517*sin(a)+f*.824)
   const v=z+90+k*(1.534*sin(j)+.642*cos(a*.73))
   draw('petal',b=>b.orb(0,0,0,.122,.031,.071,'ffc8db',7,4),u,v,3.817*k*(1-f)+.051,Math.min(1,f*7,(1-f)*7),a,1.66*sin(a))
  }
 }
 // The toys on the posts are siblings of the objects at the end of each
 // street. No floating labels or extra buttons at the fountain.
 function direction(b,n){
  const paint=['c66a12','e85918','117f9a','cf4168'][n]
  b.box(0,0,0,1.337,.753,.219,'86532c',.082)
  b.box(0,.022,.045,1.316,.722,.18,'f5daa0',.089)
  b.box(0,.022,.11,1.218,.636,.136,paint,.074)
  const a=[PI/2,PI,0,-PI/2][n]
  b.scope(Sculpt.transform(0,.016,.173,0,0,a,n===0||n===3?.757:1),()=>{
   b.box(-.061,0,0,.562,.119,.095,white,.034)
   for(const d of [-1,1]){
    b.rod([.276,0,0],[.056,.187*d,0],.062,white,8)
    b.orb(.056,.187*d,0,.061,.062,.062,white,7,5)
   }
  })
  for(const d of [-1,1])b.orb(.522*d,0,.188,.037,.037,.021,gold,8,4)
 }
 function beacon(b){
  b.rod([0,0,0],[0,.35,0],.312,white,12,.271)
  b.rod([0,.35,0],[0,.633,0],.272,red,12,.218)
  b.rod([0,.652,0],[0,.969,0],.17,'fff37b',10)
  for(const h of [.621,.9])b.rod([0,h,0],[0,h+.067,0],.269,'145277',11)
  b.rod([0,.961,0],[0,1.164,0],.322,red,11,.048)
  for(const d of [-1,1])b.box(.155*d,.775,.088,.03,.308,.044,'135367',.01)
  b.orb(0,.165,.294,.054,.116,.038,dark,7,5)
 }
 const toppers=[b=>wheel(b,'ffe09c'),b=>Riverside.orange(b,0,.363,0,.441),beacon,b=>duck(b,5)]
 function waymarks(draw,t,motion){
  for(const o of signs){
   const {x,z,n}=o
   const near=hot===o,played=rests.get('sign')?.target===o
   const k=motion?(near?.125:0)+(played?.36*bump(when('sign'),.574):0):0
   const yaw=[-.091,.156,-.137,-.162][n]
   draw('walkSign'+n,b=>direction(b,n),x,z+.116,1.493,1+k*.41,yaw,.047*sin(n*3)+k*.175,1,0,-.506)
   const h=[2.809,2.259,2.228,2.41][n]
   draw('walkMate'+n,toppers[n],x,z,h+k,1+k,yaw+(n===3?-.428:0),
    n===0?.855*t+.76*k:.052*sin(t*3.108+n*2.47)+k*.41,1,0,n===3?-.395:0)
  }
 }
 function place(draw,t,motion){
  const {x,z,width}=world3D
  const r=width*.57+1.685
  waymarks(draw,t,motion)
  if(z-r<68&&x+r>85&&x-r<108)hill(draw,t,motion)
  if(x-r<80&&z+r>72&&z-r<100)grove(draw,t,motion)
  if(x+r>123&&z+r>84&&z-r<103)port(draw,t,motion)
  if(z+r>109&&x+r>89&&x-r<115)garden(draw,t,motion)
 }
 const exploring=()=>away()||!!hot||!!action()
 return {hit,closest,action,touch,hint,place,toys,frame,step,away,exploring,get over(){return hot},unhover(){hot=null}}
})()
