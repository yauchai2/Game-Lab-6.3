'use strict'
// Extract exactly the keys the game displays, without a GPU, npm or a network.
// node atelier/poses.cjs [destination] [--all]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const text=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const root={}
new Function('window',text('vendor/three.js'))(root)
function decode(s,Type){
 const bytes=Buffer.from(s,'base64')
 return new Type(bytes.buffer,bytes.byteOffset,bytes.length/Type.BYTES_PER_ELEMENT)
}
const {model,Wardrobe,Gallery,Tailor,PoseBlend}=Function('THREE','Knight',[
 '../scene/knight.js','wardrobe.js','tailor.js','motion.js'].map(text).join('\n;\n')+
 ';return {model,Wardrobe,Gallery,Tailor,PoseBlend}')(root.THREE,{decode})
const loadouts={
 knight:['sword','lance','buckler'],warrior:['axe','maul','fist'],
 mage:['wand','orb','codex'],ranger:['longbow','shortbow','crossbow'],
 assassin:['daggers','stars','crescent']
}
const source=decode(model.poses,Float32Array)
const frames=source.length/model.stride
const clips=[]
let total=0
for(const code of Object.keys(model.moves).sort()){
 const m=model.moves[code]
 for(const d of ['S','SE','E','NE','N','NW','W','SW']){
  if(!(d in m.dirs))continue
  clips.push({code,d,name:m.name,n:m.n,first:total,loop:m.loop,events:m.events,labels:m.labels})
  total+=m.n
 }
}
assert.equal(total,frames)
const sample=(role,kit,id,d,j)=>{
 const offset=model.moves[id].dirs[d]+model.stride*j
 return Tailor.fit(source.subarray(offset,offset+model.stride),id,d,j,role,kit)
}
function check(a){
 assert.equal(a.length,196)
 for(const v of a)if(!Number.isFinite(v))throw Error('Non-finite pose')
 for(let i=0;i<168;i+=8){
  assert(a[i+3]>0)
  const n=Math.hypot(a[i+4],a[i+5],a[i+6],a[i+7])
  assert(Math.abs(n-1)<.00008,'Bad quaternion')
 }
 assert(a[192]>=0&&a[192]<=1&&a[195]>=0&&a[195]<=1)
}
function run(dest,extra){
 if(dest){
  fs.mkdirSync(dest,{recursive:true})
  fs.writeFileSync(path.join(dest,'catalog.json'),JSON.stringify({roles:loadouts,bones:model.parts,clips,frames,rate:20,stride:196}))
 }
 const data=new Float32Array(frames*196)
 let sampled=0,transitions=0
 for(const [role,styles] of Object.entries(loadouts)){
  assert.equal(Gallery[role].kit,styles[0])
  for(const kit of styles){
   const {i,v,wink}=Tailor.pieces(role,kit)
   const count=v.length/10
   assert.equal(wink.length,count*3)
   assert(v.every(Number.isFinite)&&wink.every(Number.isFinite))
   assert(i.every(x=>x>=0&&x<count))
   for(let j=9;j<v.length;j+=10)assert(v[j]>=0&&v[j]<=40,'Unknown skin channel '+v[j])
   for(let j=0;j<v.length;j+=10)for(let k=0;k<3;k++)assert(Math.abs(v[j+k])<4)
   const pose=PoseBlend.player()
   let pulse=0
   for(const c of clips){
    const {code,d,first,n}=c
    for(let j=0;j<n;j++){
     try{
      const a=sample(role,kit,code,d,j)
      data.set(a,196*(first+j));check(a);sampled++
      if(j===0||j===n-1){
       check(pose(a,role,kit,code,d,pulse+=1/50))
       transitions++
      }
     }catch(error){
      throw Error([role,kit,code,d,j,error.message].join(' '))
     }
    }
   }
   if(dest&&(extra||kit===styles[0])){
    fs.writeFileSync(path.join(dest,kit+'.f32'),Buffer.from(data.buffer))
   }
  }
  console.log(role,styles.join(' / '),'✓')
 }
 console.log('OK',Object.keys(model.moves).length,'actions',clips.length,'directional clips',frames,'keys per kit',sampled,'samples',transitions,'blend inputs')
}
if(require.main===module)run(process.argv.slice(2).find(x=>x!=='--all'),process.argv.includes('--all'))
module.exports={run,sample,Tailor,Gallery,Wardrobe,model,clips,frames,loadouts}
