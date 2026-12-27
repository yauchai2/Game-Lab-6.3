'use strict'
// Audit the shipped buffers rather than trusting a successful export. This also
// runs in CI without Blender, the Python modelling stack or a GPU.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const context=vm.createContext({console,atob})
context.window=context
function load(file){
 const src=fs.readFileSync(path.join(__dirname,file+'.js'),'utf8')
 vm.runInContext(src,context,{filename:file+'.js',displayErrors:false})
}
for(const f of ['vendor/three','wardrobe','figures','visitors','atlas','shapes','gardens','masonry','landmarks','city-kit'])load(f)
const {Wardrobe,figures3D,realmFigures,Sculpt,Botany,Masonry,Landmarks,CityKit}=
 vm.runInContext('({Wardrobe,figures3D,realmFigures,Sculpt,Botany,Masonry,Landmarks,CityKit})',context)
const actors={...figures3D,...realmFigures}
let vertices=0,triangles=0,scenery=0
function inspect(key,o,hero){
 const stride=hero?13:14,v=Buffer.from(hero?o.v:o.vertices,'base64')
 const count=v.length/stride,width=hero?2:o.indexSize
 const index=Buffer.from(hero?o.i:o.indices,'base64')
 assert(Number.isInteger(count)&&count>0,key)
 assert((width===2||width===4)&&index.length&&index.length%(3*width)===0,key)
 const finish=new Uint8Array(count),joints=new Set()
 if(hero){
  assert.equal(count,o.count,key)
  let from=0
  for(const [end,coat] of o.finish){
   assert(Number.isInteger(end)&&end>from&&end<=count,key+' finish boundary')
   assert(Number.isInteger(coat)&&coat>=0&&coat<=8,key+' finish')
   finish.fill(coat,from,end);from=end
  }
  assert.equal(from,count,key+' incomplete finish range')
 }
 let wink=0
 for(let j=0;j<count;j++){
  const k=j*stride
  const n=Math.hypot(v.readInt8(k+6),v.readInt8(k+7),v.readInt8(k+8))
  assert(Math.abs(n-(hero?126:127))<1,key+' normal '+j)
  const group=hero?v[k+12]:v[k+9]&15
  joints.add(group)
  if(hero){
   assert(group<=40,key+' unknown group')
   if(group===21)wink++
  }else{
   finish[j]=v[k+9]>>>4
   assert(finish[j]<=5,key+' unknown material')
  }
 }
 if(hero)assert.equal(Buffer.from(o.wink||'','base64').length,wink*6,key+' blink deltas')
 else{
  assert(o.poses.length>=(key==='waypost'?1:14),key+' missing poses')
  for(const pose of o.poses){
   assert(pose.length<=12&&pose.length>Math.max(...joints),key+' missing joints')
   for(const matrix of pose)assert(matrix.length===12&&matrix.every(Number.isFinite),key+' bad transform')
  }
 }
 // Flat material IDs (unlike smooth normals) must agree across each face.
 for(let i=0;i<index.length;i+=3*width){
  const a=index.readUIntLE(i,width),b=index.readUIntLE(i+width,width),c=index.readUIntLE(i+2*width,width)
  assert(Math.max(a,b,c)<count,key+' missing vertex')
  assert(finish[a]===finish[b]&&finish[b]===finish[c],key+' mixed material triangle')
 }
 vertices+=count;triangles+=index.length/(width*3)
}
for(const key of 'knight warrior mage ranger assassin sword shield axe wand longbow daggers lance buckler maul fist orb codex shortbow crossbow stars crescent'.split(' '))assert(Wardrobe[key],key)
for(const [key,o] of Object.entries(Wardrobe))inspect(key,o,true)
for(const [key,o] of Object.entries(actors))inspect(key,o,false)
console.log(Object.keys(Wardrobe).length,'kits,',Object.keys(actors).length,'actors,',vertices,'vertices,',triangles,'triangles')

