'use strict'
// Pure data-level fixtures use no browser storage, bundled image data or WebGL.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const realm=vm.createContext({console,assert:require('node:assert/strict')})
const source=name=>fs.readFileSync(path.join(__dirname,name+'.js'),'utf8')
const init='const db=Object.fromEntries(catalog.items.map(i=>[i.id,i]));'
const data=[source('../items'),init,...['common/rules','common/gems','guild','vocations','relics','voyage','common/stars','common/craft','patterns','workshop'].map(source)]
const tests=`
const pick=list=>list[Math.floor(Math.random()*list.length)]
let wave=1
for(let c=0;c<=5;c++){
 profile.clears=c
 assert.equal(capacity(),[12,16,24,30,30,36][c])
 for(const k of jobs)for(let n=0;n<3;n++){
  const sample=Voyage.standard(k,n)
  assert.equal(sample.length,3)
  assert.equal(Voyage.valid(sample,k,n),true,k+' '+n)
  assert.equal(Voyage.valid(sample.map(i=>({...i,l:3})),k,n),false)
  assert.equal(Voyage.valid(sample.map(i=>({...i,x:-1})),k,n),false)
  assert.equal(Voyage.valid([...sample,sample[2]],k,n),false)
  for(const gem of guild[k].signature){
   const test=Voyage.arrange([Voyage.arm(k,n),gem,'C07'])
   if(test)assert(Voyage.valid(test,k,n))
  }
 }
}
profile.lit=wings.slice()
assert.equal(capacity(),56)
assert.equal(Voyage.validProfile(profile),true)
profile=blankSky()
console.log('90 starter layouts and tier checks passed')
for(const key of jobs){
 job=key;lab=null;resetBag()
 const allowed=i=>canWear(i.id)
 const valid=()=>inventory.every(i=>allowed(i)&&fits(i,i))&&stash.every(i=>!i||allowed(i))
 assert(valid())
 assert.equal(3,profession().kit.length)
 const starter=orderedSpells().map(i=>i.id)
 const ids=new Set()
 for(const b of profession().kit){
  run.stance=b.n
  for(let n=0;n<500;n++){
   wave=n%12+1;marketRoll=n%5
   roll();assert(new Set(offers).size===4);assert(offers.every(id=>canWear(id)))
   offers.forEach(id=>ids.add(id))
  }
  for(const id of b.items)assert(canWear(id)&&branchOf(id)===b)
 }
 for(const g of profession().skills)if(!starter.includes(g))assert(ids.has(g))
 for(const p of [...skillPairs,...gearPairs,...cutPairs,...supportPairs]){
  run.tracked=p.key
  roll()
  assert(offers.every(id=>canWear(id)))
  if(!usableRule(p))assert(!trackedRule())
 }
 for(const k of Object.keys(paths)){
  run.tracked='path/'+k
  roll()
  assert(offers.every(id=>canWear(id)))
  if(!eligiblePaths().includes(k))assert(!trackedRule())
 }
 lab={}
 const s=patternSet()
 for(const [k,study] of Object.entries(s.byPath)){
  borrowPattern(-1,k)
  assert(valid())
  assert.equal(study.mate,fusion(inventory[0])?.key)
  assert(pathLinks()[k])
  for(const i of inventory)if(i.cut)assert(accepts(i.cut,i))
 }
 for(let j=0;j<4;j++){borrowPattern(j);assert(valid())}
 console.log(key,starter.join(' / '),ids.size+' distinct offers',Object.keys(s.byPath).length+' patterns',gearPairs.filter(p=>usableRule(p)).length+' equipment pairs')
}
assert.equal(canWear('W03','ranger'),false)
assert.equal(canWear('W02','ranger'),false)
assert.equal(canWear('G01','ranger'),false)
assert.deepEqual(guild.ranger.kit.map(b=>b.id),['longbow','shortbow','crossbow'])
for(const id of Object.keys(db))assert(ownerOf(id).length>=1,id)
for(const p of [...gearPairs,...skillPairs])assert(jobs.some(j=>usableRule(p,j)),p.name)
console.log('OK 7500 restocks · '+Object.keys(db).length+' items · '+skillPairs.length+' skill bonds · '+gearPairs.length+' fusions')
`
vm.runInContext([...data,tests].join('\n;\n'),realm)
