'use strict'
// The cartographer reads exactly the same heightfield as the physics and scenery.
// All paths and icons use metre coordinates, including high-resolution exports.
function mapPainter(Atlas,surface){
 const tones=[
  ['527d51','8fb954','d5dc7a','f0bc67','f8dba4','299a9d','53c4bd','347547','81a948','1c5548'],
  ['529f87','c5d870','ffe29a','edb26d','fff1b1','227ca2','66e0ce','207f61','74b546','1d5873'],
  ['253650','4e546d','8aa4a1','d795a2','fed6a3','414384','70b7bf','584788','b180b5','2b285c'],
  ['7388ae','a0c6da','fafae0','b8acaa','ede5cf','377fb3','79bde4','47768e','dbeffb','2f5480'],
  ['7c92b5','77bb98','e7e59e','eeaf57','ffedb6','9281b8','c1cfed','ae6e72','ffbe61','67487e']
 ].map(a=>a.map(s=>'#'+s))
 const TAU=Math.PI*2,{N,H,W,D,Q,clamp,lerp,smooth}=Atlas
 function circle(c,x,y,r,ink,edge=null,w=.28){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=ink;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function brush(c,pts,color,w,dash=[]){
  if(!pts.length)return
  c.lineWidth=w;c.strokeStyle=color;c.lineCap=c.lineJoin='round';c.beginPath()
  c.setLineDash(dash)
  c.moveTo(pts[0].x,pts[0].z)
  for(let j=1;j<pts.length;j++)c.lineTo(pts[j].x,pts[j].z)
  c.stroke();c.setLineDash([])
 }
 function lozenge(c,x,y,w,h,r,ink){
  c.beginPath();c.roundRect(x-w*.5,y-h*.5,w,h,r);c.fillStyle=ink;c.fill()
 }
 function polygon(c,pts,ink,edge=null,w=.23){
  c.fillStyle=ink;c.beginPath()
  for(const [x,y] of pts)c.lineTo(x,y)
  c.closePath();c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function trialBlade(c,x,y,r,ink){
  c.save();c.translate(x,y);c.rotate(.62);c.scale(r,r)
  polygon(c,[[0,-1.07],[.255,-.68],[.213,.43],[-.213,.43],[-.255,-.68]],ink)
  lozenge(c,0,.39,1.19,.29,.13,'#fff9d9')
  lozenge(c,0,.7,.27,.71,.12,ink)
  c.restore()
 }
 function word(c,text,x,y,k,color){
  c.font='850 '+k+'px Travel,sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x,y)
 }
 function north(c,pal){
  c.save();c.translate(11,12)
  circle(c,0,0,5,'#fffcdbaf',pal[9],.29)
  circle(c,0,0,3.9,'#fff8d2',pal[9],.15)
  const p=pal[9]
  polygon(c,[[0,-6.6],[1.14,-1],[6.1,0],[1,1],[0,6.5],[-1,1],[-6.1,0],[-1,-1]],p)
  polygon(c,[[0,-6.6],[1.25,-1],[0,0]],'#fda842')
  circle(c,0,0,.57,'#fffbe3')
  word(c,'N',0,-8,2.73,'#fffee9')
  c.restore()
 }
 function color(k){return [1,3,5].map(i=>parseInt(k.slice(i,i+2),16))}
 function relief(s,style='travel'){
  const canvas=surface(N,H)
  const c=canvas.getContext('2d'),frame=c.createImageData(N,H),src=frame.data
  const {land:l,stone,water,floor,ground,track,deck,pool}=s.samples
  const pal=tones[s.chapter].map(color),rng=Atlas.rng(1053+s.chapter),sky=s.chapter===4
  const rock=color(['#c9b58a','#c99665','#928395','#98a4ba','#d9b9b5'][s.chapter])
  const sepia=color('#fff0cf')
  const high=color('#ffe7ad'),low=color('#236779'),blue=color('#77cdca')
  const height=style==='relief',walk=style==='walk',top=Math.max(...s.zones.map(p=>p.h))
  for(let y=0,i=0;y<H;y++)for(let x=0;x<N;x++,i++){
   const u=x/Q,v=y/Q,k=i*4,gap=l[i],n=Atlas.noise(.35*u,.35*v),k2=Atlas.noise(u*1.61,v*1.61)
   const f=floor[i],wave=water[i],path=track[i],stonework=stone[i]
   const remote=style==='travel'&&outsideRoute(s,i)
   const beyond=remote&&(sky||s.book.sea)
   const sea=wave<0&&deck[i]<-80
   const shade=l[i]>0?ground:floor
   const dx=shade[i+(x>.1?-1:0)]-shade[i+(x<N-1?1:0)],dy=shade[i+(y>.1?-N:0)]-shade[i+(y<H-1?N:0)]
   const depth=clamp(.15*(dx+dy),-.17,.32),sun=clamp(.72+.11*n+.026*k2+.29*f/(top+2),.06,1)
   const grass=1-smooth((gap+.55)*.58)
   const detail=.039*(rng()-.5)+n*.041+k2*.024
   const surf=-wave+.2*k2
   const shore=surf<.71?.47:surf<.87?.24:surf<1.02?.48:surf>1.48&&surf<1.64?.28:surf>3.95&&surf<4.17?.17:0
   const cloud=sky?smooth(.11*gap+.48*n+.19*k2):0
   const contour=clamp((.04-Math.abs((f+50)%1.25-.625))*22)
   const line=.12*(x%40===0||y%40===0)
   for(let j=0;j<3;j++){
    let value
    if(beyond){
     // Quiet reefs or distant clouds, with no shore a player could mistake
     // for a landing. Fade to the same deep water at the map boundary.
     const t=smooth(.48-.044*gap+.48*n+.12*k2)
     value=sky?lerp(pal[5][j],246,.71-.49*t):lerp(pal[5][j],pal[6][j],.53*t)
    }else if(sea){
     const waterTone=lerp(pal[6][j],pal[5][j],smooth((surf-.5)/6))
     value=lerp(waterTone,247,(sky?cloud*.69:shore)+.055*Math.sin(.67*x+2*y+4*n))
    }else if(remote){
     value=lerp(pal[0][j],pal[7][j],.23+.17*n)
     value*=1-.42*depth
    }else{
     const back=lerp(pal[0][j],pal[7][j],.23+.17*n)
     const t=lerp(pal[1][j],pal[2][j],sun-.43*smooth((gap+4)*.19))
     value=lerp(back,t,grass)
     if(stonework<0)value=lerp(value,rock[j],.57)
     if(path<.75)value=lerp(value,pal[3][j],smooth((.75-path)*.71)*.62)
     if(gap>-.6&&gap<.8)value=lerp(value,pal[9][j],.18)
     if(height&&gap<.8){
      value=lerp(low[j],high[j],clamp(f/top))
      value*=1-.4*contour
     }
     if(walk){
      if(gap<-.42)value=lerp(blue[j],high[j],smooth((2-path)*.28))
      else value=lerp(back,pal[9][j],.68)
     }
     value*=1-depth
    }
    const vignette=smooth((7-Math.min(u,v,W-u,D-v))*.15)
    value=lerp(value*(1+detail-line*(height||walk?1:.19)),sepia[j],.052+.12*vignette)
    src[k+j]=value
   }
   src[k+3]=255
  }
  c.putImageData(frame,0,0);return canvas
 }
 // Surveyed land on a short outing still includes the backdrops of the
 // longer expedition. Don't draw a clearing where there is no path in.
 function outsideRoute(s,i){
  const {claim,field,land}=s.samples
  return claim[i]>s.book.via.length&&land[i]>=field[i]-.98
 }
 function woods(c,s,d){
  const pal=tones[s.chapter],rand=Atlas.rng(s.book.seed)
  function tree(x,y,r){
   const v=rand(),col=v>.35?pal[8]:pal[7],shadow=pal[9]
   c.save();c.translate(x,y);c.scale(r,r)
   c.globalAlpha=.32
   lozenge(c,.45,.55,2.5,1.3,.6,shadow)
   c.globalAlpha=.88
   if(s.chapter===3){
    polygon(c,[[-1.22,.8],[0,-1.83],[1.24,.8]],pal[7])
    polygon(c,[[-1,.16],[0,-2.26],[.99,.07],[.6,-.16],[0,.44],[-.6,.17]],pal[8])
   }else if(s.chapter===1){
    brush(c,[{x:-.12,z:.81},{x:.39,z:-.38}],shadow,.32)
    for(let j=0;j<6;j++){
     c.rotate(TAU/6)
     polygon(c,[[0,0],[.84,-.31],[1.6,.39],[.91,.17],[.42,.5]],j%2?pal[7]:pal[8])
    }
   }else if(s.chapter===2){
    lozenge(c,.06,.24,.56,1.71,.24,pal[4])
    lozenge(c,.03,-.29,2.73,1.62,[1,1,.24,.24],col)
    circle(c,-.52,-.62,.29,'#f2d2ed')
    circle(c,.35,-.39,.25,'#c3acde')
   }else{
    circle(c,0,.11,1.25,pal[7])
    circle(c,-.31,-.38,.94,col)
    circle(c,.31,-.18,.87,col)
    circle(c,-.42,-.62,.46,pal[2]+'80')
   }
   c.restore()
  }
  if(d){
   for(const t of d.dressing)if(t.kind==='tree'&&rand()>.42&&
    (!(s.book.sea||s.book.abyss)||!outsideRoute(s,Atlas.index(t.x,t.z))))tree(t.x,t.z,.59+t.r*.23)
  }else for(let i=0;i<4900;i++){
   const x=rand()*W,z=rand()*D,j=Atlas.index(x,z)
   if(s.samples.land[j]>.59&&s.samples.water[j]>1.14)tree(x,z,rand()*.73+.62)
  }
  if(s.book.via.length<12&&s.book.sea){
   c.save();c.lineWidth=.71;c.lineCap='round';c.strokeStyle='#e9ffef'
   for(const [x,z,m] of [[32,68,.85],[43,65,.61],[113,38,.76],[122,44,.5],[148,53,1],[157,48,.73]]){
    const j=Atlas.index(x,z)
    if(!outsideRoute(s,j))continue
    c.save();c.translate(x,z);c.scale(m,m);c.rotate(-.23)
    c.beginPath();c.moveTo(-2.84,-.9);c.quadraticCurveTo(-1.39,-1.57,0,0);c.quadraticCurveTo(1.37,-1.56,2.97,-1.02);c.stroke()
    c.restore()
   }
   c.restore()
  }else if(s.book.via.length<12&&!s.book.abyss){
   const stamp=Atlas.rng(s.book.seed+451)
   for(let i=0;i<5200;i++){
    const x=stamp()*W,z=stamp()*D,j=Atlas.index(x,z)
    if(outsideRoute(s,j)&&s.samples.field[j]<.7&&s.samples.water[j]>1)tree(x,z,stamp()*.8+.65)
   }
  }
  for(let i=0;i<1100;i++){
   const x=rand()*W,z=rand()*D,j=Atlas.index(x,z)
   if(s.samples.water[j]<-1.42){
    lozenge(c,x,z,rand()*1.57+.51,.19,.09,'#edffff86')
    if(rand()>.6)lozenge(c,x+.33,z-.51,.79,.18,.07,'#edffff56')
   }else if(s.samples.land[j]<-2&&!outsideRoute(s,j)){
    const k=rand()*.24+.09
    circle(c,x,z,k,'#fff6c0b7')
    circle(c,x+k*1.8,z-.29,k*.88,'#fcffd0b8')
   }
  }
 }
 function bridge(c,b){
  c.save();c.translate(b.x,b.z);c.rotate(b.a)
  const tone=b.style==='timber'?['#97562d','#f2b976']:b.style==='sky'?['#cf872d','#fff4cd']:['#837056','#e0d3b3']
  const l=b.length,r=b.w
  lozenge(c,.22,.38,l+.32,r+.37,.54,'#22373273')
  lozenge(c,0,0,l,r,.36,tone[0])
  lozenge(c,0,0,l-.55,r-.89,.23,tone[1])
  for(let x=-l*.5+.9;x<l*.5;x+=1.3)lozenge(c,x,0,.18,r-.7,.03,tone[0]+'a6')
  for(let y of [-1,1])for(let i of [-1,1])circle(c,i*(l*.5-.25),y*r*.45,.49,tone[0],'#ffdf8e',.15)
  c.restore()
 }
 function shrine(c,p,used=false){
  const ink={chest:'#c06919',spring:'#147fa6',ward:'#6051b4',trial:'#b23a7b'}[p.kind]
  const fill=used?'#76664a':ink
  c.save();c.translate(p.x,p.z)
  circle(c,0,.54,3.22,'#182b3070')
  circle(c,0,0,3.14,fill,'#fff1bb',.46)
  if(used){
   brush(c,[{x:-1.4,z:0},{x:-.14,z:1.33},{x:1.53,z:-1.41}],'#fffbdd',.71)
  }else if(p.kind==='spring'){
   polygon(c,[[0,-2],[-1.18,0],[1.18,0]],'#baffff')
   circle(c,0,.41,1.33,'#baffff')
  }else if(p.kind==='ward'){
   polygon(c,[[0,-1.82],[-1.64,-1.22],[-1.32,.75],[0,1.9],[1.32,.75],[1.64,-1.22]],'#f8ebff')
  }else if(p.kind==='chest'){
   lozenge(c,0,0,3.87,2.87,.62,'#ffeb85')
   lozenge(c,0,-.22,4,.39,.13,ink)
   lozenge(c,0,.2,.65,1.02,.12,ink)
  }else trialBlade(c,0,0,2.29,'#ffe791')
  c.restore()
 }

 // Draw an instant first coat directly from the surveyed paths. The same
 // bridge ends and labels stay under the cursor as the relief fills in.
 function wash(c,s){
  const pal=tones[s.chapter],ocean=s.book.sea||s.book.abyss
  const fill=c.createLinearGradient(0,0,W,D)
  fill.addColorStop(0,ocean?pal[5]:pal[0])
  fill.addColorStop(1,ocean?pal[6]:pal[7])
  c.fillStyle=fill;c.fillRect(0,0,W,D)
  const rand=Atlas.rng(s.book.seed)
  for(let i=0;i<220;i++){
   const x=rand()*W,y=rand()*D
   circle(c,x,y,2+rand()*11,i%2?'#ffffeb0a':'#002f6311')
  }
  for(const river of s.streams)brush(c,river.line,pal[5],river.radius*2)
  for(const [x,z,r] of s.book.pools)circle(c,x,z,r,pal[6])
  for(let j=0;j<2;j++){
   const color=j?pal[1]:pal[9],edge=j?0:1.1
   for(const path of s.routes)brush(c,path.line,color,(path.width+edge)*2)
   for(const a of s.zones)circle(c,a.x,a.z,a.r+edge,color)
   for(const a of s.shrines)circle(c,a.x,a.z,a.r+edge,color)
  }
  for(const a of s.zones){
   circle(c,a.x-.7,a.z-.7,a.r*.87,pal[2]+'73')
   if(a.boss)circle(c,a.x,a.z,a.r*.61,pal[3]+'a6')
  }
 }
 function base(s,d,style='travel',res=6){
  const canvas=surface(res*W,res*D)
  const c=canvas.getContext('2d')
  c.scale(res,res)
  if(style==='draft')wash(c,s)
  else{
   c.drawImage(relief(s,style),0,0,W,D)
   if(style==='travel')woods(c,s,d)
  }
  for(const p of s.routes){
   if(style==='travel'||style==='draft'){
    brush(c,p.line,'#77442342',p.side?1.92:3.52)
    brush(c,p.line,p.side?'#f6cd8c':'#ffe7ad',p.side?1.35:2.63)
   }else brush(c,p.line,'#fffcce80',p.side?.42:.74)
  }
  for(const v of s.steps){
   c.save();c.translate(v.x,v.z);c.rotate(v.a)
   lozenge(c,0,0,v.length,v.w*.75,.17,'#735541a5')
   for(let i=.42;i<v.length;i+=1.02)lozenge(c,i-v.length/2,0,.79,v.w*.69,.11,'#fff1d9')
   c.restore()
  }
  for(const b of s.bridges)bridge(c,b)
  if(style==='walk'&&d)for(const o of d.obstacles)if(!o.prop?.broken)circle(c,o.x,o.z,Math.max(.32,o.r),'#804739c5','#ffdda8ae',.15)
  return canvas
 }
 function details(c,s,opts={}){
  const {cleared=0,selected=-1,current=-1,player=null,view=null,used=[],battles=false,dots=true,labels=false,way=null}=opts
  const pal=tones[s.chapter]
  if(battles)for(const v of s.zones){
   const color=v.i===0?'#65d6f1':v.boss?'#ad2227':'#17766e'
   c.setLineDash([.75,.7]);circle(c,v.x,v.z,v.r,color+'21',color+'b0',.36)
   c.setLineDash([]);circle(c,v.x,v.z,v.r*.726,color+'19',color+'a0',.21)
   if(v.i){
    for(let k=0;k<5;k++){
     const a=TAU*k/5
     const x=v.x+Math.cos(a)*v.r*.56,z=v.z+Math.sin(a)*v.r*.56
     circle(c,x,z,.52,color)
    }
   }
  }
  // A commissioned detour is a real traversable loop, displayed as a dotted line.
  if(dots)for(const p of s.routes){
   const active=!p.side&&p.to===current+(opts.reverse?1:0),done=!p.side&&p.to<=cleared
   const color=active?'#e6692a':done?'#168272':p.side?'#924720b3':'#90603cb5'
   if(active||done)brush(c,p.line,active?'#fff9d1':'#fff8e5bd',1.46)
   brush(c,p.line,color,active?1.08:done?.86:p.side?.61:.74,active||done?[]:p.side?[.13,1.88]:[.45,1.56])
   if(battles&&!p.side){
    const v=p.at(.55)
    polygon(c,[[v.x,v.z-1],[v.x-1,v.z+1],[v.x+1,v.z+1]],'#bc4331','#fff4d2')
   }
  }
  if(way?.length){brush(c,way,'#31505a',1.12);brush(c,way,'#ceffcc',.53,[1,1])}
  if(dots)for(const a of s.shrines){
   if(a.i===opts.pin){
    circle(c,a.x,a.z,5.31,'#11eacf4f','#16444f',1.27)
    circle(c,a.x,a.z,5.28,'#11eacf4f','#88ffef',.64)
   }
   shrine(c,a,used.includes(a.i))
  }
  if(view){
   c.save();c.translate(view.x,view.z)
   c.strokeStyle='#243735b9';c.lineWidth=.76;c.strokeRect(-view.w/2,-view.d/2,view.w,view.d)
   c.strokeStyle='#fffdf2';c.lineWidth=.35;c.strokeRect(-view.w/2,-view.d/2,view.w,view.d)
   c.restore()
  }
  for(const v of s.zones){
   const done=v.i<=cleared&&cleared>=0,here=v.i===current,r=here||selected===v.i?4.89:v.boss?4.4:3.72
   const k=done?'#14785f':v.boss?'#a8422b':pal[9],color=here?'#da5925':k
   c.save();c.translate(v.x,v.z)
   if(selected===v.i)circle(c,0,0,r+1.44,'#fff2a53d','#fffbdc',.55)
   circle(c,.06,.65,r+.34,'#35221452')
   circle(c,0,0,r,color,here?'#ffde69':'#fff3d6',.57)
   if(v.i===0){
    c.scale(r/4,r/4)
    polygon(c,[[-1.28,-2.47],[2.4,-1.4],[-1.28,.25]],'#ffdc57')
    lozenge(c,-1.27,-.05,.59,5.32,.23,'#fff9de')
    lozenge(c,0,2.1,4.37,.56,.21,'#fff9de')
   }
   else word(c,v.i,0,.23,v.i<10?4.71:4.23,'#fffbeb')
   if(opts.returning?here&&opts.returnBoss:v.boss){
    polygon(c,[[-2.24,-r+.42],[-2.88,-r-2.33],[-.92,-r-1.4],[0,-r-3.3],[1.12,-r-1.36],[2.93,-r-2.45],[2.22,-r+.4]],'#ffca39','#995025',.26)
   }
   if(done&&v.i>0&&!opts.returning){
    circle(c,3.1,2.6,1.6,'#fffee0')
    brush(c,[{x:2.28,z:2.55},{x:3.03,z:3.19},{x:4.1,z:1.96}],'#248060',.53)
   }
   if(labels||here||selected===v.i){
    const size=labels?3.14:3.67,h=labels?5.02:5.71,y=r+4.05
    lozenge(c,0,y,v.name.length*size+4.93,h,h*.5,here?'#913c1fec':'#203832de')
    word(c,v.name,0,y+.09,size,'#fff7dc')
   }
   c.restore()
  }
  if(player){
   c.save();c.translate(player.x,player.z)
   circle(c,0,.4,2.87,'#61302165')
   circle(c,0,0,2.62,'#2588cf','#fffee1',.57)
   c.rotate(player.a||0)
   polygon(c,[[4,0],[-1.62,1.56],[-.5,0],[-1.62,-1.56]],'#fffdef','#1576bc',.23)
   c.restore()
  }
 }
 function map(target,s,background,opts={}){
  const c=target.getContext('2d')
  c.save();c.clearRect(0,0,target.width,target.height)
  c.scale(target.width/W,target.height/D);c.drawImage(background,0,0,W,D)
  details(c,s,opts)
  if(!opts.cropped)north(c,tones[s.chapter])
  c.restore()
 }
 // Clip the field guide and the in-game map to the same journey. Keep
 // the transform available to mouse, touch and controller selection.
 function focus(target,mini,player){
  const pts=[...mini.zones,...mini.shrines]
  if(player)pts.push(player)
  const xs=pts.map(p=>p.x/Atlas.W),ys=pts.map(p=>p.z/Atlas.D)
  const span=a=>Math.max(...a)-Math.min(...a)
  const scale=Math.min(1,Math.max(.52,span(xs)+.23,span(ys)+.25))
  const start=a=>Math.max(0,Math.min(1-scale,(Math.max(...a)+Math.min(...a)-scale)/2))
  const left=start(xs),top=start(ys)
  target.frame={left,top,scale}
  if(scale<1){
   const w=target.width,h=target.height
   target.getContext('2d').drawImage(target,left*w,top*h,w*scale,h*scale,0,0,w,h)
  }
  const ink=target.getContext('2d')
  ink.save()
  ink.scale(target.width/W,target.height/D)
  north(ink,tones[mini.chapter])
  ink.restore()
  return target.frame
 }
 return {tones,base,details,map,focus,word,brush,star:trialBlade,lozenge,circle,shrine}
}
const Cartographer=mapPainter(Atlas,(w,h)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
})

