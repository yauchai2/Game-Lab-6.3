// node export-items.cjs <output-directory> — GLB 2.0, linear vertex colours.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const root=process.argv[2]
if(!root)throw Error('Choose an output folder')
fs.mkdirSync(root,{recursive:true})
const source=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const context=vm.createContext({window:{},console})
vm.runInContext(source('vendor/three.js'),context)
context.THREE=context.window.THREE
const models=vm.runInContext(source('item-reliefs.js')+'\n'+source('item-models.js')+'\nItemModels',context)
function u32(n){const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
function pack(id,mesh){
 const arrays=[],views=[],accessors=[]
 let size=0
 function add(values,index=false,bounds={}){
  const bytes=Buffer.from(values.buffer,values.byteOffset,values.byteLength)
  const n=views.length
  views.push({buffer:0,byteOffset:size,byteLength:bytes.length,target:index?34963:34962})
  arrays.push(bytes);size+=bytes.length
  accessors.push({bufferView:n,componentType:index?5125:5126,count:index?values.length:values.length/3,type:index?'SCALAR':'VEC3',...bounds})
  return n
 }
 mesh.computeBoundingBox()
 const {min,max}=mesh.boundingBox
 const pos=mesh.attributes.position.array,normal=mesh.attributes.normal.array
 const idx=mesh.index.array,faces=[]
 const {Vector3}=context.THREE,a=new Vector3(),b=new Vector3(),c=new Vector3()
 for(let j=0;j<idx.length;j+=3){
  a.fromArray(pos,idx[j]*3);b.fromArray(pos,idx[j+1]*3);c.fromArray(pos,idx[j+2]*3)
  if(b.sub(a).cross(c.sub(a)).lengthSq()>1e-18)faces.push(idx[j],idx[j+1],idx[j+2])
 }
 for(let j=0;j<normal.length;j+=3){
  a.fromArray(normal,j)
  if(!a.lengthSq())a.set(0,1,0)
  a.normalize().toArray(normal,j)
 }
 const attributes={POSITION:add(pos,false,{min:min.toArray(),max:max.toArray()}),NORMAL:add(normal),COLOR_0:add(mesh.attributes.color.array)}
 const indices=add(Uint32Array.from(faces),true)
 const doc={asset:{version:'2.0',generator:'FARBOUND'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:id,mesh:0}],
  meshes:[{name:id,primitives:[{attributes,indices,material:0}]}],
  materials:[{name:'Matte',pbrMetallicRoughness:{roughnessFactor:.65,metallicFactor:.035}}],
  buffers:[{byteLength:size}],bufferViews:views,accessors}
 let json=JSON.stringify(doc)
 while(json.length%4)json+=' '
 return Buffer.concat([Buffer.from('glTF'),u32(2),u32(28+json.length+size),u32(json.length),Buffer.from('JSON'+json),u32(size),Buffer.from('BIN\0'),...arrays])
}
const ids=fs.readdirSync(path.join(__dirname,'singles')).filter(n=>n.endsWith('.png')).map(n=>n.slice(0,-4))
for(const id of ids)fs.writeFileSync(path.join(root,id+'.glb'),pack(id,models.geometry(id)))
console.log('Exported',ids.length,'GLBs')
