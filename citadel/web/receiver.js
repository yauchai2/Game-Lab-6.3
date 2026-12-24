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
const guestEffects=Foley.pool(7)
function initSound(){mixSound()}
function mixSound(){guestEffects.set(prefs.audio&&!document.hidden&&!Ferry.music?.quiet?.85:0)}
function sound(id){if(prefs.audio&&!document.hidden&&!Ferry.music?.quiet)guestEffects.play(id)}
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
