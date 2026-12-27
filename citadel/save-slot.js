'use strict'
// Used before the first frame (sound and motion) and by the game itself.
// Never take the publishing channel from a URL. Only accept known subslots.
// The decoded tuple is also used by the offline atlas. F18 records the home
// port in field 1. Old W9 routes never change islands, even at twelve areas.
function voyageCode(code){
 if(typeof code!=='string'||code.length>64)return null
 const m=/^(?:W9|F18|T19)-([0-4])-(knight|mage|warrior|ranger|assassin)-([0-2])-(\d{1,10})-([012])-([0-3])-([012])(?:-([0-4]))?$/.exec(code)
 if(!m||m[0]!==code)return null
 // A harbour share must be an expedition starting on the coral islands.
 if(code.startsWith('T19-'))return m[1]==='1'&&m[5]==='2'&&m[8]!=null&&+m[4]<=0xffffffff?m:null
 if(code.startsWith('F18-'))return m[5]==='2'&&m[8]!=null&&+m[4]<=0xffffffff?m:null
 return +m[4]<2147483647?m:null
}
function saveSlot(search){
 const params=new URLSearchParams(search)
 const rookieSlot=params.get('slot')==='rookie'
 const bridge16=/^(plain|courier|duel)$/.exec(params.get('bridge')||'')?.[1]
 const code=bridge16?'W9-0-ranger-0-16273-0-0-0':params.get('challenge')||''
 const challenge8=voyageCode(code)
 const echo16=!!challenge8&&!bridge16&&code.startsWith('W9-')&&params.get('echo')==='1'
 const classic16=!challenge8&&params.get('classic')==='1'
 const suffix=bridge16?'.Bridge.'+bridge16:echo16?'.Echo.'+code:challenge8?'.Challenge.'+code:
  classic16?'.Classic15':rookieSlot?'.Rookie':''
 return {suffix,rookieSlot,bridge16,challenge8,echo16,classic16}
}
