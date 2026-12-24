#!/usr/bin/env node
'use strict'
// Exercise a full update against a temporary copy. Never change the actual
// checkout, configuration, inbox, browser profile, or player saves.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('../citadel/node_modules/playwright')
const root=path.resolve(__dirname,'..')
const F=require('./shared.js')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'farbound-sync-'))
const dst=path.join(dir,'game')
const write=(key,update)=>{
 const file=path.join(dst,key),before=fs.readFileSync(file,'utf8'),after=update(before)
 assert.notEqual(after,before,key)
 fs.writeFileSync(file,after)
 return before
}
async function run(){
 for(const item of ['studio','citadel','scene','grove/score','items.js','VERSION']){
  fs.cpSync(path.join(root,item),path.join(dst,item),{recursive:true,filter:f=>!['node_modules','.git','.env'].includes(path.basename(f))})
 }
 fs.symlinkSync(path.join(root,'citadel/node_modules'),path.join(dst,'citadel/node_modules'),'dir')
 const home=path.join(dir,'inbox')
 const app=require(path.join(dst,'studio/server.cjs')).startServer(home)
 const url=await app.listen(0)
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1380,height:870}})
  p.setDefaultTimeout(45000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url+'/?target=G01')
  await p.waitForSelector('#note-text')
  const original=app.lib.data,fire=original.byId.get('G01'),field=fire.fields[0]
  const chosen=field.value+7,change=field.value+2
  const track=app.lib.recording('music-town',original.stamp)
  const versions=path.join(home,'cache','known.json')
  const before=fs.readFileSync(versions,'utf8')
  fs.renameSync(track,track+'.offline')
  await app.lib.refresh(true)
  assert.equal(app.lib.state.error,'')
  assert.equal(app.lib.data.stamp,original.stamp)
  assert.equal(fs.readFileSync(versions,'utf8'),before)
  assert.ok(fs.readFileSync(track).equals(fs.readFileSync(track+'.offline')))
  console.log('PASS rebuild a missing score recording without changing the game revision')
  const proposal=(r,values=[],point=null)=>app.store.post({action:'new',data:{
   kind:point?'location':values.length?'tune':'comment',priority:'normal',target:F.ref(r,original.version,original.stamp),
   text:'QA · 版本核對',point,values
  }}).notes[0]
  const site=original.byId.get('survey')
  const mapped=proposal(site,[],F.pointAt(site,.5,.5))
  const numeric=proposal(fire,[{...field,before:field.value,after:chosen}])
  const sound=proposal(original.byId.get('fx:cover-audio'))
  await p.waitForFunction(v=>S.db.rev===v,app.store.read().rev)
  await p.fill('#note-text','尚未送出的草稿')
  const old=write('items.js',s=>s.replace(/("id": "G01"[^]+?"stats": \{"v": )\d+/,(_,prefix)=>prefix+change))
  write('citadel/town-survey.js',s=>s+'\n// Simulate a changed town on this private fixture.\n')
  const cue=write('citadel/foley.js',s=>s.replace(" add('cover-audio','tap',.37)"," add('qa-foley','tap',.33)"))
  // The open page must discover a source-only update, without a reload or version bump.
  await p.waitForFunction(previous=>S.cat.stamp!==previous,original.stamp)
  const second=app.lib.data
  const changes=await p.evaluate(([map,num,snd])=>[S.doc.text,S.dirty,S.cat.version,S.cat.delta.map(c=>[c.id,c.type]),
    check(findNote(map)),check(findNote(num)),check(findNote(snd)),current().fields[0].value],
    [mapped.id,numeric.id,sound.id])
  assert.deepEqual(changes.slice(0,3),['尚未送出的草稿',true,original.version])
  for(const [k,v] of [['G01','changed'],['survey','changed'],['fx:cover-audio','retired'],['fx:qa-foley','new']])
   assert.ok(changes[3].some(([a,b])=>a===k&&b===v),k+' delta')
  assert.deepEqual(changes.slice(4),['changed','different','missing',change])
  assert.equal(original.byId.get('G01').fields[0].value,field.value)
  assert.equal(app.store.read().notes.find(q=>q.id===numeric.id).values[0].before,field.value)
  assert.equal(app.store.read().notes.find(q=>q.id===mapped.id).point.x,mapped.point.x)
  assert.ok(fs.existsSync(path.join(app.lib.location(original.stamp),'survey.webp')))
  assert.equal(await p.locator('#note-text').inputValue(),'尚未送出的草稿')
  console.log('PASS automatic same-version refresh, draft, retired/new targets, old map and original values')
  await p.getByText('核對新版',{exact:true}).first().click()
  await p.getByText('確認對照',{exact:true}).click()
  assert.equal(await p.evaluate(()=>S.doc.target.stamp),second.stamp)
  await p.locator('#save-note').click()
  await p.waitForFunction(()=>!!S.note)
  assert.equal(app.store.read().notes[0].target.stamp,second.stamp)
  write('items.js',()=>old.replace(/("id": "G01"[^]+?"stats": \{"v": )\d+/,(_,prefix)=>prefix+chosen))
  write('citadel/foley.js',()=>cue)
  write('citadel/package.json',s=>JSON.stringify({...JSON.parse(s),version:'99.0.0-beta.1'}))
  await p.waitForFunction(()=>S.cat.version==='99.0.0-beta.1')
  assert.equal(await p.evaluate(k=>check(findNote(k)),numeric.id),'matched')
  assert.equal(app.store.read().notes.find(n=>n.id===numeric.id).state,'open')
  assert.equal(await p.evaluate(k=>check(findNote(k)),sound.id),'current')
  assert.equal(app.store.read().notes.length,4)
  await p.goto(url+'/?note='+mapped.id)
  await p.getByText('查看原版地圖',{exact:true}).click()
  await p.waitForFunction(()=>document.querySelector('#sheet .picture-view img')?.naturalWidth>0)
  assert.ok((await p.locator('#sheet .picture-view img').getAttribute('src')).includes(original.stamp))
  assert.equal(await p.locator('#sheet .map-pin').count(),1)
  await p.keyboard.press('Escape')
  console.log('PASS recover original map with original pin after version change')
  assert.deepEqual(errors,[])
  console.log('PASS new version, explicit review, proposal matched without auto-closing')
 }finally{app.close();await b.close()}
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
