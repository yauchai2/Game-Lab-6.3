'use strict'
// A player examining a town character should be able to invite them
// without changing their own job, kit or checkpoint.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,shot)=>{
 const state=()=>p.evaluate(()=>JSON.stringify([job,inventory,run.stance,profile.completed]))
 const before=await state()
 const points=()=>p.evaluate(()=>{
  paintField()
  const r=$('field').getBoundingClientRect()
  return Town.people.map(q=>{
   const {x,y}=world3D.project(q.x,q.z,.88)
   return [r.left+x*r.width/1200,r.top+y*r.width/1200,q.role,guild[q.role].name]
  })
 })
 await p.evaluate(()=>{for(let i=0;i<90;i++)update(1/60)})
 const people=await points()
 assert.equal(people.length,4)
 const card=p.locator('.pointerCard')
 const invited=p.locator('#together [data-role][aria-pressed=true]')
 for(const [i,[x,y,role,name]] of people.entries()){
  if(!i){
   await p.mouse.move(x,y)
   await card.locator('small').waitFor({state:'visible'})
   assert.match(await card.innerText(),/左鍵換人 · 右鍵邀請同行/)
   await shot('hover')
  }
  await p.mouse.click(x,y,{button:'right'})
  assert.equal(await card.locator('strong').innerText(),name)
  assert.equal(await card.locator('footer button').count(),2)
  if(!i)await shot('meet')
  await card.getByRole('button',{name:'邀請同行'}).click()
  assert.equal(await invited.getAttribute('data-role'),role)
  assert.equal(await state(),before)
  if(i===people.length-1){
   await p.locator('[data-pair=couch]').click()
   assert.deepEqual(await p.evaluate(()=>[Duet.mode,Duet.role]),['couch',role])
   await p.mouse.click(x,y,{button:'right'})
   assert.equal(await card.locator('footer button').count(),1)
   await p.keyboard.press('Escape')
   await p.keyboard.press('o')
   await p.locator('[data-pair=stop]').click()
  }else await p.keyboard.press('Escape')
  assert.equal(await state(),before)
  assert(await p.evaluate(()=>!modal&&!Duet.mode))
 }
 const [x,y,key]=(await points())[0]
 await p.mouse.click(x,y)
 assert.equal(await p.evaluate(()=>job),key)
 console.log('Town · four invitations, role preview, same-screen handoff, dismiss and normal job switch')
})
