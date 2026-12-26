'use strict'
// Visual regression rig. Only the test page samples alternate lights. All
// poses use the shipping skin, projection, joint palette and shadow pass.
const pw=require('playwright'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const site=require('./kit-fixture.cjs')(process.argv[2],{rooms:false})
const out=process.env.CAPTURE
async function study(page){
 await page.addInitScript(()=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  let seed=9876
  window.reseed19=n=>{seed=n}
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 })
 const [url]=await site.listen(0)
 await page.goto(url+'?slot=rookie')
 await page.click('#venture')
 await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&hero&&!document.querySelector("#arrival")')
 await page.evaluate(()=>{
  // Match art-profile, including the route seed which otherwise uses
  // the wall clock. Replays must use the same terrain and actor poses.
  Lodge.seed=()=>82971
  prefs.audio=false
  window.gallery19={
   settle(n){
    for(let i=0;i<n;i++){update(1/60);if(i%12===0){frameStep=.04;paintField()}}
    world3D.snap=true;frameStep=.042;paintField()
   },
   setup(c){
    reseed19(18585+32*c)
    pausedJourney=null;profile=blankSky();profile.completed=31;profile.clears=36
    prefs.crowns=31;profile.routes={[c]:Dungeons.restore(c,{mode:0})}
    prefs.selectedChapter=c;job='knight';home=true;modal='';reset(false,0)
    Voyage.set(job,0)
    reseed19(52734+32*c)
    beginChapter(c);hero.inv=500
    Object.assign(hero,toGame(destination()));this.settle(165)
   }
  }
  gallery19.settle(141)
 })
 const write=(name,data)=>{
  if(!out)return
  fs.mkdirSync(out,{recursive:true})
  fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
 }
 let frames=0
 for(let c=-1;c<5;c++){
  const rows=await page.evaluate(({c,capture})=>{
   if(c>=0)gallery19.setup(c)
   const w=world3D,sun=w.uniform.uSun.value,key=sun.clone(),t=w.uniform.uLightHue.value,hue=t.clone()
   if(!w.players.hero.visible)throw Error('Hidden hero in study')
   const tests=[]
   for(const [name,x,y,z,k] of [['day',.57,1,-.53,1],['shade',.45,.68,-.2,.42],['rim',-.41,.48,-.86,1.12]]){
    sun.set(x,y,z).normalize();t.copy(hue).multiplyScalar(k);w.dirty=true
    paintField()
    const pos=w.project(w.state.x,w.state.z),ground=w.unproject(pos.x,pos.y)
    if(Math.hypot(ground.x-w.state.x,ground.z-w.state.z)>.025)throw Error('Foot outside projection')
    if(!Number.isFinite(w.gl.info.render.triangles)||w.gl.info.render.triangles<10000)throw Error('No terrain')
    tests.push({name,shot:capture?w.canvas.toDataURL('image/jpeg',.94):''})
   }
   sun.copy(key);t.copy(hue);w.dirty=true;paintField()
   return tests
  },{c,capture:!!out})
  for(const r of rows)write('light-'+(c+1)+'-'+r.name,r.shot)
  if(c!==0)continue
  for(const role of ['knight','warrior','mage','ranger','assassin']){
   const row=await page.evaluate(({role,capture})=>{
    const w=world3D,a=w.players.hero,{x,z}=w.state,y=w.data.height(x,z)
    const samples=[['A01',0],['C01',3],['A02',2],['C08',4],['C08',8],['A04',6],['B01',3],['A01',2,true]]
    const directions=['E','SE','S','SW','W','NW','N','NE']
    const sheet=document.createElement('canvas'),tile=196
    sheet.width=tile*8;sheet.height=tile*3
    const motion=sheet.cloneNode(),mt=motion.getContext('2d')
    const ctx=sheet.getContext('2d'),center=w.project(x,z,1.28),k=w.canvas.width/1200
    const hands=[]
    let n=0
    for(let hand=0;hand<3;hand++){
     const branch=discipline(role,hand).id
     hands.push(branch)
     for(const [j,dir] of directions.entries())for(const [id,i,flash] of samples){
      const index=Math.min(model.moves[id].n-1,i)
      a.setPose({id,index,dir,t:index/20,role,branch,flash},x,y,z,elapsed,false)
      const u=a.material.uniforms
      if(!u.joint.value.every(Number.isFinite)||!a.position.toArray().every(Number.isFinite)||!a.geometry.getAttribute('position').count)
       throw Error('Invalid '+[role,branch,id,dir].join(' '))
      n++
      const joint=u.joint.value
      for(let k=0;k<20;k++){
       const a=k*8+4,n=Math.hypot(joint[a],joint[a+1],joint[a+2],joint[a+3])
       if(n>.001&&Math.abs(n-1)>.015)throw Error('Invalid joint '+[role,branch,id,dir,k,n])
      }
      if(capture&&j===1){
       w.render()
       const side=k*w.units*4.41
       mt.drawImage(w.canvas,center.x*k-side/2,center.y*k-side/2,side,side,samples.findIndex(s=>s[0]===id&&s[1]===i)*tile,hand*tile,tile,tile)
      }
      if(capture&&id==='A01'&&!flash){
       w.render()
       const size=k*w.units*4.41
       ctx.drawImage(w.canvas,center.x*k-size/2,center.y*k-size/2,size,size,j*tile,hand*tile,tile,tile)
      }
     }
    }
    return {hands,n,shot:capture?sheet.toDataURL('image/jpeg',.94):'',moves:capture?motion.toDataURL('image/jpeg',.94):''}
   },{role,capture:!!out})
   assert.equal(new Set(row.hands).size,3)
   frames+=row.n;write('angles-'+role,row.shot);write('moves-'+role,row.moves)
  }
 }
 assert.equal(frames,960)
 console.log('PASS · 6 lighting environments × 3 keys, 5 roles × 3 stances × 8 directions × 8 poses',frames)
}
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))errors.push(m.text().slice(0,260))})
  await study(p);assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>site.close())
