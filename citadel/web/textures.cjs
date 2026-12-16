'use strict'
// Preserve source dimensions and alpha. Only the delivery format changes.
const sharp=require('sharp')
const fs=require('node:fs')
const files=JSON.parse(fs.readFileSync(0,'utf8'))
;(async()=>{
 const group={}
 const blocks=[]
 let offset=0
 for(const [key,file] of Object.entries(files)){
  const bytes=await sharp(file).webp({quality:94,alphaQuality:100,effort:5,smartSubsample:true}).toBuffer()
  group[key]=[offset,offset+bytes.length]
  blocks.push(bytes)
  offset+=bytes.length
 }
 process.stdout.write(Buffer.concat([Buffer.from(JSON.stringify(group)+'\n'),...blocks]))
})().catch(e=>{console.error(e.message);process.exitCode=1})
