'use strict'
// Build the guest as a self-contained page. Only the public labels for
// roles/items cross the build boundary. Gameplay never runs in the viewer.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const root=path.join(__dirname,'..')
const read=file=>fs.readFileSync(path.join(root,file),'utf8')
const source=name=>read((['rules','gems','stars','craft'].includes(name)?'common/':'')+name+'.js')
const catalogue=[source('../items'),'const db=Object.fromEntries(catalog.items.map(i=>[i.id,i]))',
 ...['rules','gems','guild','vocations','relics','voyage','stars','trail','craft','patterns','workshop'].map(source),
 '({db,guild,jobs})']
const {db,guild,jobs}=vm.runInNewContext(catalogue.join('\n;\n'))
const labels=obj=>Object.fromEntries(Object.entries(obj).map(([id,row])=>[id,{name:row.name}]))
// Keep join.html self-contained and limit it to the cues the host can send.
const events=vm.runInNewContext(source('ferry').match(/ const effects=(\[[\s\S]*?\])\n const games/)[1])
const {cues}=vm.runInNewContext(source('foley')+';Foley')
const takes=new Set(events.flatMap(id=>cues[id].samples))
const clips=Object.fromEntries([...takes].map(k=>[k,'data:audio/mpeg;base64,'+fs.readFileSync(path.join(root,'foley',k+'.mp3')).toString('base64')]))
const code=["'use strict'",'const {db,guild,jobs}='+JSON.stringify({db:labels(db),guild:labels(guild),jobs}),
 source('foley').replace('/*FOLEY_FILES*/{}',JSON.stringify(clips)),
 ...['web/receiver','borrow','ferry','pairing'].map(source),'receiveGuest()'].join('\n;\n')
if(jobs.length!==5||Object.keys(db).length!==115||/<\/script|localStorage|sessionStorage|indexedDB/i.test(code))throw Error('Unexpected receiver input')
new vm.Script(code)
const template=read('web/receiver.html')
const together=read('together.css')
if(process.argv[2]==='--alphabet'){
 // Names and prompts are local to this page. Only IDs and pixels arrive.
 process.stdout.write([...new Set(code+together+template)].filter(c=>c.codePointAt(0)>126).sort().join(''))
 process.exit(0)
}
const [notice,latin,han,rules]=read('vendor/interface.css').split('\n',4)
const subset=fs.readFileSync(path.join(root,'vendor/guest-type.woff2')).toString('base64')
const data={
 RELEASE:JSON.parse(read('package.json')).version,
 GAME:code,
 CSS:[notice,latin,han.replace(/base64,[^']+/, 'base64,'+subset),rules,together].join('\n'),
 SLIME:fs.readFileSync(path.join(__dirname,'slime.jpg')).toString('base64')
}
const page=template.replace(/\{\{([A-Z]+)\}\}/g,(_,k)=>data[k])
if(/\{\{[A-Z]+\}\}|<script src=/i.test(page))throw Error('Incomplete join page')
fs.writeFileSync(path.join(process.argv[2],'join.html'),page)
console.log('Guest bytes',Buffer.byteLength(page))