// Also exercise the actual stream splitter. The shader consumes integer
// inputs as floats, with position and colour kept in their original basis.
load('../scene/knight')
load('tailor')
const Tailor=vm.runInContext(`const Knight={decode:(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)};Tailor`,context)
const equipment={
 knight:['sword','lance','buckler'],warrior:['axe','maul','fist'],mage:['wand','orb','codex'],
 ranger:['longbow','shortbow','crossbow'],assassin:['daggers','stars','crescent']
}
let byteLength=0
for(const [role,gifts] of Object.entries(equipment))for(const weapon of [...gifts,null]){
 const g=Tailor.geometry(role,weapon),a=g.attributes
 const packed=new Set([g.index,...Object.values(a)].map(attr=>attr.array))
 for(const array of packed)byteLength+=array.byteLength
 const names=[role]
 if(weapon)names.push(weapon)
 if(weapon&&role==='knight'&&weapon!=='buckler')names.push('shield')
 let vertex=0,index=0
 for(const key of names){
  const piece=Wardrobe[key],v=Buffer.from(piece.v,'base64'),i=Buffer.from(piece.i,'base64')
  const delta=Buffer.from(piece.wink||'','base64')
  let start=0,blink=0
  for(const [end,id] of piece.finish){
   for(let j=start;j<end;j++){
    const group=v[j*13+12],at=vertex+j
    assert.equal(a.bone.getX(at),group)
    assert.equal(a.finish.getX(at),id)
    for(const [k,get] of ['getX','getY','getZ'].entries()){
     assert.equal(a.pos[get](at),v.readInt16LE(j*13+2*k)/8192)
     assert.equal(a.norm[get](at),v.readInt8(j*13+6+k))
     assert.equal(a.albedo[get](at),Math.fround(Math.pow(v[j*13+9+k]/255,2.2)))
     assert.equal(a.wink[get](at),group===21?delta.readInt16LE(2*blink++):0)
    }
   }
   start=end
  }
  for(let j=0;j<i.length;j+=2)assert.equal(g.index.getX(index++),vertex+i.readUInt16LE(j))
  vertex+=piece.count
 }
 assert.equal(g.index.count,index)
 assert.equal(g.index.array.BYTES_PER_ELEMENT,vertex<=65535?2:4)
 assert.equal(a.pos.count,vertex)
}
console.log('All 15 weapons and five neutral rigs round-trip,',byteLength,'bytes')

const codes=new Set(Object.values(Sculpt.finish))
function validate(parts){
 for(const [key,b] of Object.entries(parts)){
  assert(b.size&&b.idx.length%3===0&&b.nor.length===b.pos.length&&b.ink.length===4*b.size,key)
  for(const values of [b.nor,b.pos,b.ink])assert(values.every(Number.isFinite),key+' invalid buffer')
  for(let j=0;j<b.nor.length;j+=3)assert(Math.abs(Math.hypot(b.nor[j],b.nor[j+1],b.nor[j+2])-1)<1e-5,key+' bad normal at '+j/3)
  for(let j=0;j<b.idx.length;j+=3){
   const a=b.idx[j],c=b.idx[j+1],d=b.idx[j+2]
   assert(Math.min(a,c,d)>=0&&Math.max(a,c,d)<b.size,key+' invalid index')
   const u=b.ink[a*4+3],v=b.ink[c*4+3],w=b.ink[d*4+3]
   if(Math.min(u,v,w)<0)assert(u===v&&v===w&&codes.has(u),key+' mixed ink')
  }
  scenery++
 }
}
for(let ch=0;ch<5;ch++){
 validate(Botany.grow(ch));validate(Masonry.library(ch));validate(Landmarks.library(ch))
}
validate(CityKit.library())
assert.equal(CityKit.spring.count,8,'the fountain shader folds eight jets')
assert(Math.abs(CityKit.spring.height(1)-CityKit.spring.level)<1e-6,'the streams must reach the pool')
for(const [radius,n,faces] of [[0,24,12],[.17,56,108]]){
 const b=new Sculpt.Form().box(0,0,0,1,2,3,'dc9b65',radius)
 assert.equal(b.size,n);assert.equal(b.idx.length,3*faces)
 const at=j=>Sculpt.V(...b.pos.slice(j*3,j*3+3))
 for(let i=0;i<b.idx.length;i+=3){
  const a=at(b.idx[i]),x=at(b.idx[i+1]),y=at(b.idx[i+2])
  assert(x.sub(a).cross(y.sub(a)).dot(a)>0,'inverted box face')
 }
}
console.log(scenery,'scenery meshes and hard/rounded box topology passed')
