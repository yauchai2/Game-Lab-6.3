'use strict'
// Four paintings per realm. The first three occupy the party's boss rings.
// The fourth ties the two smaller clearings together. Terrain shading adds
// broad brush variation, weather and the moving shadows of trees and actors.
const Courts=(()=>{
 const pi=Math.PI,tau=2*pi
 // The first clear, short routes and expeditions do not share boss zones.
 // Follow the atlas footprint and the encounter portrait in this survey.
 function placement(s){
  const slots=[]
  if(!s.city)for(const zone of s.zones){
   if(!zone.boss)continue
   const portrait=typeof Dungeons==='undefined'?slots.length:Dungeons.portrait(s.chapter,s.routeMode,slots.length)
   slots.push(new THREE.Vector4(zone.x,zone.z,zone.r*.64,portrait))
  }
  for(const i of [4,7,11]){
   const zone=s.zones[i]
   if(!zone||zone.boss||slots.length===5)continue
   slots.push(new THREE.Vector4(zone.x,zone.z,zone.r*.64,3))
  }
  while(slots.length<5)slots.push(new THREE.Vector4(-100,-100,1,3))
  return slots
 }
 function create(s){
  const atlas=document.createElement('canvas'),N=896
  atlas.width=atlas.height=2*N
  const c=atlas.getContext('2d')
  for(let i=0;i<4;i++){
   c.save();c.translate((i%2+.5)*N,((i>>1)+.5)*N);c.scale(N/1000,N/1000)
   c.beginPath();c.rect(-500,-500,1000,1000);c.clip()
   draw(c,s.chapter,i);c.restore()
  }
  const map=new THREE.CanvasTexture(atlas)
  map.flipY=false;map.minFilter=THREE.LinearMipmapLinearFilter
  map.anisotropy=2
  return map
 }
 function draw(c,ch,i){
  const rand=Atlas.rng(14890+ch*109+i)
  const choice=t=>t[Math.floor(rand()*t.length)]
  const boss=i!==3
  function rep(n,fn){
   c.save()
   for(let j=0;j<n;j++){fn(j);c.rotate(tau/n)}
   c.restore()
  }
  function path(style,w=0){
   if(w){c.strokeStyle=style;c.lineWidth=w;c.stroke()}
   else{c.fillStyle=style;c.fill()}
  }
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function round(r,color,w=0,x=0,y=0){
   c.beginPath();c.arc(x,y,r,0,tau);path(color,w)
  }
  function line(p,color,w=3,close=false){
   c.beginPath()
   for(let a of p)c.lineTo(...a)
   if(close)c.closePath()
   path(color,w)
  }
  function gem(x,y,w,h,color){line([[x-w,y],[x,y-h],[x+w,y],[x,y+h]],color,0)}
  function ripple(x,y,r,a,b,color,w){
   c.beginPath();c.arc(x,y,r,a,b);path(color,w)
  }
  function leaf(x,y,k,a,color){
   c.save();c.translate(x,y);c.rotate(a);c.scale(k,k)
   c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(-.67,-.74,.34,-.37,1,0)
   c.bezierCurveTo(.38,.43,-.59,.61,-1,0);path(color);c.restore()
  }
  function swell(x,y,k,color,w){
   c.save();c.translate(x,y);c.scale(k,k)
   c.beginPath();c.moveTo(-47,3);c.bezierCurveTo(-20,19,-18,-18,5,-5)
   c.bezierCurveTo(24,6,33,9,47,-2);path(color,w);c.restore()
  }
  function stoneRing(r,width,parts,shades,mortar,offset){
   c.save();c.rotate(offset)
   rep(parts,()=>{
    const a=tau/parts*.5-.0034
    c.beginPath()
    c.arc(0,0,r,-a,a);c.arc(0,0,r-width,a,-a,true);c.closePath()
    path(choice(shades));path(mortar,1.6)
    c.beginPath();c.arc(0,0,r-width+2,-a,a);path('#fff5c447',2.1)
   })
   c.restore()
  }
  function fountain(){
   // Worn sandstone, olive-leaf inlays and traces of an old waterline.
   const olive='#808559',cream='#ffe5a5',dark='#99704a',rust='#b87447'
   box(-500,-500,1000,1000,'#a88d66')
   const shades=['#c99e74','#dfb48b','#d2a87f','#dbb387','#c8996c','#e1ba93','#d8a982']
   for(let j=8;j>0;j--){
    const r=47+j*55
    stoneRing(r,54.6,Math.round(tau*r/87),shades,'#a68b61',j*.52)
   }
   round(54,'#dcaa73')
   round(402,dark,14);round(402,cream,6)
   round(457,'#977752',8);round(454,cream,4.5)
   rep(24,j=>{
    c.save();c.translate(428,0);c.rotate(-.18)
    if(j%3===0){
     round(21,olive);round(18,'#a37c4b')
     leaf(-4,2,12,-.62,cream);leaf(5,4,9,.17,cream)
    }else{
     line([[-12,-30],[12,-7],[-12,24]],j%2?rust:olive,6)
     line([[-5,-30],[17,-8],[-7,27]],cream,2.5)
    }
    c.restore()
   })
   round(145,'#bc85411a');round(124,'#ad703e66',7);round(115,'#ffe1a047',4)
   c.save();c.rotate(.31*i)
   rep(3,()=>{
    ripple(0,0,230,.12,1.59,'#91613c2f',5)
    leaf(172,166,45,.28,'#8e773833')
    leaf(136,201,36,1.08,'#8066332c')
   })
   c.restore()
   ripple(-6,3,68,.27,4.94,'#ad693e56',9)
   ripple(-6,3,72,.27,4.94,'#fff4bc66',4)
   round(24,'#9a724936',0,18,-8)
  }
  function tide(){
   const trim='#f9cc7f',dark='#7e4936',gold='#de9139'
   const blues=['#257c8d','#2a8493','#277381','#39949a']
   box(-500,-500,1000,1000,'#7d4936')
   c.save();c.rotate([.21,-.33,.08,.474][i])
   for(let j=-16;j<=16;j++){
    const y=47*j,x=(j%2?89:0)+rand()*51
    for(let k=-5;k<=5;k++){
     const start=x+218*k
     const color=choice(['#c78754','#e1a768','#d7955c','#dea26d','#cc8d62','#d79a65'])
     box(start,y+1,215,44.3,color)
     box(start,y+1,215,2.7,'#ffdfa794')
     for(let a=0;a<6;a++){
      const u=start+10+rand()*114,z=y+rand()*34+5
      c.beginPath();c.moveTo(u,z);c.bezierCurveTo(u+17,z+4,u+51,z-6,u+83,z)
      path(a%2?'#a0522f33':'#ffe5be46',2+rand()*2.1)
     }
     for(let n of [10,205]){
      round(3.7,'#684b35a3',0,start+n,y+19)
      round(2.3,'#d7aa7d',0,start+n,y+18)
     }
    }
   }
   c.restore()
   round(424,dark,80);round(424,gold,74);round(424,trim,64)
   round(424,'#347788',50)
   stoneRing(449,50,28,blues,'#19575f',0)
   rep(28,j=>{
    c.beginPath();c.moveTo(413,-41);c.bezierCurveTo(381,-3,464,-14,434,27)
    c.bezierCurveTo(435,1,402,4,418,23);c.quadraticCurveTo(435,44,414,47)
    path('#ffedb5b8',4.3)
   })
   rep(i===1?6:8,()=>{
    round(26,dark,0,423,0);round(22,trim,0,423,0)
    round(16,'#347788',0,423,0);round(7,'#8bc8bc',0,423,0)
    round(3,'#fff5db',0,418,-4)
   })
   // Timber planks remain visible across the centre of the deck.
   for(const j of [-1,1]){
    swell(0,j*194,3.49,'#6f403027',2.9)
    swell(3,j*194-5,3.49,'#ffe6ad44',1.95)
   }
   round(84,dark+'55',7.2);round(91,trim+'76',4)
   round(342,'#fff4be71',4);round(332,'#844c3767',3)
   if(i===1){
    round(257,dark,7);round(248,trim,10);round(237,blues[0],9)
    rep(50,()=>round(4.2,'#93664b',0,248,0))
   }
   swell(0,-9,1.2,dark+'77',9);swell(0,-12,1.2,trim+'b5',7)
   swell(0,15,.88,trim+'96',6)
  }
  function night(){
   // An enormous bioluminescent cap, scalloped at the gills.
   const shades=[['#774579','#412c65','#d790de','#efa7d0'],['#38457d','#2c2a69','#87e1e1','#3ac6df'],['#633979','#30275f','#ce8bfa','#6ae8ff'],['#405384','#304067','#78d8e5','#85f3e9']][i]
   const outer=shades[1],glow=shades[3],inner=shades[0]
   const g=c.createRadialGradient(21,-43,28,0,0,492)
   g.addColorStop(0,inner);g.addColorStop(.74,outer);g.addColorStop(.94,inner);g.addColorStop(1,outer)
   box(-500,-500,1000,1000,g)
   const lobes=[9,12,8,9][i]
   rep(lobes*4,j=>{
    const t=j%4===0?1:.42
    const start=338-225*t,end=463+rand()*24
    c.beginPath();c.moveTo(start,0)
    c.bezierCurveTo(322,5,388,-31,end,-14);c.quadraticCurveTo(end+11,0,end,22)
    c.bezierCurveTo(358,38,327,6,start,0)
    path(shades[2]+(j%4?'23':'42'))
    c.beginPath();c.moveTo(start,0);c.quadraticCurveTo(335,28,end-18,1);path(shades[2]+'36',2.7)
   })
   rep(lobes,()=>{
    c.beginPath();c.moveTo(25,0);c.bezierCurveTo(139,-30,229,-88,337,0)
    c.bezierCurveTo(237,97,136,42,25,0);path(glow+'34',4);path(shades[2]+'16')
    gem(337,0,24,9,glow+'80');gem(339,0,12,4,'#e1f3ffbf')
    round(11,glow+'96',0,418,0);round(6,'#dff9ffcc',0,418,0)
    for(let k=0;k<7;k++){
     const a=(rand()-.5)*tau/lobes,d=365+rand()*92,r=2+rand()**2*15
     const x=d*Math.cos(a),y=d*Math.sin(a)
     round(r*1.2,glow+'28',0,x,y);round(r*.7,glow+'91',0,x,y)
    }
   })
   for(let t of [108,377,389,459])round(t,glow+(t===389?'a3':'48'),t===389?6.5:3)
   round(54,glow+'23',0,-14,3);round(22,glow+'54',0,44,-31)
   ripple(-14,3,48,3.6,4.85,glow+'44',4)
  }
  function polar(){
   // A frozen pool with frost glints and separate subsurface fracture planes.
   const snow='#efffff',glacier='#3183af'
   const grad=c.createLinearGradient(-342,344,462,-362)
   grad.addColorStop(0,'#deefff');grad.addColorStop(.19,'#89c3e5')
   grad.addColorStop(.57,'#73b0d6');grad.addColorStop(.78,'#80d2ed');grad.addColorStop(1,'#ebffff')
   box(-500,-500,1000,1000,grad)
   for(let j=0;j<101;j++){
    const x=rand()*1300-650,y=rand()*1300-650,w=rand()*250,h=71*rand()
    line([[x,y],[x-w,y+w*.6],[x-w+40,y+w*.6+h],[x+20,y+31]],choice(['#328ac61c','#c1e5ff1c','#abdfea34','#fffaff17']),0)
   }
   rep(11,j=>{
    const v=205+rand()*154
    const chain=[[v,-41],[v+63,-4],[v+39,14],[v+114,6],[491,rand()*149-81]]
    line(chain,glacier+'44',7);line(chain,snow+'a5',3.1)
    if(j%2)line([[v+49,15],[v+70,58],[v+93,65]],snow+'80',2)
   })
   round(399,glacier+'86',15);round(396,snow+'a0',9)
   stoneRing(466,45,20,['#b2dbeb','#cbf0ff','#accce3','#c5e9f2'],'#74afda',.31)
   // Irregular planes radiate from different edges of the pool. The
   // thinner hairline faults leave the centre clear for charge lanes.
   for(const side of [-1,1]){
    const chain=[[-361,side*128],[-241,side*169],[-114,side*151],[-68,side*211],[57,side*228],[128,side*197],[234,side*239]]
    line(chain,glacier+'28',8);line(chain,snow+'78',3.4)
    line([chain[2],[-97,side*104],[-54,side*68]],snow+'6b',2.6)
    line([chain[5],[152,side*247],[133,side*288]],glacier+'36',5)
   }
   rep(6,()=>{gem(392,0,27,14,glacier);gem(392,0,19,8,snow)})
   rep(36,j=>gem(436,0,15,j%3===0?10:6,'#68a3c0b3'))
  }
  function solar(){
   // Blue ceramic and brass with a recessed wind pattern in the marble.
   const gold='#ce9244',edge='#f9d583',deep='#456589',bright='#ffe8a8'
   box(-500,-500,1000,1000,'#a78c6d')
   round(323,'#bdb0a4')
   const shades=['#e9dfc7','#f3e7d4','#d9d6cf','#d7d7d4','#fbf2dc']
   for(let j=0;j<5;j++)stoneRing(338-j*56,54,16,shades,'#baa97b',j%2*.196)
   round(388,deep,103)
   stoneRing(497,54,18,shades,'#a87729',.38)
   round(441,gold,15);round(436,bright,6)
   round(341,gold,13);round(345,edge,5)
   round(326,gold,4)
   rep(64,j=>line([[un(j),0],[427,0]],j%4===0?edge:'#bcb9a4',3.4))
   function un(j){return j%4===0?401:414}
   rep(16,j=>{
    if(j%2===0){
     round(27,gold,0,386,0);round(23,'#738da7',0,386,0)
     ripple(386,0,15,.72,5.86,bright,4.3);round(6,edge,0,386,0)
    }else{
     line([[385,-44],[401,0],[385,44],[369,0]],edge,3.3,true)
     gem(385,0,10,19,bright)
    }
   })
   c.save();c.rotate(i*.41)
   for(const s of [-1,1]){
    const wind=(y,color,w)=>{
     c.beginPath();c.moveTo(-217,s*(148+y))
     c.bezierCurveTo(-84,s*(219+y),103,s*(68+y),178,s*(126+y))
     c.bezierCurveTo(229,s*(166+y),166,s*(223+y),131,s*(184+y))
     c.bezierCurveTo(117,s*(164+y),143,s*(142+y),157,s*(163+y));path(color,w)
    }
    wind(0,'#ad712432',14);wind(-3,'#f9ca7659',6)
   }
   c.restore()
   round(84,gold+'60');round(77,edge+'86');round(64,'#e0d5bd')
   ripple(0,0,43,1.22,5.91,gold+'87',6);round(14,bright,0,29,19)
   c.rotate(i*.41)
   c.save();c.scale(1,.78);round(271,gold+'7a',5.1);c.restore()
  }
  c.lineJoin='round';c.lineCap='round'
  ;[fountain,tide,night,polar,solar][ch]()
  if(!boss)round(487,['#ba916c32','#c0895e46','#3d326e44','#97d9f177','#b7a58f25'][ch])
 }
 return {create,placement}
})()
