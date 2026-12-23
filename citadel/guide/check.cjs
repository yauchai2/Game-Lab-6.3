// Optional end-to-end comparison against the offline build. Uses fresh contexts.
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const wk = Boolean(process.env.WK)
const pw = require(process.env.PW||'playwright')
const assert = require('node:assert/strict')
const file = name => pathToFileURL(resolve(__dirname,'..','..',name)).href
const game = file(process.argv[2]||'Wanderers.html')
const handbook = file(process.argv[3]||'Wanderers-Codex.html')
;(async()=>{
 const browser=await (wk?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 const errors=[]
 try{
  const p=await browser.newPage({viewport:{width:1300,height:845}}),g=await browser.newPage()
  for(const page of [p,g]){
   page.on('pageerror',e=>{errors.push(String(e));console.error(String(e.stack||e).slice(0,265))})
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,125))})
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
  }
  p.setDefaultTimeout(15000)
  if(wk)await p.context().route(/^https?:/,r=>r.abort());else await p.context().setOffline(true)
  await g.goto(game,{timeout:90000})
  if(await g.locator('#venture').count())await g.click('#venture')
  await g.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&!document.querySelector('#arrival'))
  const kits=await g.evaluate(()=>{
    profile.clears=5;profile.completed=31
    const rows=[]
    for(const [id,plan] of Object.entries(workshopCatalogue())){
     moveToRole(plan.role,plan.stance)
     borrowPath(plan.key)
     if(!lab)throw Error('missing lab')
     const sig=inventory.map(o=>[o.id,o.cut||null,o.x,o.y,mask(o),skill(o)?statLine(stats(o)):equipmentText(o)])
     rows.push([id,sig])
     exitLab()
    }
    return rows
  })
  const chords=await g.evaluate(()=>jobs.flatMap(role=>Schools.list[role].map((spec,n)=>
    [role+'-'+n,...spec,...Resonance.book[role][n],guild[role].kit.filter(b=>Schools.fit(b.id).includes(n)).map(b=>b.name)])))
  await g.close()
  await p.goto(handbook,{timeout:120000})
  assert.equal(await p.locator('.play').evaluate(a=>a.href),game,'relative game link')
  const count=await p.evaluate(()=>sections.path[1].length)
  assert.equal(count,34)
  const audit=await p.evaluate(()=>{
   const kits=[],issues=[],chords=[]
   let alter=0,selections=0,entries=0
   for(const [section,[label,ids]] of Object.entries(sections)){
    for(const id of ids){
     page=section;current=id;rot=0;level=1;chosen=0;if(page==="path"){job=studies[current].role;run.stance=studies[current].stance;bag=fullBag(current);}repaint();entries++
     const root=detail
     if(!root.querySelector('h2')||/undefined|NaN|\[object/.test(root.textContent))issues.push([id,'content'])
     if(root.scrollWidth>root.clientWidth+2)issues.push([id,'overflow',root.scrollWidth,root.clientWidth])
     for(const link of root.querySelectorAll('a')){
      const [sec,key]=link.hash.slice(1).split('/')
      if(!sections[sec]?.[1]?.includes(key))issues.push([id,'broken ref',sec,key])
     }
     if(section==='path'){
      const sig=bag.map(o=>[o.id,o.cut||null,o.x,o.y,mask(o),skill(o)?statLine(stats(o,bag)):equipmentText(o)])
      kits.push([id,sig])
      if(fusion(bag[0],bag)?.key!==studies[id].mate||!pathLinks(bag)[studies[id].key]||!bag.every(i=>canWear(i.id,job)))issues.push([id,'missing pair'])
      for(const [n,o] of bag.entries()){
        let b=root.querySelector('[data-piece="'+n+'"]')
        b.click();selections++
        if(b.getAttribute('aria-pressed')!=='true'||!root.querySelector('.pieceLine').innerText.includes(db[o.id].name))issues.push([id,o.id,'tile wrong'])
        const orig=bag[n].cut||''
        const sets=Array.from(root.querySelectorAll('[data-gem]'),e=>e.dataset.gem)
        if(sets.length){
         for(const k of [...sets,orig]){
          root.querySelector('[data-gem="'+k+'"]').click()
          if((bag[n].cut||'')!==k)issues.push([id,n,'failed swap'])
          if(skill(o)&&root.querySelector('.measure')?.innerText!==statLine(stats(o,bag)))issues.push([id,n,'stat mismatch',root.querySelector('.measure')?.innerText,statLine(stats(o,bag))])
          alter++
         }
        }
      }
     }
     if(section==='school'){
      const s=schools[id],host=el('socketHost'),result=root.querySelector('.chordResult')
      chords.push([id,...s.spec,s.chord,s.beat,s.starters.map(b=>b.name)])
      if(!s.starters.length||!host.options.length||result.dataset.ready!=='true'||!root.textContent.includes(s.beat))issues.push([id,'chord'])
      for(const o of host.options){
       host.value=o.value;host.dispatchEvent(new Event('change'))
       if(!accepts(s.cut,{id:o.value})||!canWear(o.value,s.role)||result.dataset.ready!=='true'||
        root.querySelector('.socketArt').src!==guideIcons[o.value].src)issues.push([id,o.value,'bad socket'])
      }
      for(const part of ['cut','support']){
       const b=root.querySelector('[data-chord='+part+']')
       b.click()
       if(result.dataset.ready!=='false'||!result.textContent.includes(titleFor(s[part])))issues.push([id,part,'missing part'])
       b.click()
       if(result.dataset.ready!=='true'||!result.textContent.includes(s.beat))issues.push([id,part,'lost chord'])
      }
      if(!root.querySelector('[href^="#recipe/cut-"]'))issues.push([id,'no recipe'])
     }
     if(section==='item'){
      if(gear(make(id))){
       el('entry').querySelector('[data-level="3"]').click()
       if(!detail.textContent.includes(equipmentText({...make(id),l:3})))issues.push([id,'lv3'])
      }
      const arts=detail.querySelector('.itemArt')
      if(Math.abs(arts.offsetHeight-arts.offsetWidth)>2)issues.push([id,'art',arts.offsetWidth,arts.offsetHeight])
      if(id[0]==='M'&&root.querySelector('[data-rotate]'))issues.push([id,'rotation offered for material'])
      if(id[0]!=='M'&&db[id].area>1)for(let turn=0;turn<4;turn++){
       el('entry').querySelector('[data-rotate]').click()
       if(root.querySelectorAll('.mask1').length!==db[id].area)issues.push([id,'shape'])
      }
     }
     if(section==='sky'&&detail.querySelectorAll('.lit').length!==5)issues.push([id,'region'])
    }
   }
   return {kits,chords,issues:issues.slice(0,6),selections,alter,entries}
  })
  console.log('checked',audit.selections,audit.alter,audit.entries,JSON.stringify(audit.issues).slice(0,420))
  assert.deepEqual(audit.chords,chords,'The illustrated schools must match the game')
  assert.deepEqual(audit.kits,kits,'Guide layouts must match the game')
  assert.equal(audit.issues.length,0)
  assert.equal(audit.entries,34+25+115+59+4,'34 layouts, 25 schools, 115 items, 59 recipes and 4 expansion trials')
  await p.evaluate(()=>{location.hash='school/ranger-1';go()})
  await p.locator('#query').fill('遊俠 滿弓')
  assert.equal(await p.locator('#list .choice').count(),1)
  await p.locator('#entry a[href="#item/T02"]').first().click()
  await p.waitForFunction(()=>page==='item'&&current==='T02')
  await p.locator('#entry a[href="#school/ranger-1"]').first().click()
  await p.waitForFunction(()=>page==='school'&&current==='ranger-1')
  await p.evaluate(()=>{location.hash='item/G01';go()})
  await p.locator('#query').fill('分裂')
  await p.locator('#list .choice strong',{hasText:'分裂'}).click()
  await p.waitForFunction(()=>current==='S01')
  assert(await p.locator('#entry a[href="#item/G01"]').count())
  await p.locator('#entry a[href="#item/G01"]').first().click()
  await p.waitForFunction(()=>current==='G01')
  await p.locator('#query').fill('no results')
  await p.locator('#resetQuery').click()
  assert.equal(await p.locator('#list .choice').count(),115)
  await p.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
  await p.locator('#categories [data-select="T"]').click()
  assert.equal(await p.locator('#list .choice').count(),12)
  await p.locator('#list .choice[data-id=T01]').click()
  await p.waitForFunction(()=>current==='T01')
  await p.locator('#entry a[href^="#recipe/"]').first().click()
  await p.waitForFunction(()=>page==='recipe')
  await p.goBack()
  await p.waitForFunction(()=>current==='T01')
  for(const width of [790,375,320]){
   await p.setViewportSize({width,height:780})
   await p.waitForTimeout(95)
   const overflow=await p.evaluate(()=>{
    const issues=[]
    for(const [section,[label,ids]] of Object.entries(sections)){
     for(const id of ids){
      page=section;current=id;rot=0;level=1;chosen=0;if(page==="path"){job=studies[current].role;run.stance=studies[current].stance;bag=fullBag(current);}document.body.classList.add("show-detail");repaint()
      const calc=document.documentElement.scrollWidth-innerWidth
      if(calc>1||detail.scrollWidth>detail.clientWidth+2)issues.push([id,calc,detail.scrollWidth-detail.clientWidth])
     }
    }
    return issues
   })
   console.log('width',width,'overflow',overflow.length,overflow.slice(0,2))
   assert.equal(overflow.length,0)
  }
  await p.locator('nav a').first().click()
  await p.locator('#list a[data-id=cinder]').click()
  await p.waitForFunction(()=>document.body.classList.contains('show-detail'))
  await p.locator('[data-gem=T02]').click()
  await p.locator('button[data-default]').click()
  assert(await p.locator('[data-gem=T01][aria-pressed=true]').count())
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).length),0)
  assert.deepEqual(errors,[])
  console.log('PASS illustrated guide',wk?'WebKit':'Chrome')
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,420));process.exitCode=1})
