'use strict'
// Tiny heraldic seals use the same silhouettes on the map and on the clear screen.
const Seals=(()=>{
 const heraldry=[
  ['花溪','#6ce0ab','#057365','#ffe36e','#292f28','#b5fc6f'],
  ['珊瑚','#54e4ef','#126bb8','#effff7','#113356','#9ffaff'],
  ['菌森','#dc84ee','#513598','#ffe3f1','#26194c','#fa92bf'],
  ['雪嶺','#80ccff','#235892','#fbffff','#12304e','#93f6ff'],
  ['雲海','#ffb947','#ce5625','#fff5a4','#583220','#fff8cc']
 ]
 const shapes=new Map()
 function stamp(n,earned=true){
  const key=n+':'+earned
  if(shapes.has(key))return shapes.get(key)
  const tex=document.createElement('canvas')
  tex.width=tex.height=160
  const c=tex.getContext('2d'),[,hi,lo,ink]=heraldry[n]
  c.translate(80,78);c.scale(3,3)
  const grad=(a,b,d)=>{const g=c.createLinearGradient(-7,-20,6,20);g.addColorStop(0,a);g.addColorStop(.54,b);if(d)g.addColorStop(1,d);return g}
  dot(c,0,1.24,24.1,24.2,earned?'#7f4b21':'#12192899')
  dot(c,0,0,24,24,earned?grad('#ffffe9','#ffdc67','#f2991c'):grad('#9aaaab','#6c7070','#473f3d'))
  dot(c,0,0,20.3,20.3,earned?'#ab6319':'#3d3b32')
  dot(c,0,.6,19.35,19.35,earned?grad(hi,lo,lo):grad('#465860','#27363e','#1a2730'))
  c.lineJoin=c.lineCap='round'
  const curve=(data,col,w)=>{const p=new Path2D(data);if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke(p)}else{c.fillStyle=col;c.fill(p)}}
  c.save();c.shadowColor='#24123e55';c.shadowBlur=3;c.shadowOffsetY=3
  const paint=earned?ink:'#9fb5bc'
  if(!earned)c.globalAlpha=.7
  if(n===0){
   for(let i=0;i<5;i++){dot(c,0,-9,5.45,7.1,paint);c.rotate(TAU/5)}
   dot(c,0,0,6.3,6.3,earned?'#ff9742':'#526169')
   dot(c,-1.1,-2,2.1,1.9,'#fff8dd');dot(c,2,1,.85,.85,'#ffe994')
  }else if(n===1){
   curve('M-16 1 Q-10 5 -6 -5 C0 -19 16 -14 14 -1 Q5 -9 3 -1 Q2 5 11 4 C6 13 -9 11 -16 1',paint)
   curve('M-10 11 Q-2 16 10 10',paint,2.2)
   dot(c,-10,-9,2.5,2.5,paint)
  }else if(n===2){
   curve('M-5 -1h10l2 10Q8 14 0 14Q-8 14 -7 9Z',paint)
   curve('M-15 0 Q-13 -15 0 -15 Q13 -15 15 0 Q12 5 -15 1Z',earned?'#ff93c4':paint)
   for(const [x,y,r] of [[-7,-6,2.8],[6,-4,2.7],[1,-10,2]])dot(c,x,y,r,r,earned?'#ffefab':'#27363e')
   for(const x of [-2,2])dot(c,x,8,.76,1.55,'#583068')
  }else if(n===3){
   for(let i=0;i<6;i++){
    curve('M0 0V-15 M-4 -11L0 -7L4 -11',paint,2.5)
    c.rotate(TAU/6)
   }
   dot(c,0,0,3.5,3.5,earned?'#ffdf79':paint)
  }else{
   curve('M-16 -4 Q0 14 16 -4 C14 6 9 11 0 10 Q-12 9 -16 -4',paint)
   dot(c,0,-4,7.3,7.3,paint)
   for(let j=-2;j<=2;j++){
    c.save();c.translate(0,-4);c.rotate(j*.7)
    curve('M0 -10V-13',paint,2);c.restore()
   }
   dot(c,0,-2.4,2.4,2.2,earned?'#fff':'#49647b')
  }
  c.restore()
  if(earned){dot(c,-16,-15,2.9,1.56,'#ffffe7');dot(c,14,17,1.64,1.6,'#fff5ac')}
  shapes.set(key,tex)
  return tex
 }
 function badge(parent,n,earned=false){
  const badge=node('canvas',parent,null,'realmSeal')
  badge.width=badge.height=160
  badge.setAttribute('role','img')
  badge.title=Atlas.chapters[n].name+(earned?'　已通關':'　尚未通關')
  badge.setAttribute('aria-label',badge.title)
  badge.getContext('2d').drawImage(stamp(n,earned),0,0)
  return badge
 }
 function collection(box){
  const pack=node('div',box,null,'sealRow')
  const count=Atlas.chapters.filter((_,i)=>prefs.crowns>>i&1).length
  pack.title='五境徽章　'+count+' / 5'
  for(let i=0;i<5;i++){
   const got=!!(prefs.crowns>>i&1),img=badge(pack,i,got)
   if(i===journey.chapter)img.classList.add('gained')
  }
 }
 return {badge,collection,heraldry}
})()
