'use strict'
// A guest only needs a video surface, permission-free audio cues and input.
// No player profile, analytics, inventory, music library or WebGL engine.
const bound=(x,a,b)=>Math.max(a,Math.min(b,x))
function node(tag,parent,text,cls){
 const n=document.createElement(tag)
 if(cls)n.className=cls
 if(text!=null)n.textContent=text
 parent.append(n)
 return n
}
function button(parent,label,fn,cls){
 const n=node('button',parent,label,cls)
 n.type='button';n.onclick=fn
 return n
}
function closeIcon(parent,fn){const b=button(parent,'×',fn,'icon');b.ariaLabel='返回';return b}
const prefs={audio:false}
let ctx,out,latest=0
function initSound(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio){prefs.audio=false;return}
 if(!ctx){
  ctx=new Audio()
  out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination)
 }
 ctx.resume().catch(()=>{})
}
function mixSound(){
 if(!ctx)return
 out.gain.setTargetAtTime(prefs.audio&&!document.hidden&&!Ferry.music?.quiet ? 0.12:0,ctx.currentTime,.02)
}
function sound(id){
 if(!prefs.audio||!ctx||ctx.state!=='running'||document.hidden)return
 const t=ctx.currentTime
 if(t<latest+.04&&!id.startsWith('pond'))return
 latest=t
 const down=id==='lose'||id==='hurt'||id==='alert'||id==='pulseAlert'
 const bell=id==='coin'||id==='keepsake'||id==='gateBell'||id==='socket'
 const triumph=id==='win'||id==='rescue18'||id==='postmark'||id==='lettersHome'
 const hit=id.startsWith('impact')||id==='crash'||id==='topple'
 const melody=[392,440,523.25,587.33,659.26]
 const garden=[261.63,329.63,392,440,523.25],note=garden[+id[4]]
 const town={pinwheel:[369.99,440,493.88,587.33,659.26],oven:[329.63,392,523.25],orange:[440,277.18,392],wake18:[311.13,415.30,261.63,329.63]}
 const notes=id.startsWith('pond')&&note?[note,...(id.endsWith('!')?garden.map(f=>f*1.5):[])]:
  town[id]|| (triumph?[392,523.25,659.26]:down?[196,146.83]:bell?[659.26,880]:
  id.startsWith('letter18')?[melody[Number(id.at(-1))]||523.25]:hit?[260]:[392])
 for(const [i,f] of notes.entries()){
  const at=t+i*.085,osc=ctx.createOscillator(),vol=ctx.createGain()
  osc.type=hit||down?'triangle':'sine'
  osc.frequency.setValueAtTime(f,at)
  if(hit)osc.frequency.exponentialRampToValueAtTime(78,at+.06)
  vol.gain.setValueAtTime(.001,at);vol.gain.exponentialRampToValueAtTime(.65,at+.006)
  vol.gain.exponentialRampToValueAtTime(.0001,at+(hit ? .1 : .34))
  osc.connect(vol);vol.connect(out);osc.start(at);osc.stop(at+.37)
 }
}
function receiveGuest(){
 const relinquish=()=>{Pairing.release();mixSound()}
 window.addEventListener('blur',relinquish)
 document.addEventListener('visibilitychange',relinquish)
 for(const key of ['keydown','keyup'])window.addEventListener(key,e=>{
  if(!e.altKey&&!e.metaKey&&!e.ctrlKey||key==='keyup')Pairing.key(e,key==='keydown')
 })
 function frame(){
  if(Pairing.guest&&!document.hidden)Pairing.pad()
  requestAnimationFrame(frame)
 }
 Pairing.open();requestAnimationFrame(frame)
}
