// The deployed Beta has always used FARBOUND.beta.<legacy key>. Keep the
// channel marker in exported archives, but use the existing keys on disk.
const localStorage=(()=>{
 const key=name=>'FARBOUND.beta.'+name.replace(/^(StarKnight\.Voyage\.v\d+)\.Beta(?=\.|$)/,'$1')
 return Object.freeze({
  getItem:name=>window.localStorage.getItem(key(name)),
  setItem:(name,value)=>window.localStorage.setItem(key(name),value),
  removeItem:name=>window.localStorage.removeItem(key(name))
 })
})()
