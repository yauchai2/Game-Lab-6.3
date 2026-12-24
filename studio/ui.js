'use strict'
const UI=(()=>{
 const icons={
 maps:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3z M8 2v17m8-14v17',
 skills:'M3 3h4l12 13-3 3L3 7z M14 21l7-7m-3 4 4 4M3 14l7 7m-4-3-4 4M14 8l3-5h4v4l-5 4M8 14l-3 2 3 3 3-3',
 items:'M8 3 4 5 2 10l4 2V9v12h12V9v3l4-2-2-5-4-2M8 3a4 4 0 0 0 8 0M6 17h12',
 jobs:'M17.5 7.2a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M2.5 21c.6-5 4-7 9.5-7s9 2 9.5 7z',
 world:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
 build:'M12 2l4 4-4 4-4-4zM6 14l4 4-4 4-4-4zM18 14l4 4-4 4-4-4zM12 10v2H6v2m6-2h6v2',
 audio:'M3 9h4l5-5v16l-5-5H3zM16 8c2.5 2.5 2.5 5.5 0 8m3-11c4.5 4.5 4.5 9.5 0 14',
 system:'M10 3l.5-1h3L15 5l2 .6 2.2-.7 1.9 2.7-1.5 2.2.5 2.6 2 1.4-1 3.2h-2.7l-1.8 2-.3 2.3-3 .8-1.7-2-2.6-.3-1.8 1.3-2.7-1.9.5-2.7-1.2-2.1L2 13.6v-3.2l2.4-1 1-2.2-.5-2.1L7.5 3l2 1.1zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 inbox:'M4 17a9 9 0 0 1-2-6C2 6 6 3 12 3s10 3.4 10 8.7-4 9-10 9c-1.6 0-3-.4-4.4-.8L3 22zM7.5 11.8h.1m4.4 0h.1m4.4 0h.1',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14M19 5 5 19',down:'M5 8.5 12 15l7-6.5',right:'M9 5l7 7-7 7',
 help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9c0-4 6-4 6 0 0 2-3 2-3 5m0 3v.1',
 pin:'M20.3 9.5c0 5.4-8.3 12.1-8.3 12.1S3.7 15 3.7 9.5a8.3 8.3 0 1 1 16.6 0ZM15 9.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 play:'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',stop:'M5 5h14v14H5z',
 next:'M3 12h17M13 5l7 7-7 7',back:'M21 12H4m7-7-7 7 7 7',
 aim:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M12 12h.1',
 menu:'M3 5h18M3 12h18M3 19h18',more:'M5 12h.1m6.9 0h.1m6.9 0h.1',
 search:'M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 expand:'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6',
 copy:'M9 9h12v12H9zM5 15H3V3h12v2',
 download:'M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4',
 upload:'M12 15V3M7 8l5-5 5 5M3 16v4h18v-4',
 edit:'M5 15L17 3l4 4L9 19l-6 2zM14 6l4 4',
 reload:'M20 4v6h-6m6 0a8.4 8.4 0 1 0-1 7',
 picture:'M3 4h18v16H3zM3 17l5-5 4 4 4-5 5 5M11 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 check:'M4 12l5 5L20 6',archive:'M2 3h20v5H2zM4 8v13h16V8m-11 5h6',
 time:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 6v6l4 2',
 link:'M9 15l6-6M7 10l-3 3a5 5 0 0 0 7 7l3-3M10 7l3-3a5 5 0 0 1 7 7l-3 3',
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 flag:'M5 22V4c6-5 8 4 15-1v11c-7 5-9-4-15 1',
 drag:'M8 12V6a2 2 0 1 1 4 0v6-8a2 2 0 0 1 4 0v8-5a2 2 0 1 1 4 0v9c0 8-11 8-14 3l-4-7a2 2 0 0 1 3-2l3 3',
 warning:'M11 3 2 20h20L13 3Z M12 9v5m0 3h.1',filter:'M2 5h20M5 12h14M9 19h6'
 }
 function icon(id,size=20){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  for(const [k,v] of Object.entries({width:size,height:size,viewBox:'0 0 24 24','aria-hidden':true,fill:['play','stop'].includes(id)?'currentColor':'none',stroke:'currentColor','stroke-width':id==='more'?3.6:1.85,'stroke-linejoin':'round','stroke-linecap':'round'}))svg.setAttribute(k,v)
  const p=document.createElementNS(svg.namespaceURI,'path')
  p.setAttribute('d',icons[id]||icons.inbox);svg.append(p);return svg
 }
 const el=(tag,cls='',...parts)=>{
  const node=document.createElement(tag)
  if(cls)node.className=cls
  node.append(...parts.flat().filter(v=>v!==null&&v!==undefined&&v!==false))
  return node
 }
 const div=(...args)=>el('div',...args),span=(...args)=>el('span',...args)
 const button=(title,action,cls='',glyph,only=false)=>{
  const b=el('button',cls,glyph?icon(glyph):null,only?null:title)
  b.type='button'
  if(only){b.ariaLabel=b.title=title}
  b.onclick=action
  return b
 }
 const tool=(glyph,title,fn,cls='bare')=>button(title,fn,cls,glyph,true)
 const pick=(choices,value,fn,title,cls='')=>{
  const s=el('select',cls);s.ariaLabel=title
  for(const [k,v] of Array.isArray(choices)?choices:Object.entries(choices))s.add(new Option(v,k))
  s.value=value
  s.onchange=()=>fn(s.value)
  return s
 }
 function input(label,value='',placeholder='',type='text',fn=()=>{}){
  const n=el(type==='area'?'textarea':'input')
  if(type!=='area')n.type=type
  n.ariaLabel=label;n.placeholder=placeholder;n.value=value??'';n.autocomplete='off'
  n.oninput=()=>fn(n.value,n)
  return n
 }
 const field=(title,control)=>el('label','field',span('label',title),control)
 function tag(tone,caption){return span('tag '+tone,caption)}
 function img(url,alt='',cls=''){const a=el('img',cls);a.alt=alt;a.src=url;a.draggable=false;return a}
 const $=id=>document.getElementById(id)
 let tt
 function toast(msg,ms=3200){
  clearTimeout(tt)
  const sheet=$('sheet')
  let node=$('toast')
  if(sheet?.open){
   node=sheet.querySelector('.dialog-toast')||div('dialog-toast')
   node.setAttribute('role','status');sheet.append(node)
  }
  $('toast').hidden=true
  node.replaceChildren(msg);node.hidden=false
  tt=setTimeout(()=>node.hidden=true,ms)
 }
 async function get(route,body,signal){
  const file=body instanceof Blob
  const r=await fetch(route,body===undefined?{signal}:{method:'POST',signal,body:file?body:JSON.stringify(body),headers:{'X-Studio':'1','Content-Type':file?body.type:'application/json'}})
  const data=await r.json()
  if(!r.ok)throw Object.assign(new Error(data.error||'請稍後再試'),{status:r.status})
  return data
 }
 return {el,div,span,button,tool,pick,input,field,tag,img,$,toast,icon,get}
})()
