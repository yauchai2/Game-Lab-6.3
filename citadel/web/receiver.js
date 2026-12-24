'use strict'
// Music and effects are optional and played on this device.
// No player profile, analytics, inventory or WebGL engine.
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
const prefs={audio:false,music:.6,effects:.8,ambience:.5}
let mixer=null
function initSound(){
 if(!prefs.audio||document.hidden||typeof Audio!=='function')return
 if(!mixer){
  Foley.prepare(20)
  mixer=Score.create(7)
  mixSound()
 }else mixer.resume()
}
function mixSound(){
 if(!mixer)return
 const guest=Ferry.music
 mixer.mix(guest,prefs)
 if(guest)mixer.beds(guest.ch,guest.levels)
}
function sound(id){
 if(prefs.audio&&!document.hidden&&mixer?.state==='running'&&!Ferry.music?.quiet)mixer.effects.play(id)
}
function receiveGuest(){
 for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,initSound,{capture:true,passive:true})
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
