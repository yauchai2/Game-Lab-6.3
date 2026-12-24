'use strict'
// Render all travel plans, including the less common endgame and short routes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const sharp=require('../citadel/node_modules/sharp')
const {create}=require('./catalogue.cjs'),F=require('./shared.js')

async function verify(){
 const dest=fs.mkdtempSync(path.join(os.tmpdir(),'farbound-cartography-'))
 const {maps,rows,chapters}=await create(dest,'*')
 const assets=new Set()
 let pins=0
 for(const m of maps){
  const file=path.join(dest,m.id+'.webp')
  const a=sharp(file)
  const {width,height,format}=await a.metadata()
  assert.equal(format,'webp')
  assert.ok(width>=1600&&height>=1000,m.id)
  const {channels}=await a.resize(96).stats()
  assert.ok(channels.slice(0,3).every(c=>c.stdev>4),m.id+' empty')
  const [left,top,w,h]=m.bounds
  assert.ok(w>0&&h>0&&Math.abs(width/height-w/h)<.0001,m.id+' distortion')
  for(const spot of m.spots){
   const [x,z]=m.space==='旅圖'?spot.at:[spot.x,spot.z]
   const u=(x-left)/w,v=(z-top)/h
   assert.ok(u>0&&u<1&&v>0&&v<1,m.id+' outside '+spot.name)
   const p=F.pointAt(m,u,v)
   assert.ok(Math.abs(p.x-x)<.00501&&Math.abs(p.z-z)<.00501,m.id+' coordinate')
   assert.ok(p.place,m.id+' unnamed point')
   pins++
  }
  if(m.chapter!=null){
   assert.ok(m.spots.length>=5&&m.spots.at(-1).boss,m.id+' boss')
   if(m.mode===2)assert.equal(m.spots.length,13)
   const {chapterId,mode,variant}=m
   assert.equal(m.id,[chapterId,mode,variant].join('-'))
  }
  assets.add(m.id)
 }
 for(const r of rows)if(r.map)assert.ok(assets.has(r.map),r.map)
 for(const c of chapters)for(let mode=0;mode<3;mode++)for(let v=0;v<3;v++)assert.ok(assets.has([c.id,mode,v].join('-')))
 assert.ok(assets.has('survey')&&assets.has('town'))
 console.log('PASS',maps.length,'maps,',pins,'landmarks and zone coordinates, all routes and links')
}
verify().catch(e=>{console.error(e.stack);process.exitCode=1})
