'use strict'
// The printed route and the encounter director use the same seeded order.
// The chart is one canvas, redrawn only when the highlighted stop changes.
const SailingChart=(()=>{
 const ports=[[203,462],[102,259],[234,99],[473,127],[548,362],[329,302]]
 const sand='#ffe59f',paper='#fff9de',blue='#114660',water='#3397b8'
 const palette=[
  ['#cfdc68','#40985c','#397e43'],
  ['#ffe396','#ffc86c','#dc6657'],
  ['#a3a8e1','#6668b9','#333b79'],
  ['#effcfc','#77bcdc','#3880a5'],
  ['#f2edba','#8bc089','#477858']
 ]
 const land=['第一朵花','伴船過淺灘','點亮林道','爐火相傳','翻滾撞鐘']
 function dot(c,x,y,w,h,col,width=0){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI)
  if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}else{c.fillStyle=col;c.fill()}
 }
 function art(c,shape,col,line=0){
  const p=new Path2D(shape)
  if(line){c.strokeStyle=col;c.lineWidth=line;c.stroke(p)}
  else{c.fillStyle=col;c.fill(p)}
 }
 function tide(c){
  const tint=c.createLinearGradient(0,0,210,590)
  tint.addColorStop(0,'#87d9da');tint.addColorStop(.55,water);tint.addColorStop(1,'#256d9f')
  c.fillStyle=tint;c.fillRect(0,0,660,594)
  const rnd=Adventure8.rng(8594,11,102)
  c.save()
  for(let j=0;j<335;j++){
   c.save();c.translate(rnd()*680-20,rnd()*598)
   const size=.23+rnd()*1.33;c.scale(size,size)
   c.globalAlpha=.12+rnd()*.22
   c.rotate(-.075+rnd()*.15)
   art(c,j%4?'M0 0q3 2 8 0':'M0 0q4 5 8 0q4 5 8 0q4 5 8 0',j%6?'#dafcf2':'#226a93',1.52)
   c.restore()
  }
  // A compass rose and a pair of terns keep open water quiet.
  c.translate(62,60);c.rotate(-.21)
  dot(c,0,0,21,21,'#eafff1c2',1.6)
  dot(c,0,0,16,16,'#206b8777',1)
  for(let k=0;k<4;k++){
   c.rotate(Math.PI/2)
   art(c,'M0 -31L6 0H-6Z',k===3?'#e07254':paper)
   art(c,'M0 -31L0 0H-6Z',k===3?'#aa472b':'#316b7d')
  }
  dot(c,0,0,3,3,'#ffd67a');c.restore()
  for(const [x,y,z] of [[561,512,.94],[584,491,.61],[58,387,.63]]){
   c.save();c.translate(x,y);c.scale(z,z)
   art(c,'M-13 -4Q-7 -9 0 0Q5 -9 13 -5',paper,3.1)
   c.restore()
  }
 }
 function lane(c,i){
  const [x,y]=ports[i],[u,v]=ports[i+1]
  const a=Math.atan2(v-y,u-x),d=Math.hypot(u-x,v-y)
  c.save();c.translate(x,y);c.rotate(a)
  const bend=[-59,-41,-56,-65,-163][i]
  for(const k of [0,1]){
   c.strokeStyle=k?'#fff5be':'#146b8da0'
   c.lineWidth=k?3.5:6.4;c.setLineDash([6,9])
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(d*.5,bend,d,0);c.stroke()
  }
  c.translate(d*.51,bend*.5)
  art(c,'M-10 -8L11 0L-10 8L-6 0Z','#1c7891',3.4)
  art(c,'M-10 -8L11 0L-10 8L-6 0Z','#fff2ae')
  c.restore()
 }
 function island(c,n){
  const [hi,low,dark]=palette[n],rnd=Adventure8.rng(18,n+1,535)
  const border=new Path2D()
  for(let j=0;j<=64;j++){
   const a=j*Math.PI/32,r=1+Math.cos(4*a+n)*.087+Math.sin(7*a)*.044+Math.cos(15*a+n)*.02
   const x=Math.cos(a)*67*r,y=Math.sin(a)*43*r
   if(!j)border.moveTo(x,y)
   else border.lineTo(x,y)
  }
  border.closePath()
  function fill(k,y,col){
   c.save();c.translate(0,y);c.scale(k,k);c.fillStyle=col;c.fill(border);c.restore()
  }
  fill(1.24,6,'#32f9cc30');fill(1.135,5,'#baffeed6')
  fill(1.06,4,'#28698196');fill(1.03,1,sand);fill(.91,-2,dark)
  fill(.91,-8,low);fill(.86,-14,hi)
  for(let j=0;j<12;j++){
   const a=rnd()*6.28,r=rnd()*13+33
   dot(c,r*Math.cos(a),-12+.58*r*Math.sin(a),1.5+rnd()*2.4,1.65,'#fffddb90')
  }
  // Tiny scenery grows from the shore, behind the chapter keepsake.
  for(const [x,y,s] of [[-42,-20,.8],[-30,-29,.88],[41,-13,.64],[34,-23,.91]]){
   c.save();c.translate(x,y);c.scale(s,s)
   dot(c,3,1,11,4,'#174f563f')
   if(n===0){
    art(c,'M0 0V-19','#795431',4)
    dot(c,0,-22,12,15,'#0e834f');dot(c,-2,-27,10,11,'#66b942');dot(c,-5,-32,5,4,'#b8dc58')
   }else if(n===1){
    art(c,'M0 0L-1 -30M0 -14Q-13 -12 -13 -23M0 -8Q12 -10 11 -18','#e96d56',6)
    for(const [a,b] of [[-1,-30],[-13,-23],[11,-18]])dot(c,a,b,3,3,'#ffad89')
   }else if(n===2){
    art(c,'M0 0L-2 -18','#ffedc2',7)
    art(c,'M-17 -13Q-2 -44 13 -13Q-1 -8 -17 -13','#9b3782')
    art(c,'M-17 -16Q-2 -47 13 -16Q-1 -12 -17 -16','#fd82b3')
    dot(c,-6,-23,3.4,2.7,paper);dot(c,4,-20,2,2,paper)
   }else if(n===3){
    art(c,'M-16 0L0 -42L23 0Z','#509ac2')
    art(c,'M0 -42L22 0L5 -1Z','#2e659c')
    art(c,'M-10 -17L0 -42L12 -20L4 -23L0 -17L-4 -23Z','#fff')
   }else{
    art(c,'M-6 -28H6V0H-6Z','#fff5da');art(c,'M4 -28H7V0H4Z','#c89f63')
    art(c,'M-9 -26H9M-8 -1H8','#e6aa33',5)
    dot(c,0,-33,4,4,'#ffcf50')
   }
   c.restore()
  }
  const tile=images['H0'+(n+1)]
  dot(c,1,-12,29,10,'#273a481a')
  if(tile?.naturalWidth)c.drawImage(tile,-38,-78,76,76)
 }
 function whale(c){
  c.save();c.translate(-7,-9)
  dot(c,0,13,68,26,'#0b455975')
  dot(c,0,18,79,28,'#c8f9ee7a',2.6)
  art(c,'M-58 7Q-58 -29 -10 -28C32 -29 39 15 63 -16Q43 -23 45 -39Q61 -41 68 -24Q71 -44 89 -42Q90 -22 74 -17Q59 44 -25 30Q-57 27 -58 7','#164367')
  art(c,'M-57 11Q-61 -26 -11 -27C27 -31 42 22 65 -16Q43 -26 47 -39Q60 -40 68 -21Q73 -44 89 -42Q86 -27 73 -18Q53 35 -35 22Z','#246292')
  art(c,'M-56 12Q-29 21 -4 11Q-15 31 -24 29Q-51 26 -56 12','#a6e1ee')
  art(c,'M-5 9Q5 32 28 22Q13 8 -5 9','#297fa4')
  dot(c,-33,-1,5,6,'#fff4d6');dot(c,-35,-1,3.4,4.4,'#183745')
  dot(c,-23,5,6,2.9,'#f59579')
  art(c,'M-39 -23Q-33 -56 0 -49Q11 -39 12 -24Z','#e7513b')
  art(c,'M-36 -26Q-31 -46 -8 -47','#ff8760',4)
  art(c,'M-50 -22Q-24 -27 14 -22','#622e2b',6)
  art(c,'M-49 -24Q-24 -29 14 -24','#f7af41',4)
  c.translate(24,-1);c.rotate(.28)
  art(c,'M-14 -10H14V10H-14Z',paper)
  art(c,'M-14 -9L0 2L14 -9','#e38c54',1.7)
  dot(c,0,0,3.6,3.6,'#e54c39');c.restore()
 }
 function paint(target,stops,index,here){
  const c=target.getContext('2d')
  c.save();c.scale(target.width/660,target.height/594);c.lineJoin='round';c.lineCap='round'
  tide(c)
  for(let i=0;i<5;i++)lane(c,i)
  for(let i=0;i<6;i++){
   const [x,y]=ports[i],n=stops[i],active=index===i
   c.save();c.translate(x,y)
   if(active||i===here)dot(c,0,0,91,62,i===here?'#fff7ac':'#fffedfbd',3)
   if(i===5)whale(c)
   else island(c,n)
   const text=(2*i+1)+'–'+(2*i+2)+'  '+(i===5?'回航':Longway.names[n])
   const w=i===5?131:115
   c.translate(0,57)
   c.beginPath();c.roundRect(-w/2,-16,w,32,16)
   c.fillStyle=active?'#ffdf83':blue;c.fill()
   c.font='1000 18px Travel,sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=active?blue:paper;c.fillText(text,0,-1,w-14)
   if(i%2){
    c.translate(w*.47,-16);c.rotate(.27)
    const path='M-12 -8L-5 -3L0 -12L6 -3L12 -8L9 7H-9Z'
    art(c,path,'#8e4a24',4)
    art(c,path,'#ffcf54')
    art(c,'M-7 3H7',paper,2)
   }
   if(i===here){dot(c,-w*.5-5,-8,8,8,paper);dot(c,-w*.5-5,-8,5,5,'#0494db')}
   c.restore()
  }
  c.restore()
 }
 function show(target){
  const home=atHome(),n=chart.chapter
  const route=home?Longway.previewRoute(n,chartRoute(n)):run.tour18
  const list=route.stops
  let selected=home?-1:route.leg
  const describe=i=>{
   const c=list[i],name=Atlas.chapters[c].name
   if(i===5)return name+' · 逆風郵鯨'
   return name+' · '+(i%2?Atlas.chapters[c].boss[(i-1)/2]:land[c])
  }
  const box=$('chartFocus')
  box.role='status'
  target.tabIndex=0
  target.ariaLabel='五境大航路。方向鍵查看各島。'+list.map((_,i)=>describe(i)).join('，')
  function highlight(i){
   selected=i
   paint(target,list,i,home?-1:route.leg)
   box.replaceChildren()
   const detail=$('routeHint')
   if(i<0){
    const best=Longway.stamp(profile.durations18?.[chartRoute(n).level])
    node('strong',box,'12 區 · 3 位首領 · 每送達 3 次得 1 琥珀')
    node('small',box,best?'最快 '+best+' · 最多送達 '+(profile.marks18||0)+' / 12':'帶著同一個背包，每兩區換島')
    detail.textContent=Longway.preview(n,chartRoute(n))
   }else{
    node('strong',box,'第 '+(i*2+1)+'–'+(i*2+2)+' 區　'+Atlas.chapters[list[i]].name)
    node('small',box,i===5?'翻滾回信，讓逆風郵鯨停下來':Postroad.gestures[list[i]])
    detail.textContent=i%2?'首領　'+(i===5?Postwhale.title:Atlas.chapters[list[i]].boss[(i-1)/2]):'下一站　'+Atlas.chapters[list[i+1]].name
   }
  }
  const hit=e=>{
   const r=target.getBoundingClientRect(),x=660*(e.clientX-r.x)/r.width,y=594*(e.clientY-r.y)/r.height
   return ports.findIndex(([a,b])=>Math.hypot((a-x)/95,(b-y)/91)<=1)
  }
  target.onpointermove=e=>{
   if(e.pointerType==='touch')return
   const k=hit(e)
   target.style.cursor=k<0?'default':'pointer'
   target.dataset.tip=k<0?'':describe(k)
   if(k>=0&&k!==selected)highlight(k)
  }
  target.onpointerdown=e=>{
   if(e.button)return
   const k=hit(e)
   highlight(k);if(k>=0)sound('leaf')
  }
  target.oncontextmenu=e=>{e.preventDefault();highlight(home?-1:route.leg)}
  target.onkeydown=e=>{
   const dir=/^(ArrowRight|ArrowDown)$/.test(e.code)?1:/^(ArrowUp|ArrowLeft)$/.test(e.code)?-1:0
   if(!dir)return
   e.preventDefault();e.stopPropagation()
   highlight(selected===-1?(dir<0?5:0):(selected+dir+6)%6)
  }
  highlight(selected)
 }
 return {show,paint,ports,land}
})()
