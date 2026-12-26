'use strict'
// Paired laboratory view, useful for detecting colour-only warning boundaries.
// Read the same 3D backbuffer twice with the danger decal on and off, then
// measure the change in luma near the real attack perimeter. Includes areas
// obscured by actors. This is NOT a substitute for human recognition tests.
// node art-contrast.cjs ../dist/prefinal/beta > contrast.jsonl
// Each row is one scene, with median local Y' variation of the projected
// attack outline and of points midway inside it, using 8-bit RGB. Interior
// probes can hit another outline. The difference describes the frame only,
// not how accurately a person can identify danger.
const base=__dirname+'/'
const site=require(base+'kit-fixture.cjs')(process.argv[2],{rooms:false})
const check=require('node:assert/strict')
;(async()=>{
 const [url]=await site.listen(0);process.env.URL=url
 await require(base+'scene-fixture.cjs')(async p=>{
  await require(base+'seal-fixture.cjs')(p)
  await p.evaluate(()=>{
   let n=777
   Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
   window.inkShot=(chapter,lens,pair)=>{
    onresize()
    set18(chapter,0,pair);cast18()
    if(pair)Object.assign(Duet.actor(),{x:hero.x+79,y:hero.y-74})
    prefs.motion=false;prefs.tips=false;prefs.minimal=true
    show18()
    const w=world3D,m=w.uniform.uInlay.value
    const r=w.canvas.getBoundingClientRect(),size=m.z
    const W=innerWidth,H=innerHeight
    const c=document.createElement('canvas');c.width=W;c.height=H
    const g=c.getContext('2d',{willReadFrequently:true})
    const read=()=>{
     w.render()
     g.clearRect(0,0,W,H)
     g.drawImage(w.canvas,r.left,r.top,r.width,r.height)
     return g.getImageData(0,0,W,H).data
    }
    const first=read()
    m.z=0
    const clean=read()
    m.z=size
    const y=(data,j)=>.2126*data[j]+.7152*data[j+1]+.0722*data[j+2]
    const box=Math.max(2,Math.round(9/METRE*w.units*r.width/1200))
    const values=[],inside=[]
    function at(x,y0,results){
     const a=w.project(x/METRE,y0/METRE)
     const X=Math.round(r.left+r.width*(a.x/1200)),Y=Math.round(r.top+r.height*(a.y/676))
     if(X<box||X>=W-box||Y<box||Y>=H-box)return
     let hi=0,lo=0
     for(let v=Y-box;v<=Y+box;v++)for(let u=X-box;u<=X+box;u++){
      const i=4*(v*W+u),diff=y(first,i)-y(clean,i)
      hi=Math.max(diff,hi);lo=Math.min(diff,lo)
     }
     results.push(Math.round(hi-lo))
    }
    for(const h of hazards){
     if(h.start){
      const {start:p,end:q,r:d}=h,t=Math.atan2(q.y-p.y,q.x-p.x)
      for(let i=0;i<24;i++)for(const j of [-1,1]){
       const f=(i+.5)/24,x=p.x+(q.x-p.x)*f,y=p.y+(q.y-p.y)*f
       at(x+j*Math.sin(t)*d,y-j*Math.cos(t)*d,values)
       at(x+j*Math.sin(t)*d*.5,y-j*Math.cos(t)*d*.5,inside)
      }
     }else for(let i=0;i<48;i++){
      const a=TAU*(i+.5)/48,dx=Math.cos(a),dy=Math.sin(a)
      const mid=(h.r+(h.inner||0))*.5
      at(h.x+dx*h.r,h.y+dy*h.r,values)
      at(h.x+dx*mid,h.y+dy*mid,inside)
     }
    }
    const mid=a=>{a.sort((x,y)=>x-y);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2}
    const geometry=hazards.map(q=>[q.x,q.y,q.start?.x,q.start?.y,q.end?.x,q.end?.y,q.r,q.inner,q.t,q.life])
    return {chapter:chapter+1,lens,pair,number:hazards.length,box,samples:values.length,innerSamples:inside.length,edge:mid(values),fill:mid(inside),geometry}
   }
  })
  for(const [width,height] of [[1440,810],[390,844]]){
   await p.setViewportSize({width,height})
   for(let c=1;c<=4;c++)for(const pair of [false,true]){
    const res=await p.evaluate(([c,pair])=>inkShot(c,innerWidth,pair),[c,pair])
    res.geometry=require('node:crypto').createHash('sha256').update(JSON.stringify(res.geometry)).digest('hex')
    console.log(JSON.stringify(res))
    check.ok(res.samples>=24&&res.innerSamples>=24&&Number.isFinite(res.edge)&&res.edge>0)
   }
  }
 })
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>site.close())
