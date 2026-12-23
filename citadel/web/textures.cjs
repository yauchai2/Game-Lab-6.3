'use strict'
// Preserve source dimensions and alpha. Only the delivery format changes.
const sharp=require('sharp')
const fs=require('node:fs')
const files=JSON.parse(fs.readFileSync(0,'utf8'))
const exact=process.argv.includes('--lossless')
// Discard RGB only under *fully* transparent texels. Even a single step
// of alpha or colour difference on a feathered edge fails the build.
async function lossless(file){
 const encoded=await sharp(file).webp({lossless:true,effort:4}).toBuffer()
 const rgba=f=>sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const [a,b]=await Promise.all([rgba(file),rgba(encoded)])
 const check=m=>{throw Error(file.split('/').at(-1)+' '+m)}
 if(a.info.width!==b.info.width||a.info.height!==b.info.height||a.info.channels!==4||b.info.channels!==4)check('image dimensions changed')
 const x=a.data,y=b.data
 for(let i=0;i<x.length;i+=4){
  if(x[i+3]!==y[i+3]||x[i+3]&&(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2]))check('pixel mismatch '+i/4)
 }
 return encoded
}
;(async()=>{
 const group={}
 const blocks=[]
 let offset=0
 for(const [key,file] of Object.entries(files)){
  const bytes=exact?await lossless(file):await sharp(file).webp({quality:94,alphaQuality:100,effort:5,smartSubsample:true}).toBuffer()
  group[key]=[offset,offset+bytes.length]
  blocks.push(bytes)
  offset+=bytes.length
 }
 process.stdout.write(Buffer.concat([Buffer.from(JSON.stringify(group)+'\n'),...blocks]))
})().catch(e=>{console.error(e.message);process.exitCode=1})
