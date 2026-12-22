'use strict'
// Used before the first frame (sound and motion) and by the game itself.
// Never take the publishing channel from a URL. Only accept known subslots.
function saveSlot(search){
 const params=new URLSearchParams(search)
 const rookieSlot=params.get('slot')==='rookie'
 const bridge16=/^(plain|courier|duel)$/.exec(params.get('bridge')||'')?.[1]
 const code=bridge16?'W9-0-ranger-0-16273-0-0-0':params.get('challenge')||''
 const challenge8=/^W9-([0-4])-(knight|mage|warrior|ranger|assassin)-([0-2])-(\d{1,10})-([012])-([0-3])-([012])(?:-([0-4]))?$/.exec(code)
 const echo16=!!challenge8&&!bridge16&&params.get('echo')==='1'
 const classic16=!challenge8&&params.get('classic')==='1'
 const suffix=bridge16?'.Bridge.'+bridge16:echo16?'.Echo.'+code:challenge8?'.Challenge.'+code:
  classic16?'.Classic15':rookieSlot?'.Rookie':''
 return {suffix,rookieSlot,bridge16,challenge8,echo16,classic16}
}
