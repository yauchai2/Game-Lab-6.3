'use strict'
// Register after vocations and cuts, before the existing decode barrier in controls.
preloadItems(load)
function metal(c,x,y,X,Y,...stops){
 const f=c.createLinearGradient(x,y,X,Y)
 stops.forEach((v,j)=>f.addColorStop(j/(stops.length-1),v))
 return f
}

// Snap a reserve grab to the nearest visible point, including rotations and
// hollow pieces. Keep the whole control accessible and use mask cells for drops.
function reserveAnchor(e,i){
 const im=e.currentTarget.querySelector('img'),rows=itemAlpha[i.id]
 if(!im||!rows||!im.naturalWidth)return offsets(i)[0]
 const r=im.getBoundingClientRect(),turn=i.r%2
 const s=Math.min((turn?r.height:r.width)/im.naturalWidth,(turn?r.width:r.height)/im.naturalHeight)
 if(!s)return offsets(i)[0]
 let x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
 for(let n=0;n<i.r;n++)[x,y]=[y,-x]
 const w=im.naturalWidth*s,h=im.naturalHeight*s
 let best=Infinity,u=0,v=0
 for(let j=0;j<24;j++)for(let k=0;k<24;k++){
  if(!(rows[j]&(1<<k)))continue
  const a=(k+.5)/24-.5,b=(j+.5)/24-.5
  const d=(a*w-x)**2+(b*h-y)**2
  if(d<best){best=d;u=a;v=b}
 }
 for(let n=0;n<i.r;n++)[u,v]=[-v,u]
 const m=mask(i),cx=(u+.5)*m[0].length-.5,cy=(v+.5)*m.length-.5
 const distance=([a,b])=>(a-cx)**2+(b-cy)**2
 return offsets(i).reduce((a,b)=>distance(b)<distance(a)?b:a)
}
