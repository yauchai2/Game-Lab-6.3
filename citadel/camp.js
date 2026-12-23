'use strict'
// The two ornaments are original transparent renders from art/diorama.py.
function star(c,x,y,r,color,points=4){
 c.save();c.translate(x,y);c.beginPath()
 for(let j=0;j<2*points;j++){
  const a=j*PI/points,k=(j%2?.52:1)*r
  c.lineTo(Math.sin(a)*k,-Math.cos(a)*k)
 }
 c.closePath();c.strokeStyle=c.fillStyle=color;c.lineWidth=r*.14;c.lineJoin='round';c.stroke();c.fill();c.restore()
}
let campHover=-1
function avoidCart(h){if(lab)blockCart(h)}
let quietTime=0,quietPose=0,greeted=false,shopPeek=0
function campIdle(moving,dt){
 const shop=toGame(journey.sites[2]),near=dist(hero,shop)<161
 const inspect=lab&&near
 shopPeek=bound(shopPeek+dt*(inspect?5.6:-7),0,1)
 if(!near)greeted=false
 if(!prefs.motion||moving){
  quietTime=0
  if(['H02','H03','H04'].includes(anim.id))playMove('A01')
 }else if(anim.id==='A01'){
  quietTime+=dt
  if(lab&&near&&!greeted){
   greeted=true;quietTime=0
   playMove('H04',facing(shop.x-hero.x,shop.y-hero.y))
  }else if(quietTime>5.8){
   quietTime=0;playMove(quietPose++%2?'H03':'H02')
  }
 }else quietTime=0
}
function visitSite(j){
 if(!atCamp()||modal)return
 if(atHome()){
  const toy=Courtyard.nearby(),local=TownLife.closest()
  if(Homecoming.near())Homecoming.visit()
  else if(local)TownLife.touch(local)
  else if(toy&&!(Waywind.atForge&&Spring.ready()))Courtyard.play(toy)
  else Town.visit()
  return
 }
 if(j===0){sound('path');visitSky()}
 else if(j===1)start()
 else if(j===2)showBag(true)
}
function closestSite(){
 // Outside the workshop there are no vendors or counters on the path.
 // After a pick the only field interaction is the next departure.
 if(!atHome()&&!lab&&!trial)return 1
 const sites=journey.sites.map(toGame)
 const distances=sites.map(s=>dist(s,hero)),min=Math.min(...distances)
 return min>137?1:distances.indexOf(min)
}
function showBag(on){
 if(!prep()||modal||lab)return
 if(atHome())return on&&Outfit.open()
 bagOpen=on;shopPeek=quietTime=0;clearActions();resetChoice()
 if(on){playMove('B06','E');sound('bag')}
 else{playMove('A01','NE');sound('drop')}
 renderUI();paintField()
}

// Identical square mint and raised rim to the 3D coins. Rasterise once so a
// pack of enemies can drop a full purse without creating new gradients per frame.
const mintToken=(()=>{
 let img
 return (c,x,y,w=32,h=w)=>{
  if(!img){
   img=document.createElement('canvas');img.width=img.height=112
   const q=img.getContext('2d')
   q.scale(3.5,3.5)
   function gloss(col){
    let v=q.createLinearGradient(9,1,22,30)
    col.forEach((ink,k)=>v.addColorStop(k/(col.length-1),ink))
    return v
   }
   const edge=gloss(['#ca650f','#fff8ab','#cd6205','#ffa900','#bb5603'])
   const rim=gloss(['#ffffdd','#ffcd30','#fff393','#ffcf1b','#ffa600'])
   const face=gloss(['#ffb40b','#ffc821','#eb8005','#ffbc0a'])
   dot(q,16,16.9,15,14.92,edge)
   dot(q,16,15.3,14.78,14.68,'#d07903')
   dot(q,16,15.3,14.17,14.17,rim)
   dot(q,16,15,11.75,11.77,'#c66b04')
   dot(q,16,15.54,11.63,11.5,face)
   q.save();q.translate(16,15.12);q.rotate(.21)
   rounded(q,-6,-5.4,12,12,2.1,'#b9630a')
   rounded(q,-6,-6,12,12,2.4,rim)
   rounded(q,-3.64,-3.64,7.28,7.28,1,'#7f3f10')
   rounded(q,-3.64,-2.3,7.28,6,1,'#b95c0b')
   q.restore()
   q.lineCap='round';q.strokeStyle='#fffdd6';q.lineWidth=1.48
   q.beginPath();q.arc(16,15.2,13,3.61,4.27);q.stroke()
  }
  c.drawImage(img,x,y,w,h)
 }
})()
function coinStack(c,x,y){
 c.save();c.translate(x,y)
 c.shadowBlur=4;c.shadowColor='#83411266';c.shadowOffsetY=2
 for(const [dx,dy,layers] of [[28,26,2],[2,29,2],[15,17,3]]){
  for(let i=0;i<layers;i++){
   const level=dy-i*6
   for(let k=4;k>=0;k-=2)mintToken(c,dx,level+k,34,18)
  }
 }
 c.restore()
}
