'use strict'
// Short, silent cut studies. Only one is ever mounted. Project the existing
// rig on an independent clock, without entering the combat or save systems.
let demo=null
function dropDemo(){
 if(!demo)return
 if(demo.trigger){
  demo.trigger.ariaExpanded='false'
  demo.trigger.querySelector('span').textContent='試看'
 }
 demo.el.remove();demo=null
}
function demoButton(parent,host,id,withIcon=false){
 const b=button(parent,'',()=>openDemo(host,id,b),'demoToggle')
 if(withIcon)icon(b,id)
 node('span',b,'試看')
 b.addEventListener('pointerenter',e=>{
  if(e.pointerType==='mouse'&&prefs.motion&&!demo){
   const t=setTimeout(()=>{if(b.isConnected&&b.matches(':hover')&&!demo)openDemo(host,id,b)},350)
   b.addEventListener('pointerleave',()=>clearTimeout(t),{once:true})
  }
 })
 b.ariaLabel='試看'+cuts[id][0]+'的招式';b.ariaExpanded='false'
 return b
}
function openDemo(host,id,trigger=null){
 const close=demo&&trigger&&demo.trigger===trigger
 dropDemo()
 if(close)return
 const el=button(host,'',()=>{
  if(demo?.el!==el)return
  if(!prefs.motion)demo.step=(demo.step+1)%7
  demo.start=performance.now();demo.last=-100;paintDemo(demo.start)
 },'demoView')
 el.dataset.cut=id
 el.ariaLabel=cuts[id][0]+(prefs.motion?'示範，點選重播':'示範，點選查看下一格')
 const screen=node('canvas',el);screen.width=680;screen.height=208
 const c=screen.getContext('2d');c.scale(2,2);c.imageSmoothingQuality='high'
 demo={el,c,id,trigger,start:performance.now(),last:-100,step:0}
 if(trigger){
  trigger.ariaExpanded='true';trigger.querySelector('span').textContent='收起'
  const parent=el.closest('#recipes,#card')
  if(parent){
   const a=el.getBoundingClientRect(),b=parent.getBoundingClientRect()
   if(a.bottom>b.bottom-12*scale)parent.scrollTop+=(a.bottom-b.bottom)/scale+15
   if(a.top<b.top)parent.scrollTop-=(b.top-a.top)/scale+15
  }
 }
 if(trigger)paintDemo(demo.start)
}
function paintDemo(now){
 if(!demo)return
 const {el,id,c,start,last,step}=demo
 if(el.parentElement?.classList.contains('pointerCard')&&el.isConnected&&el.parentElement.hidden)return
 if(!el.isConnected||el.closest('[hidden]')){dropDemo();return}
 if(now-last<32||last>=0&&!prefs.motion)return
 if(!el.getClientRects().length){dropDemo();return}
 demo.last=now
 const duration=2.96,n=Number(id.slice(1))
 const focus=[0,1.68,1.15,1.57,1,1.61,1.82,1.21,1.18,.96,1.52,1.06,1.68][n]
 const t=prefs.motion?((now-start)*.001)%duration:(focus+step*duration/7)%duration
 const col=cuts[id][3],light='#fff7d0',fire='#ff912f',cold='#67eeff',mint='#a7ffb6'
 const unit=v=>bound(v,0,1),slide=v=>{const q=unit(v);return q*q*(3-2*q)}
 const pt=(x,y)=>({x,y})
 const bg=c.createRadialGradient(155,135,6,170,82,195)
 bg.addColorStop(0,'#317375');bg.addColorStop(.64,'#20505d');bg.addColorStop(1,'#152e46')
 c.fillStyle=bg;c.fillRect(0,0,340,104)
 for(let j=0;j<38;j++){
  const x=(j*223+51)%345,y=(j*89+34)%100
  dot(c,x,y,.55+j%3*.18,.55+j%3*.18,j%5?'#acf8d143':'#ffdf9680')
 }
 for(let j=0;j<3;j++)dot(c,171,66,103+40*j,19+10*j,'#82ffc71c',1)
 for(let j=0;j<6;j++)shine(c,12+(j*83)%326,14+(j*53)%76,1.45+.8*Math.sin(t*4+j),col)
 function actor(x,y,move='A01',q=t*1.6,opacity=1){
  const m=model.moves[move]
  const f=(m.loop?q%1:unit(q))*(m.n-(m.loop?0:1))
  const frame=Knight.frame(move,resolveDir(move,'E'),Math.floor(f),f%1,0,false)
  const width=134,k=width/512
  c.save();c.globalAlpha=opacity
  dot(c,x,y,17,5,'#071c319c')
  c.drawImage(frame.image,x+(frame.ox-256)*k,y+(frame.oy-frame.rise-352)*k,width,width)
  c.restore()
 }
 function friend(x,y,k=1,w=47,hit=false){
  const im=enemyLooks[k]?.[28+(hit?13:Math.floor(12*t)%12)]
  if(!im?.naturalWidth)return
  c.save();c.translate(x,y)
  if(k<4)c.scale(-1,1)
  dot(c,0,0,w*.32,w*.10,'#071c3180')
  c.drawImage(im,-w/2,-w*rivalPivot[k],w,w)
  c.restore()
  if(hit)shine(c,x,y-w*.36,12,col)
 }
 function ring(x,y,r,hue=col,alpha=1){
  if(alpha<=0)return
  c.save();c.globalAlpha=unit(alpha)
  dot(c,x,y,r,r*.37,hue+'30')
  dot(c,x,y,r,.37*r,hue,1.7)
  dot(c,x,y,.85*r,.315*r,'#ffffedc4',.7)
  for(let j=0;j<4;j++)shine(c,x+Math.cos(j*PI/2+t*2)*r,y+Math.sin(j*PI/2+t*2)*r*.37,4,hue)
  c.restore()
 }
 function impact(x,y,r,dt,hue=col){
  if(dt<0||dt>.75)return
  const k=dt/.75
  ring(x,y,r*(1-(1-k)**3),hue,1-k*k)
  for(let j=0;j<9;j++){
   const a=j*TAU/9
   shine(c,x+Math.cos(a)*r*k,y-.5*r*k+r*.3*Math.sin(a)*k,7*(1-k),hue)
  }
  shine(c,x,y-10,16*(1-k),hue)
 }
 function trail(path,time,hue){
  const p=path(time)
  for(let j=1;j<=12;j++){
   const q=path(Math.max(0,time-j*.021))
   dot(c,q.x,q.y,7-j*.55,5-j*.4,hue+'67')
  }
  dot(c,p.x,p.y,7,7,hue)
  dot(c,p.x,p.y,4,4,'#fff5c5');shine(c,p.x,p.y,8,hue)
 }
 function arc(x,y,r,age,hue=col){
  if(age<0||age>.46)return
  const a=age/.46
  c.save();c.translate(x,y);c.scale(1,.69);c.globalAlpha=Math.sin(a*PI)**.58
  c.rotate((a-.5)*1.95);c.lineCap='round'
  for(const [w,f] of [[12,hue+'40'],[6,hue],[2,light]]){
   c.beginPath();c.arc(0,0,r,-1.25,1.25);c.lineWidth=w;c.strokeStyle=f;c.stroke()
  }
  c.restore()
  shine(c,x+r+1,y,11*Math.sin(a*PI),hue)
 }
 function cast(x,y,start=.08){
  const u=(t-start)/.78
  if(u<0||u>=1)actor(x,y)
  else actor(x,y,'E02',u)
 }
 function slice(x,y,start,ghost=false){
  const u=(t-start)/.77
  if(u>=0&&u<1)actor(x,y,'D01',u,ghost?.48:1)
  else if(!ghost)actor(x,y)
  arc(x,y-24,60,t-start-.24,ghost?cold:fire)
 }
 switch(n){
 case 1:{
  const dt=t-.37,dy=18*slide((t-.94)/.7)
  const path=v=>v<=.86?pt(75+v*251,45):pt(291-(v-.86)*244,45+(v-.86)*dy)
  const p=path(dt)
  cast(53,68+dy)
  for(let x of [147,228])friend(x,71,1,49,Math.abs(x-p.x)<18&&dt<1.84)
  if(dt>0&&dt<1.84){
   const k=dt>.86?col:fire
   line(c,pt(75,45),pt(291,45),'#ffe09159',1)
   if(dt>.86)line(c,pt(291,45),pt(55,45+dy),col+'77',1.4)
   for(let j=0;j<3;j++){
    const u=pt(p.x-30*(dt>.86?-1:1)+j*5,p.y)
    line(c,pt(u.x,u.y-4),pt(u.x+(dt>.86?-4:4),u.y),k,1.5)
    line(c,pt(u.x,u.y+4),pt(u.x+(dt>.86?-4:4),u.y),k,1.5)
   }
   trail(path,dt,k)
  }
  impact(291,45,15,dt-.86)
  break
 }
 case 2:{
  const x=140+45*slide((t-.52)/1.88),dt=t-.34
  const path=(v,j)=>{const a=j*TAU/3+v*5.4,r=75*unit(Math.min(v*7,(2.4-v)*5));return pt(x+Math.cos(a)*r,51+Math.sin(a)*r*.4)}
  if(dt>0&&dt<2.4)dot(c,x,51,75,30,col+'99',1)
  for(const u of [70,255])friend(u,73,1,46,[0,1,2].some(j=>dist(pt(u,52),path(dt,j))<19))
  for(let layer of [0,1]){
   if(layer)cast(x,77)
   if(dt>0&&dt<2.4)for(let j=0;j<3;j++)if(+(path(dt,j).y>=51)===layer)trail(v=>path(v,j),dt,j===0?col:fire)
  }
  break
 }
 case 3:{
  cast(60,76,t>1?1.05:.08)
  const dt=t-1.42
  if(t>.4&&dt<0){
   ring(232,67,49*slide((t-.4)*5))
   star(c,232,52,8+Math.sin(t*10),col,4)
  }
  for(let x of [200,258])friend(x,72,1,45,dt>0&&dt<.24)
  impact(230,68,77,dt)
  if(dt>0&&dt<.48)for(let j=0;j<7;j++)shine(c,181+j*16,54-100*dt,10*(1-dt/.48),col)
  break
 }
 case 4:{
  const dt=t-.32,x=49+228*unit(dt/.77)
  for(let j=0;j<4;j++){
   const v=dt-j*.19
   if(v<0||v>1.62)continue
   const p=65+j*55
   ring(p,71,34+3*Math.sin(v*13),fire,Math.min(1,(1.62-v)*2))
   for(let k=0;k<4;k++)shine(c,p+Math.cos(k*9)*25,65-12*Math.sin(6*v+k),6,fire)
  }
  friend(130,61);friend(205,73)
  if(dt>0&&dt<.77)actor(x,72,'A03',.23+dt*.73)
  else actor(x,72)
  break
 }
 case 5:{
  const dt=t-1.41
  const x=131
  if(t<.74)cast(x,74)
  else if(dt<.3)actor(x,74,'B02')
  else actor(x,74)
  friend(246+28*slide(dt/.28),73,2,65,dt>0&&dt<.26)
  if(dt<0&&t>.37){
   dot(c,x+2,48,39,38,col+'28');dot(c,x+2,48,39,38,col,2)
   shine(c,x+34,24,6,col)
  }
  if(t>.96&&dt<0)trail(v=>pt(239-v*161,50),t-.96,fire)
  impact(x+3,67,133,dt)
  if(dt>0&&dt<.94)for(let j=0;j<5;j++){
   const x1=x+22*Math.sin(j*9),y=66-j*8-dt*34
   line(c,pt(x1-4,y),pt(x1+4,y),mint,2.7);line(c,pt(x1,y-4),pt(x1,y+4),mint,2.7)
  }
  break
 }
 case 6:{
  const q=slide((t-.3)*2.6)
  slice(61,76,1.34)
  if(q<1)for(let j of [-1,1])friend(167+j*46*(1-q),74,4,48)
  else friend(167,76,4,97)
  impact(167,67,51,t-.62)
  friend(246,70,1,51,t>1.68&&t<2.04)
  arc(169,48,72,t-1.58,mint)
  break
 }
 case 7:{
  const x=126-40*slide((t-1.05)*3.4)
  friend(192,73,1,62,(t>.74&&t<.97)||(t>1.12&&t<1.39))
  slice(x,76,.35)
  if(t>.82)slice(126,76,.71,true)
  break
 }
 case 8:case 12:{
  const dt=t-.39,land=dt-.62,back=land-.68
  const x=56+154*slide(dt/.62)-(n===12?154*slide(back*9):0)
  if(n===8){
   const m=slide(land*3.1)
   friend(148-m*46,69,1,49,land>0&&land<.3)
   friend(258+m*38,75,2,54,land>0&&land<.3)
   impact(210,73,91,land)
  }else{
   if(dt>0&&back<.12){
    c.save();c.setLineDash([5,5]);line(c,pt(56,76),pt(x,76),col+'9f',1.8);c.restore()
    ring(56,76,25);actor(56,76,'A01',.3,.22)
   }
   impact(210,71,39,back);impact(56,71,32,back-.08)
   if(back>=0&&back<.22)line(c,pt(56,56),pt(210,56),col,3)
  }
  if(dt>0&&land<0)actor(x,76,'C08',dt/.62)
  else actor(x,76)
  break
 }
 case 9:{
  const dt=t-.39
  const y=47+31*Math.sin(3.9*dt-PI/2)
  if(dt<0)actor(56,75,'E04',t/.39)
  else if(dt<1.68)actor(56,75,'E05',dt*1.4)
  else actor(56,75)
  for(let j=0;j<3;j++){
   const x=159+j*59,y1=22+j*23
   friend(x,y1+18,1,46,dt>=0&&dt<1.68&&Math.abs(y1-(48+(y-48)*(x-81)/235))<15)
  }
  if(dt>=0&&dt<1.68){
   const a=pt(81,48),b=pt(316,y)
   for(let [k,w] of [[fire+'60',17],[fire,9],[light,3]])line(c,a,b,k,w)
   for(let j=0;j<=5;j++){
    const v=(dt*2+j/6)%1
    shine(c,a.x+235*v,48+v*(y-48),5,col)
   }
   shine(c,b.x,b.y,10,col)
  }
  break
 }
 case 10:{
  if(t<1.46)actor(47,75,'E08',t/1.46)
  else actor(47,75)
  for(let j=0;j<4;j++){
   const x=111+j*58,dt=t-.82-j*.25
   friend(x,74,j%2,44,dt>0&&dt<.24)
   if(dt<0&&dt>-.46){
    const y=61+dt*163
    line(c,pt(x,0),pt(x,y),'#ffe18877',12)
    dot(c,x,y,9,10,'#ff9340');dot(c,x-1,y-1,5,6,light)
   }
   impact(x,69,35,dt,'#ffce52')
  }
  break
 }
 case 11:{
  const dt=t-.68,x=105+212*dt
  slice(49,76,.25)
  for(let j=0;j<3;j++)friend(145+j*64,73,1,47,Math.abs(145+j*64-x)<17)
  if(dt>0&&dt<1.01)arc(x-42,49,42,.23,cold)
  break
 }
 }
 c.fillStyle=col;c.fillRect(0,101,t/duration*340,3)
}
