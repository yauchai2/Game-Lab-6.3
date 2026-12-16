'use strict'
// Four paintings per realm. The first three occupy the party's boss rings.
// The fourth ties the two smaller clearings together. Terrain shading adds
// broad brush variation, weather and the moving shadows of trees and actors.
const Courts=(()=>{
 const pi=Math.PI,tau=2*pi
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
  const rand=Atlas.rng(14890+ch*109+i),ang=t=>[Math.cos(t),Math.sin(t)]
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
  function ray(n,x,y,r,s,color){
   c.beginPath()
   for(let j=0;j<2*n;j++){
    const [u,v]=ang(pi*j/n-pi/2)
    c.lineTo(x+u*(j%2?s:r),y+v*(j%2?s:r))
   }
   c.closePath();path(color)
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
   // Salvaged sandstone laid in courses of increasing width. The broken
   // outer frieze recalls the carved rosette on the knight's wooden shield.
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
     ray(5,0,0,16,8.2,cream)
    }else{
     line([[-12,-30],[12,-7],[-12,24]],j%2?rust:olive,6)
     line([[-5,-30],[17,-8],[-7,27]],cream,2.5)
    }
    c.restore()
   })
   round(145,'#bc85411a');round(124,'#ad703e66',7);round(115,'#ffe1a047',4)
   rep([5,6,8,5][i],()=>{
    c.beginPath();c.moveTo(123,0);c.bezierCurveTo(160,-45,220,-52,283,0)
    c.bezierCurveTo(217,41,169,42,123,0)
    path('#94663c33',6);line([[150,0],[221,0],[269,0]],'#88622d27',4)
    gem(323,0,22,9,'#9e713d35')
   })
   ray(i===1?6:5,0,0,102,47,'#a56c384a')
   ray(i===1?6:5,0,0,89,39,'#ffecb540')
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
   const arms=i===1?6:8
   rep(arms,j=>{
    const r=j%2?196:277
    line([[64,-32],[r,0],[64,33]],'#76402e37',0)
    line([[64,-30],[r,0],[64,1]],'#ffe6ad52',0)
    if(j%2===0){round(26,dark,0,423,0);round(22,trim,0,423,0);ray(4,423,0,19,7,'#388b8a')}
   })
   round(84,dark+'55',7.2);round(91,trim+'76',4)
   round(342,'#fff4be71',4);round(332,'#844c3767',3)
   if(i===1){
    round(257,dark,7);round(248,trim,10);round(237,blues[0],9)
    rep(50,()=>round(4.2,'#93664b',0,248,0))
   }
   ray(5,0,0,64,31,trim+'70')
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
   ray(lobes,0,0,111,57,glow+'2e')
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
   rep(6,j=>{
    const l=[248,303,287,213][i]
    for(let k=0;k<2;k++){
     const shade=k?snow+'68':glacier+'42',w=k?6:13
     line([[46,0],[l,0]],shade,w)
     for(let a of [1,-1])for(let d of [.53,.766]){
      line([[l*d,0],[l*d+48,54*a]],shade,w)
     }
    }
    gem(l+3,0,25,17,snow+'77');gem(392,0,27,14,glacier);gem(392,0,19,8,snow)
    line([[59,0],[52,30],[30,50]],snow+'8a',6)
   })
   rep(36,j=>gem(436,0,15,j%3===0?10:6,'#68a3c0b3'))
  }
  function solar(){
   // Rings of an astrolabe. Each sanctuary has a different constellation.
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
     ray(4,386,0,24,8,bright)
    }else{
     line([[385,-44],[401,0],[385,44],[369,0]],edge,3.3,true)
     gem(385,0,10,19,bright)
    }
   })
   const length=[218,251,291,214][i]
   rep(12,j=>{
    const r=j%2?length*.68:length
    line([[44,-34],[r,0],[44,34]],'#c990494d',0)
    line([[44,-33],[r,0],[44,0]],'#e8a54b66',0)
    gem(325,0,15,9,'#9c772682')
   })
   round(92,gold+'a5');round(82,edge+'ce');round(66,'#b48957ba');ray(6,0,0,52,23,bright)
   c.rotate(i*.41)
   c.save();c.scale(1,.78);round(271,gold+'7a',5.1);c.restore()
  }
  c.lineJoin='round';c.lineCap='round'
  ;[fountain,tide,night,polar,solar][ch]()
  if(!boss)round(487,['#ba916c32','#c0895e46','#3d326e44','#97d9f177','#b7a58f25'][ch])
 }
 return {create}
})()
