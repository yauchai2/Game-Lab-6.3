'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {openStore}=require('./store.cjs')
const F=require('./shared.js')
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'farbound-notes-'))
const home=tmp(),store=openStore(home)
const field={id:'stats.v',label:'傷害',unit:'',value:40}
const fire={id:'G01',name:'火球',kind:'技能寶石',group:'skills',signature:'ca03fa63c2faaeff',fields:[field]}
const version='18.0.0-beta.3',stamp='db243ac0671f0438'
const original=F.ref(fire,version,stamp)
const bytes=fs.readFileSync(path.resolve(__dirname,'../citadel/singles/G01.png'))
const upload=store.upload(bytes)
const payload={target:original,kind:'tune',text:'火球\n# test < & >',priority:'high',
 values:[{id:field.id,label:'傷害',unit:'',before:40,after:43}],
 media:[{file:upload,pin:{u:.5,v:.02}}]}
const create=(data=payload)=>store.post({action:'new',data}).notes[0]
assert.equal(store.upload(bytes),upload)
assert.throws(()=>store.upload(Buffer.from('evil')))
assert.throws(()=>store.upload(Buffer.alloc(6*1024*1024+5)))
for(const invalid of [{media:[{file:'../inbox.json'}]},{priority:'__proto__'},{kind:'constructor'},{kind:'tune',values:[]},
 {target:null},{point:{u:1.2,v:0}},{values:[...payload.values,...payload.values]},{values:[{...payload.values[0],after:'abc'}]},
 {kind:'location',media:[]},{values:[{...payload.values[0],after:40}]}])assert.throws(()=>create({...payload,...invalid}))
assert.equal(store.read().rev,0)
const note=create(),second=create({...payload,kind:'remove',values:[]})
assert.equal(F.compare(note,fire,stamp),'same')
assert.equal(F.compare(note,fire,'next'),'current')
assert.equal(F.compare(note,null,'next'),'missing')
assert.equal(F.compare(note,{...fire,signature:'x'},'next'),'changed')
assert.equal(F.compare(note,{...fire,fields:[{...field,value:41}]},'next'),'different')
assert.equal(F.compare(note,{...fire,fields:[{...field,value:43}]},'next'),'matched')
assert.equal(F.compare(note,{...fire,fields:[{...field,unit:'%'}]},'next'),'different')
const n={id:note.id,rev:note.rev},s={id:second.id,rev:second.rev}
const action={action:'reply',...n,text:'請驗收',author:'Codex',state:'verify'}
store.post(action)
assert.throws(()=>store.post(action),e=>e.status===409)
const copy=store.read()
assert.throws(()=>store.post({action:'batch',notes:[s,n],state:'done'}),e=>e.status===409)
assert.deepEqual(store.read(),copy)
const edited={...payload,text:'保留先前內容',media:[]}
store.post({action:'edit',...s,data:edited})
const db=store.post({action:'batch',notes:[{...n,rev:2},{...s,rev:2}],state:'doing',text:'核對中'})
assert.ok(db.notes.every(v=>v.state==='doing'&&v.rev===3))
assert.ok(db.notes.find(v=>v.id===s.id).thread.some(e=>e.text.includes('media/'+upload)))
assert.equal(JSON.parse(fs.readFileSync(path.join(home,'previous.json'),'utf8')).rev,db.rev-1)
const report=fs.readFileSync(path.join(home,'inbox.md'),'utf8')
assert.ok(report.includes('> # test &lt;')&&report.includes(n.id)&&report.includes('請驗收'))
const archive=store.backup()
const other=tmp(),target=openStore(other)
assert.throws(()=>target.merge({...archive,files:{[upload]:Buffer.from('broken').toString('base64')}}))
assert.equal(target.read().rev,0)
target.merge(archive)
assert.deepEqual(openStore(other).read().notes,db.notes)
assert.equal(target.merge(archive).rev,1)
assert.deepEqual(fs.readFileSync(path.join(other,'media',upload)),bytes)
const guarded=openStore(tmp(),{reference:(build,id)=>build===stamp&&id===fire.id?fire:null})
const sample={action:'new',data:{...payload,media:[]}}
assert.equal(guarded.post(sample).rev,1)
assert.throws(()=>guarded.post({...sample,data:{...sample.data,values:[{...payload.values[0],before:0}]}}),e=>e.status===422)
assert.throws(()=>guarded.post({...sample,data:{...sample.data,target:{...original,id:'G99'}}}),e=>e.status===422)
console.log('PASS notes, fields, media, old revisions, threads, atomic batch, Markdown, transfer and validation')
