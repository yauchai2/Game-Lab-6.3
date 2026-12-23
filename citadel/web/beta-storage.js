// Beta 18 can own new item IDs and a route that an older client cannot
// decode. Read the last compatible record, then fork on first mutation.
// A rollback sees the intact previous Beta. Play has a separate namespace.
const localStorage=(()=>{
 const nameOf=name=>name.replace(/^(StarKnight\.Voyage\.v\d+)\.Beta(?=\.|$)/,'$1')
 const current=name=>'FARBOUND.beta.postroad.'+nameOf(name)
 const previous=name=>'FARBOUND.beta.'+nameOf(name)
 return Object.freeze({
  getItem(name){
   const raw=window.localStorage.getItem(current(name))
   // The only transient key deleted by the store is the staging buffer.
   return raw!==null||name.endsWith('.pending')?raw:window.localStorage.getItem(previous(name))
  },
  setItem:(name,value)=>window.localStorage.setItem(current(name),value),
  removeItem:name=>window.localStorage.removeItem(current(name))
 })
})()
