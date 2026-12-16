'use strict'
// Stream one editable chapter from the same terrain and actual mesh library.
// Blender reads this pipe directly. It needs no network, npm packages or intermediates.
const fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,f+'.js'),'utf8')
const THREE=new Function('window',read('vendor/three')+';return window.THREE;')({})
const kit=['atlas','islands','shapes','gardens','masonry','landmarks','paintbox']
const {Atlas,Islands,Sculpt,Botany,Masonry,Landmarks,Paintbox}=
 new Function('module','THREE',kit.map(read).join('\n')+';return {Atlas,Islands,Sculpt,Botany,Masonry,Landmarks,Paintbox}')(undefined,THREE)
const encode=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
const f32=a=>encode(new Float32Array(a))
const {N,H,Q,W,D,smooth,clamp}=Atlas
function plate(s,d,step){
 const cols=W*Q/step+1,rows=D*Q/step+1
 const {ground,floor,track,land,water,pool,waveY,stone,deck}=s.samples
 const positions=new Float32Array(cols*rows*3),wet=new Float32Array(cols*rows)
 const ink=new Uint8Array(cols*rows*4),waterInk=new Uint8Array(cols*rows*4)
 const covers=new Uint8Array(cols*rows)
 const [green,honey,dark,earth,sand,brick,blue,teal]=Paintbox.tones[s.chapter].map(Sculpt.rgb)
 const {mix,tint}=Sculpt
 function color(dst,i,rgb){
  for(let j=0;j<3;j++)dst[4*i+j]=Math.round(255*clamp(rgb[j]))
  dst[4*i+3]=255
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const n=(i+j*N)*step,k=i+j*cols,x=i*step/Q,z=j*step/Q
  positions[k*3]=x-W/2;positions[k*3+1]=D/2-z;positions[k*3+2]=ground[n]
  const grain=Atlas.noise(x*2.4,z*2.4),pattern=Atlas.noise(x*.58,z*.58)*.65+grain*.35
  let lawn=mix(green,honey,smooth(.39+.78*pattern)*.72)
  lawn=mix(lawn,dark,smooth(land[n]*.158+.39*pattern))
  const soil=mix(earth,sand,clamp(.58+pattern*.39))
  let base=mix(lawn,soil,smooth(.56-.51*track[n]+pattern*.25))
  base=mix(base,brick,smooth(.5-.58*stone[n]))
  base=mix(base,s.chapter===4?brick:dark,smooth((floor[n]-ground[n])*.52))
  if(s.chapter===1)base=mix(base,sand,smooth(.91-water[n]*.19))
  color(ink,k,tint(base,1.018+.09*grain-.23*d.dapple[4*n]/255))
  wet[k]=waveY[n]+.016
  color(waterInk,k,mix(blue,teal,smooth(.16-water[n]*.18+.27*pattern)))
  covers[k]=s.book.abyss?+(pool[n]<.5):+(water[n]<.55||deck[n]>-90)
 }
 return {cols,rows,resolution:step/Q,positions:encode(positions),colors:encode(ink),wave:encode(wet),aqua:encode(waterInk),mask:encode(covers)}
}
function survey(ch,step=2){
 if(!Number.isInteger(ch)||!Atlas.chapters[ch]||![1,2,4].includes(step))throw Error('survey.cjs CHAPTER_0_TO_4 [1|2|4]')
 const s=Atlas.survey(ch),d=Islands.build(s)
 const list={...Botany.grow(ch),...Masonry.library(ch),...Landmarks.install(s,d)}
 const groups=[]
 for(const [key,b] of Object.entries(list)){
  const items=(d.batches[key]||[]).filter(p=>!p.hidden)
  if(key==='sunkey')continue
  const transforms=[]
  for(const p of items){
   // Y up -> Z up, +Z South -> -Y. Preserve handedness and local scale.
   const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(p.tilt,p.a,p.roll,'YXZ'))
   const r=new THREE.Euler().setFromQuaternion(new THREE.Quaternion(q.x,-q.z,q.y,q.w))
   transforms.push(p.x-W/2,D/2-p.z,p.y,r.x,r.y,r.z,p.sx,p.sz,p.sy)
  }
  groups.push({key,instances:f32(transforms),count:items.length,points:f32(b.pos),colors:f32(b.ink),
   triangles:encode(new Int32Array(b.idx)),animation:items.find(p=>p.spin)?.spin||null})
 }
 const routes=s.routes.map(({from,to,side,line})=>({from,to,side,points:line.map(p=>[p.x-W/2,D/2-p.z,p.h+.18])}))
 const markers=[...s.zones,...s.shrines].map(p=>({name:p.name||p.kind,i:p.i,point:[p.x-W/2,D/2-p.z,s.height(p.x,p.z)],boss:!!p.boss,r:p.r,side:!!p.kind}))
 const camp=d.sites.map(p=>[p.x-W/2,D/2-p.z,s.height(p.x,p.z)])
 return {ch,book:s.book.name,camp,west:d.west,field:plate(s,d,step),groups,markers,routes,bridges:s.bridges.length}
}
if(require.main===module)process.stdout.write(JSON.stringify(survey(Number(process.argv[2]),Number(process.argv[3])||2)))
module.exports={survey}
