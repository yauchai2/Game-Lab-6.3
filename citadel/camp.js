'use strict'
// The two ornaments are original transparent renders from art/diorama.py.
function star(c,x,y,r,color,points=5){
 c.save();c.translate(x,y);c.beginPath()
 for(let j=0;j<2*points;j++){
  const a=j*PI/points,k=(j%2?.52:1)*r
  c.lineTo(Math.sin(a)*k,-Math.cos(a)*k)
 }
 c.closePath();c.strokeStyle=c.fillStyle=color;c.lineWidth=r*.14;c.lineJoin='round';c.stroke();c.fill();c.restore()
}
let campHover=-1
function avoidCart(h){blockCart(h)}
let quietTime=0,quietPose=0,greeted=false,shopPeek=0
function campIdle(moving,dt){
 const shop=toGame(journey.sites[2]),near=dist(hero,shop)<161
 const inspect=campHover===2||near||$('vendor').matches(':focus-visible')
 shopPeek=bound(shopPeek+dt*(inspect?5.6:-7),0,1)
 if(!near)greeted=false
 if(!prefs.motion||moving){
  quietTime=0
  if(['H02','H03','H04'].includes(anim.id))playMove('A01')
 }else if(anim.id==='A01'){
  quietTime+=dt
  if(near&&!greeted){
   greeted=true;quietTime=0
   playMove('H04',facing(shop.x-hero.x,shop.y-hero.y))
  }else if(quietTime>5.8){
   quietTime=0;playMove(quietPose++%2?'H03':'H02')
  }
 }else quietTime=0
}
function visitSite(j){
 if(!atCamp()||modal)return
 if(atHome()){Town.visit();return}
 if(j===0){sound('path');visitSky()}
 else if(j===1)start()
 else if(j===2)showBag(true)
}
function closestSite(){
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
