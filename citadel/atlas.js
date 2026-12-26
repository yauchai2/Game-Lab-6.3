'use strict'
/*
 * Survey in metres. X increases east, Z south. Y is elevation.
 * All consumers (runtime, printable plan, AI and Blender) sample this survey.
 * records: [centre X,centre Z, radius, floor Y, name], then independent
 * via points, side circuits, water lines and authored bridge spans.
 */
function surveyTable(){
 const chapters=[
  {id:'brook',name:'花溪遺跡',mark:'城門',land:'溪流與古樹',boss:['赤焰守衛','潮晶領主','炎冠魔王'],seed:2846,
   zones:[
    [84,151,11,.85,'花溪營地'],[112,136,13,2.4,'石門小徑'],[151,145,18,.9,'花溪草原'],
    [165,105,14,2.6,'日光果園'],[126,97,19,5.2,'破曉廣場'],[87,111,14,3.55,'蘑菇林地'],
    [47,129,16,1.2,'河畔遺跡'],[29,90,15,3.55,'森林祭壇'],[67,72,19,5.9,'古樹平原'],
    [32,37,15,2.1,'瀑布秘境'],[74,23,14,4.3,'雲階花園'],[113,49,15,5.65,'古代石橋'],[161,36,21,7.3,'浮空神殿']],
   via:[[[95,144]],[[130,139]],[[162,127]],[[146,99]],[[105,104]],[[66,120]],[[36,108]],[[50,82]],[[52,55]],[[52,28]],[[93,35]],[[136,43]]],
   loops:[[1,2,2.8,[123,156],[132,162]],[3,4,3.5,[154,81],[139,78]],[5,6,3,[68,105],[52,111]],[7,8,3.1,[36,64],[46,68]],[9,10,3,[55,44],[69,39]],[10,11,3.4,[101,18],[114,28]]],
   water:[[3.9,[97,183],[96,160],[95,144],[90,132],[66,120],[44,108],[12,111],[-5,118]],
    [4.5,[119,-4],[125,16],[136,43],[142,60],[164,70],[188,56],[204,56]],
    [5,[10,-5],[14,22],[13,43],[25,57],[50,54],[74,46],[92,60],[90,82],[107,91]],
    [3.25,[204,124],[179,120],[163,126],[142,119],[139,111]]],
   spans:[[0,.40,12,'timber'],[5,.51,13,'stone'],[8,.46,13,'timber'],[11,.49,15,'stone']],
   falls:[[15.6,27.8,5.1],[128.4,22.5,3.6]],pools:[[149,148,4.3],[49,124,3.8],[29,41,4.3],[107,52,3.5]],
   details:['門廊','古道','風車','果樹','競技場','菌傘','遺柱','祭壇','巨木','水簾','花壇','高塔','神殿']
  },
  {id:'tide',name:'珊瑚群島',mark:'潮汐',land:'白沙、棕櫚與木棧道',boss:['蟹鉗船長','藍礁巨鯊','潮汐龍王'],seed:109,
   zones:[
    [26,148,11,1.2,'貝殼小港'],[57,136,13,1.6,'浮木灘'],[90,153,15,.84,'椰林海角'],[133,146,14,1.7,'珊瑚礁坪'],
    [166,122,18,2.5,'燈塔灣'],[118,106,14,.8,'飛魚沙洲'],[78,105,16,1.15,'藍潮海穴'],[39,102,13,2.75,'沉船礁'],
    [28,61,19,1.6,'鯊牙淺灘'],[60,25,15,2.45,'南十字港'],[101,39,16,.9,'琉璃灣'],[128,67,14,2.9,'風帆岬'],[164,34,21,4.15,'海王之台']],
   via:[[[40,137]],[[76,144]],[[112,150]],[[153,132]],[[142,114]],[[98,106]],[[59,103]],[[34,81]],[[44,43]],[[79,32]],[[115,52]],[[146,50]]],
   loops:[[1,2,3.1,[53,158],[68,165]],[3,4,3,[155,158],[176,148]],[5,6,3.2,[99,87],[81,87]],[7,8,3,[14,95],[9,81]],[9,10,2.8,[76,55],[92,58]],[10,11,3.1,[92,68],[110,82]]],
   water:[],sea:true,spans:[[0,.46,12,'timber'],[2,.51,16,'timber'],[4,.5,18,'timber'],[6,.48,13,'stone'],[7,.52,13,'timber'],[8,.5,16,'timber'],[10,.55,12,'timber'],[11,.5,18,'stone']],
   falls:[],pools:[[88,157,5.5],[117,101,4.5],[28,61,5.34],[105,43,5.6]],
   details:['棧橋','浮標','椰林','珊瑚','燈塔','沙洲','海蝕洞','沉船','鯊牙','船塢','貝殼','船帆','海螺殿']
  },
  {id:'mycelium',name:'螢光菌森',mark:'夢蕈',land:'巨菌、螢火與孢子湖',boss:['毒傘長老','月蛾女王','幻夢菌主'],seed:3794,
   zones:[
    [93,155,11,3.5,'螢火庭院'],[64,136,14,1.35,'藍傘小徑'],[26,145,16,2.25,'孢子窩'],[34,107,13,4.9,'藥師谷'],
    [27,65,18,6.3,'巨傘之丘'],[47,27,14,4.6,'夜露園'],[86,34,15,2.3,'發光樹根'],[74,76,14,1.4,'朽木潭'],
    [110,103,19,3.8,'月蛾巢'],[145,138,15,5.15,'紫霧叢林'],[171,98,14,3.2,'水晶菌窟'],[158,61,13,1.25,'絲絨林'],[132,27,20,4.05,'眠菌王座']],
   via:[[[78,143]],[[44,141]],[[23,124]],[[31,87]],[[38,44]],[[67,31]],[[80,55]],[[93,89]],[[127,120]],[[157,118]],[[169,78]],[[145,44]]],
   loops:[[1,2,2.7,[55,158],[46,166]],[3,4,3,[51,92],[48,74]],[5,6,3,[58,11],[77,14]],[7,8,3,[75,102],[87,117]],[9,10,3,[175,156],[185,130]],[10,11,3,[144,88],[136,73]]],
   water:[[4.2,[40,-5],[62,11],[67,31],[80,55],[109,67],[133,55],[154,68],[176,57],[204,29]],[5,[20,179],[41,128],[62,113],[79,91],[103,103],[127,120],[123,150],[131,185]]],
   spans:[[4,.53,13,'timber'],[6,.51,15,'timber'],[8,.49,14,'timber'],[11,.48,14,'stone']],
   falls:[[49,4.7,4.4]],pools:[[60,131,4.2],[71,73,4.6],[161,58,3.4]],
   details:['夜燈','傘蓋','菌床','靈草','紫傘','露水','盤根','朽木','光繭','螢火','晶簇','絨簾','夢蕈']
  },
  {id:'snow',name:'霜晶雪嶺',mark:'冰晶',land:'針葉林、雪峰與冰宮',boss:['雪角巨獸','凜霜守將','極光女王'],seed:684,
   zones:[
    [167,149,11,.85,'松雪小站'],[130,140,14,2.75,'雪鞋小徑'],[92,150,15,1.55,'冰鏡湖'],[57,134,14,4,'藍晶谷'],
    [26,108,18,6.7,'雪獸巢穴'],[59,84,13,4.45,'風雪隘口'],[93,107,14,5.8,'掛霜村'],[132,95,14,7.75,'銀杉峰'],
    [166,72,18,9.8,'北關城牆'],[141,34,14,7.3,'雪崩冰川'],[102,53,14,9.8,'霜雪迴廊'],[69,24,13,11.75,'冰冠台'],[30,42,20,13.65,'極光王城']],
   via:[[[149,144]],[[111,147]],[[76,141]],[[41,122]],[[42,96]],[[76,94]],[[112,101]],[[150,83]],[[154,52]],[[121,43]],[[85,39]],[[50,32]]],
   loops:[[1,2,3.1,[117,123],[100,129]],[3,4,3,[29,151],[13,130]],[5,6,3,[76,69],[93,83]],[7,8,3.2,[148,113],[169,106]],[9,10,3.3,[120,14],[101,20]],[10,11,3.1,[75,60],[57,50]]],
   water:[[4,[-5,62],[35,67],[64,60],[88,75],[111,97],[117,135],[113,184]],[5,[138,-5],[128,39],[151,46],[171,36],[205,43]]],
   spans:[[1,.50,14,'timber'],[5,.5,13,'stone'],[6,.49,14,'timber'],[8,.51,17,'stone'],[11,.5,14,'stone']],
   falls:[[159.5,40.4,5.5]],pools:[[93,151,6.3],[62,86,4.3],[139,32,5.1]],
   details:['炭爐','雪松','冰湖','晶礦','冰牙','關口','暖屋','銀杉','冰牆','冰河','晶廊','尖塔','雪宮']
  },
  {id:'sky',name:'雲海神域',mark:'天環',land:'浮島、雲橋與黃金穹頂',boss:['神殿衛士','鳴雷巨像','日輪之主'],seed:7725,
   zones:[
    [36,147,11,2.5,'曦光台'],[23,111,13,4.5,'浮島邊境'],[63,119,15,3.5,'雲澗廊'],[99,147,14,6.15,'流雲花園'],
    [146,140,19,8.25,'日耀祭場'],[173,100,13,6.85,'飛翼之門'],[131,87,15,8.9,'雲橋台'],[89,82,14,10.25,'天使迴廊'],
    [44,74,19,12.45,'雷音聖所'],[29,31,13,10.7,'破曉浮亭'],[75,28,15,12.75,'光輪環廊'],[116,40,14,14.5,'凌空長橋'],[163,33,21,16.8,'太陽之心']],
   via:[[[29,130]],[[43,115]],[[81,133]],[[122,144]],[[159,120]],[[151,94]],[[110,84]],[[66,78]],[[36,52]],[[52,30]],[[95,34]],[[140,36]]],
   loops:[[1,2,3,[37,105],[54,105]],[3,4,3,[110,120],[127,119]],[5,6,2.85,[150,69],[131,66]],[7,8,3.4,[70,59],[55,48]],[9,10,3,[44,15],[60,11]],[10,11,3,[83,52],[99,60]]],
   water:[],abyss:true,spans:Array.from({length:12},(_,j)=>[j,.5,j===0?13:16,'sky']),
   falls:[],pools:[[65,122,4],[93,81,4.6],[102,143,4.5]],
   details:['曦光','天梯','雲廊','金枝','光輪','飛翼','雲橋','白羽','雷印','浮亭','月環','金橋','日輪']
  }
 ]
 const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
 const smooth=v=>(v=clamp(v),v*v*(3-2*v))
 const lerp=(a,b,t)=>a+(b-a)*t
 function rng(seed){return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}}
 const noise=(x,z)=>.49*Math.sin(.84*x+.43*z+.87*Math.sin(.67*z))+.27*Math.sin(-.76*x+1.27*z+.6*Math.cos(x))+.24*Math.cos(2.26*x+1.89*z)
 function spline(nodes,step=.6){
  let a=[],s=0
  for(let j=1;j<nodes.length;j++){
   const p=nodes[j-2]||nodes[j-1],q=nodes[j-1],r=nodes[j],u=nodes[j+1]||r
   const n=Math.max(4,Math.round(Math.hypot(q[0]-r[0],q[1]-r[1])/step))
   for(let k=j===1?0:1;k<=n;k++){
    const t=k/n,f=t*t,g=f*t
    const b=q.map((v,i)=>v+.5*((r[i]-p[i])*t+(2*p[i]-5*v+4*r[i]-u[i])*f+(3*v-3*r[i]+u[i]-p[i])*g))
    if(a.length)s+=Math.hypot(b[0]-a.at(-1).x,b[1]-a.at(-1).z)
    a.push({x:b[0],z:b[1],s})
   }
  }
  for(const p of a)p.t=p.s/s
  return a
 }
 function along(line,t){
  let a=0,b=line.length-1;t=clamp(t)
  while(b-a>1){const mid=(a+b)>>1;if(line[mid].t>t)b=mid;else a=mid}
  const l=line[a],r=line[b],f=(t-l.t)/(r.t-l.t)
  return {x:lerp(l.x,r.x,f),z:lerp(l.z,r.z,f),h:lerp(l.h||0,r.h||0,f),a:Math.atan2(r.z-l.z,r.x-l.x)}
 }

 const W=200,D=180,Q=4,N=W*Q+1,H=D*Q+1,len=N*H
 const index=(x,z)=>clamp(Math.round(x*Q),0,N-1)+clamp(Math.round(z*Q),0,H-1)*N
 function sample(array,x,z){
  const a=clamp(x*Q,0,N-1.00001),b=clamp(z*Q,0,H-1.00001)
  const u=a|0,v=b|0,i=v*N+u,k=a-u
  return lerp(lerp(array[i],array[i+1],k),lerp(array[i+N],array[i+N+1],k),b-v)
 }
 function blur(array,pas){
  const copy=new Float32Array(len)
  for(let j=0;j<pas;j++){
   for(let i=1;i<len-1;i++)copy[i]=.25*(array[i-1]+2*array[i]+array[i+1])
   for(let i=N;i<len-N;i++)array[i]=.25*(copy[i-N]+2*copy[i]+copy[i+N])
  }
 }
 // Continue the visible slopes beyond the player boundary. The first row
 // is shared with the live grid and stays watertight at every camera scale.
 function margin(s,x,z){
  const px=clamp(x,0,W),pz=clamp(z,0,D)
  const {water,ground,waveY}=s.samples
  const from=(a)=>sample(a,px,pz),d=Math.hypot(px-x,pz-z)
  const spread=smooth(d/7.9),w=from(water),river=1-smooth((w-.06)/2.31)
  const tide=from(waveY),h=from(ground)
  const current=(.67*Math.sin(d*.54)+.38*Math.sin(d*1.33))*spread
  const bank=s.book.sea?w-d:w+current
  const hill=(1-river)*spread*(2.21+noise(x*.27,z*.27)*1.8+noise(x,z)*.4+d*.052)
  return {ground:s.book.sea?lerp(h,-1.48,spread):h+hill+current*.37,water:bank,waveY:tide}
 }
 function plan(chapter=0,route=null){
  let book=chapters[chapter]
  if(route){
   // Keep distant scenery as a backdrop, but omit inactive connecting roads.
   const zones=book.zones.map(z=>z.slice()),via=book.via.slice(0,route.size).map(line=>line.map(p=>p.slice()))
   if(chapter===0&&route.size===4){
    zones[0].splice(0,2,92,147)
    zones[3].splice(0,2,159,109)
    via[0]=[[101,143]];via[2]=[[158,128]];via[3]=[[142,101]]
    if(route.bridge15){
     // The tributary ends before the chest trail. Keep the original world
     // (including collision, prop IDs and saved rest positions) for old runs.
     zones[2][4]='花溪橋頭'
     book={...book,spans:[...book.spans,[1,.51,12,'stone']],
      water:[...book.water,[2.2,[139,111],[135,124],[132,135],[131,144],[130,149]]]}
    }
   }
   zones[route.size][2]=Math.max(20,zones[route.size][2])
   for(const i of route.bosses)zones[i][2]=Math.max(18,zones[i][2])
   if(route.variant)via.forEach((a,i)=>{if(!book.spans.some(s=>s[0]===i))for(const p of a)p[0]+=((i%2)*2-1)*(route.variant===1?3:-3)})
   book={...book,zones,via,loops:book.loops.filter(([a,b])=>b<=route.size&&(chapter!==0||route.size!==4||a===1)),spans:book.spans.filter(s=>s[0]<route.size)}
  }
  const zones=book.zones.map(([x,z,r,h,name],i)=>({x,z,r,h,name,i,boss:route?route.bosses.includes(i):!!i&&i%4===0,icon:book.details[i]}))
  const streams=book.water.map(([radius,...nodes])=>({radius,line:spline(nodes,1.3)}))
  const routes=[],bridges=[],shrines=[],chests=[],packs=[],steps=[]
  function road(from,to,width,via,side=false){
   const A=zones[from],B=zones[to]
   const line=spline([[A.x,A.z],...via,[B.x,B.z]],.96),length=line.at(-1).s
   const def=!side&&book.spans.find(b=>b[0]===from)
   // The deck and the walk surface have *identical* ends and grades.
   const span=def&&Math.min(def[2],length*.45)
   const L=def?length*def[1]-span*.5:Math.min(length*.34,A.r*.66),R=def?length*def[1]+span*.5:Math.max(length*.66,length-B.r*.66)
   for(const p of line){
    const t=clamp((p.s-L)/(R-L))
    p.h=lerp(A.h,B.h,def?t:smooth(t))
    p.width=width
   }
   const path={from,to,width,via,length,line,side,at:t=>along(line,t)}
   if(def){
    const a=path.at(L/length),b=path.at(R/length),c=path.at(def[1])
    const w=def[3]==='stone'?6.4:def[3]==='sky'?5.65:4.9
    const angle=Math.atan2(b.z-a.z,b.x-a.x)
    const d=Math.hypot(b.x-a.x,b.z-a.z)
    path.bridge={...c,x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,a:angle,length:d,w,start:a,end:b,style:def[3],from,delta:b.h-a.h}
    bridges.push(path.bridge)
   }else if(!side&&Math.abs(A.h-B.h)>1.7){
    const p=path.at(.5)
    steps.push({...p,delta:B.h-A.h,from,length:Math.min(8,R-L),w:5})
   }
   routes.push(path)
   if(side){
    const p=path.at(.51)
    shrines.push({...p,r:5.6,i:shrines.length,from,kind:['chest','ward','trial','chest','spring','ward'][shrines.length]})
   }else{
    chests.push({...path.at(.69),from})
    packs.push({...path.at(.55),from})
   }
  }
  book.via.forEach((nodes,j)=>road(j,j+1,j===0?5.2:j%3===0?5.8:5.05,nodes))
  for(const [a,b,r,...via] of book.loops)road(a,b,r,via,true)
  return {chapter,book,zones,streams,routes,bridges,shrines,chests,packs,steps}
 }
 function survey(chapter=0,route=null){
  const {book,zones,streams,routes,bridges,shrines,chests,packs,steps}=plan(chapter,route)
  const grid=v=>new Float32Array(len).fill(v)
  const land=grid(99),track=grid(99),water=grid(99),ground=grid(0),floor=grid(0),pool=grid(99),waveY=grid(-1),deck=grid(-99),stone=grid(99)
  const vgroup=new Int16Array(len).fill(-1)
  const grade=grid(999),field=grid(999),claim=new Int16Array(len)
  const streamY=grid(-99),cut=grid(99)
  function stamp(x,z,r,fn){
   const x0=Math.max(0,Math.floor((x-r)*Q)),x1=Math.min(N-1,Math.ceil((x+r)*Q))
   const z0=Math.max(0,Math.floor((z-r)*Q)),z1=Math.min(H-1,Math.ceil((z+r)*Q))
   for(let b=z0;b<=z1;b++)for(let a=x0;a<=x1;a++){
    const dx=a/Q-x,dz=b/Q-z,d=Math.sqrt(dx*dx+dz*dz)
    if(d<=r)fn(b*N+a,d,dx,dz)
   }
  }
  function stampLine(points,reach,fn){
   for(let j=1;j<points.length;j++){
    const p=points[j-1],q=points[j],ax=q.x-p.x,az=q.z-p.z,L=ax*ax+az*az
    const rr=reach+Math.sqrt(L),x0=Math.max(0,Math.floor((p.x-rr)*Q)),x1=Math.min(N-1,Math.ceil((p.x+rr)*Q))
    const z0=Math.max(0,Math.floor((p.z-rr)*Q)),z1=Math.min(H-1,Math.ceil((p.z+rr)*Q))
    for(let b=z0;b<=z1;b++)for(let a=x0;a<=x1;a++){
     const dx=a/Q-p.x,dz=b/Q-p.z,t=clamp((dx*ax+dz*az)/L)
     const rx=dx-ax*t,rz=dz-az*t,d2=rx*rx+rz*rz
     if(d2<=reach*reach)fn(b*N+a,Math.sqrt(d2),t,p,q)
    }
   }
  }
  for(const a of zones){
   stamp(a.x,a.z,a.r+25,(i,d)=>{
    const gap=d-a.r
    if(gap<land[i])land[i]=gap
    if(gap<field[i]){field[i]=gap;claim[i]=a.i}
    if(gap<grade[i]){grade[i]=gap;floor[i]=a.h}
   })
  }
  for(const a of shrines)stamp(a.x,a.z,a.r+8,(i,d)=>{
   if(d-a.r<land[i])land[i]=d-a.r
   if(d-a.r<grade[i]){grade[i]=d-a.r;floor[i]=a.h}
  })
  for(const route of routes){
   const width=route.width
   stampLine(route.line,width+7,(i,d,t,p,q)=>{
    const gap=d-width
    if(gap<land[i])land[i]=gap
    // Give the main road priority over the grass verge on a side route.
    const y=lerp(p.h,q.h,t)
    if(gap<grade[i]-.02){grade[i]=gap;floor[i]=y}
    const s=d-(route.side?.94:1.91)
    if(s<track[i])track[i]=s
   })
  }
  for(const a of steps){
   const cs=Math.cos(a.a),sn=Math.sin(a.a)
   stamp(a.x,a.z,9,(i,d,x,z)=>{
    const along=x*cs+z*sn,side=z*cs-x*sn
    stone[i]=Math.min(stone[i],Math.max(Math.abs(along)-a.length*.5,Math.abs(side)-a.w*.5))
   })
  }
  for(const a of zones){
   const plaza=a.boss||a.i===7||a.i===11||a.i===4
   stamp(a.x,a.z,a.r+2,(i,d,dx,dz)=>{
    if(plaza)stone[i]=Math.min(stone[i],d-a.r*.64)
    if(!a.i)track[i]=Math.min(track[i],Math.hypot(dx*.81,dz)-2.2)
    else if(!plaza&&d<5.3)track[i]=Math.min(track[i],d-2.5)
   })
  }
  blur(floor,14)
  for(const {line,radius} of streams)stampLine(line,radius+10,(i,d)=>{
   water[i]=Math.min(water[i],d-radius)
  })
  for(const [x,z,r] of book.pools)stamp(x,z,r+3,(i,d)=>{
   if(d-r<pool[i])pool[i]=d-r
  })
  const bankSlope=grid(0)
  for(const [j,br] of bridges.entries()){
   const cs=Math.cos(br.a),sn=Math.sin(br.a),len=br.length,w=br.w*.5
   stamp(br.x,br.z,len*.5+10,(i,d,x,z)=>{
    const s=x*cs+z*sn,f=Math.abs(z*cs-x*sn),over=len*.5-Math.abs(s)
    if(over< -3||f>w+7)return
    const plane=lerp(br.start.h,br.end.h,clamp(.5+s/len))
    const h=plane+.17*Math.sin(Math.PI*clamp(s/len+.5))
    const submerged=Math.min(over-.87,7-f)+.34*noise(f+s*.11,s)
    if(over>.02&&f<=w+.1){
     floor[i]=h;deck[i]=h;vgroup[i]=j
    }
    if(!book.abyss&&over>-.1){
     const lower=smooth((over+.1)/1.26)*smooth((w+1.18-f)/1.06)
     bankSlope[i]=Math.max(bankSlope[i],lower)
    }
    const reach=smooth((over+3)/3)*smooth((w+6-f)/2)
    if(f<w+5)land[i]=lerp(land[i],f-w+.42,reach)
    if(submerged>-3){
     cut[i]=-submerged
     streamY[i]=Math.min(br.start.h,br.end.h)-1.35
    }
   })
  }
  for(let i=0;i<len;i++){
   const x=i%N/Q,z=(i/N|0)/Q,n=noise(x,z),broad=noise(x*.31+4,z*.31)
   const br=vgroup[i]>=0
   const delta=br?0:.46*broad+.32*n
   land[i]+=delta
   const gap=land[i],bank=book.sea||book.abyss?1.1-gap:water[i]+delta*.81
   const r=Math.min(Math.max(bank,.85-gap),cut[i]+.14*n)
   water[i]=br?Math.min(r,-.1):Math.max(r,1.19-gap)
   track[i]+=.38*n+.46*broad
   stone[i]+=.16*n+.27*broad
   pool[i]+=.28*n
   const rim=smooth((gap-1.3)*.18)
   const lawn=(.043*n+.09*broad)*(1-.8*smooth(-track[i]))*(1-.94*smooth(-stone[i]))
   const elevation=floor[i]+(br?0:lawn)
   const cliff=book.abyss?0:rim*(2.3+1.65*broad+.45*n+1.3*Math.sin(.17*x+.27*z))
   let y=book.abyss?-11:book.sea?0:floor[i]-.84
   if(streamY[i]>-90&&!book.sea&&!book.abyss)y=streamY[i]
   waveY[i]=y
   floor[i]=elevation
   ground[i]=br?elevation:elevation+cliff
  }
  if(!book.sea&&!book.abyss)blur(waveY,158)
  for(let i=0;i<len;i++){
   const w=water[i],p=pool[i],br=deck[i]>-80
   const shallow=!br&&p<.58
   if(shallow){
    waveY[i]=floor[i]+.016
    ground[i]=floor[i]-smooth((.47-p)/1.2)*.12
    if(chapter!==3)floor[i]=ground[i]
    water[i]=Math.min(w,p)
   }else if(br||w<1||bankSlope[i]){
    const d=Math.max(bankSlope[i],br?0:smooth((1.28-w)/2.53)*smooth((land[i]+.08)*2.5))
    ground[i]=book.abyss?(br?-15:floor[i]-smooth((land[i]-.18)*.39)*9.5):lerp(ground[i],waveY[i]-1.13,d)

   }
  }
  // Under the sky bridges, the trail and the island rim are deliberately
  // different. Use the distance to the nearest actual shore, including
  // both bridge abutments. This removes the strip of vertical wall that
  // would otherwise be generated directly below a walkable bridge.
  if(book.abyss){
   const dist=grid(25)
   for(let i=0;i<len;i++)if(land[i]<.02&&deck[i]<-90)dist[i]=0
   for(const step of [1,-1]){
    for(let j=step>0?1:H-2;j>0&&j<H-1;j+=step){
     for(let k=step>0?1:N-2;k>0&&k<N-1;k+=step){
      const i=k+j*N
      if(dist[i]>0)dist[i]=Math.min(dist[i],dist[i-step]+.25,dist[i-N*step]+.25,dist[i-N*step-1]+.3536,dist[i-N*step+1]+.3536)
     }
    }
   }
   const cliff=floor.slice()
   blur(cliff,14)
   for(let i=0;i<len;i++){
    if(dist[i]<.001)continue
    const x=i%N/Q,z=(i/N|0)/Q
    const g=dist[i]*(1+.089*noise(x*1.66,z*1.66))
    ground[i]=lerp(floor[i],cliff[i],smooth(g*1.15))-9.5*smooth((g-.126)/2.49)
   }
  }
  const lookup=(a,x,z)=>sample(a,x,z)
  const height=(x,z)=>lookup(floor,x,z)
  const space=(x,z)=>lookup(land,x,z)
  const closest=(x,z)=>zones[claim[index(x,z)]]
  const can=(x,z,r=0)=>space(x,z)<=-r
  function snap(x,z,margin=.32){
   for(let j=0;j<9;j++){
    const d=space(x,z)+margin
    if(d<.001)break
    const u=space(x+.16,z)-space(x-.16,z),v=space(x,z+.16)-space(x,z-.16)
    const mag=Math.hypot(u,v)
    if(mag<.001){
     const a=closest(x,z);x=lerp(x,a.x,.24);z=lerp(z,a.z,.24)
    }else{x-=u*d/mag;z-=v*d/mag}
   }
   if(!can(x,z)){const a=closest(x,z);x=a.x;z=a.z}
   return {x,z}
  }
  const samples={land,field,water,track,stone,deck,pool,floor,ground,waveY,claim}
  return {chapter,book,zones,streams,routes,bridges,shrines,chests,packs,steps,routeMode:route?.mode??2,samples,height,space,lookup,closest,snap,can}
 }
 return {chapters,plan,survey,margin,noise,rng,smooth,clamp,lerp,spline,along,W,D,Q,N,H,index,sample}
}
const Atlas=surveyTable()
if(typeof module!=='undefined'&&module.exports)module.exports=Atlas
