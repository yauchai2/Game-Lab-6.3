'use strict'
// Source, offline and web editions share the same case-sensitive keys.
const stockArt=id=>'singles/'+id+'.png'
function preloadItems(register){
 for(const id of Object.keys(db))register(id,stockArt(id))
}

// Scale and optical centre in unrotated grid units. Never change mask or hit cells.
// Wide heads sit towards the upper row. Open rings stay large around the centre.
const itemRegistration={
 W05:[.83,0,-.15],W06:[.63,0,-.61],W07:[.9,.13,-.06],W08:[.72,0,-.41],
 W13:[.86,-.08,.13],W14:[.81,-.35,-.26],W15:[.94,-.18,-.06],W20:[.94,0,.05],
 W21:[.96,.1,0],W22:[.93,-.26,-.05],W23:[.77,-.3,.21],W24:[.99,0,0],
 W27:[.58,0,-.62],W31:[.70,0,-.50],W32:[.9,-.14,-.1],
 A03:[.94,.14,0],A05:[.7,-.28,0],A07:[.95,0,-.19],
 G02:[.77,-.06,-.2],G05:[.93,0,-.06],G07:[.87,-.06,.11],G08:[.82,0,0],
 G09:[.98,0,.01],G10:[.94,-.06,-.06],G12:[.99,0,0],G13:[.94,.06,0],
 G14:[.92,0,.06],G16:[.91,-.09,-.05],G19:[.89,-.09,-.05],G20:[.89,.09,-.05],
 G21:[.93,.05,.05],G23:[.9,0,.13],G24:[.87,0,.1],G25:[.93,-.06,-.06],
 G26:[.93,.06,-.06],G27:[.89,-.06,.1]
}
function itemPose(i,bag=[]){
 const m=mask({...i,r:0}),w=m[0].length,h=m.length
 let [scale,x,y]=(!i.skin&&itemRegistration[i.id])||[.93,0,0]
 // The fork and sprout have a narrower notch than their logical U.
 // Only pull them into the lower row when another item uses that notch.
 if((i.id==='W20'||i.id==='G09')&&bag.length){
  const shape=mask(i),row=shape.findIndex(line=>line.includes('0'))
  if(at(i.x+shape[row].indexOf('0'),i.y+row,i,bag)){
   scale=.50;y=.49
  }
 }
 // Centre a one-cell insert inside the actual aperture of a frost ring.
 if(w===1&&h===1&&bag.some(o=>o.id==='G12'&&o.x+1===i.x&&o.y+1===i.y))scale=.61
 const angle=(i.r||0)*90+(i.skin==='blade'?45:i.skin==='fire'?90:i.skin==='lightning'?-60:0)
 return {w,h,scale,x,y,angle}
}
function itemTransform(i,bag){
 const {w,h,scale,x,y,angle}=itemPose(i,bag)
 return 'rotate('+angle+'deg) translate('+100*x/w+'%,'+100*y/h+'%) scale('+scale+')'
}
function drawSprite(c,im,x,y,w,h){
 const s=Math.min(w/im.naturalWidth,h/im.naturalHeight)
 const width=s*im.naturalWidth,height=s*im.naturalHeight
 c.drawImage(im,x+(w-width)/2,y+(h-height)/2,width,height)
}
function drawPiece(c,i,x,y,unit,bag){
 const {w,h,scale,x:dx,y:dy,angle}=itemPose(i,bag)
 c.save();c.translate(x,y);c.rotate(angle*Math.PI/180)
 c.translate(dx*unit,dy*unit);c.scale(scale,scale)
 drawSprite(c,images[i.id],-w*unit/2,-h*unit/2,w*unit,h*unit)
 c.restore()
}
