'use strict'
// Local axes: +Y up, +Z facing the player. Recipes bake to one draw per item.
// No sprite planes or external textures. Measurements are in sculpt units.
const ItemModels=(()=>{
 const T=THREE,pi=Math.PI,sin=Math.sin,cos=Math.cos
 const gold=0xffad24,sun=0xffda54,snow=0xffedce,steel=0xc3d4ea,ink=0x30263f,
 wood=0xb05a38,oak=0xdb8542,red=0xee3945,fire=0xff6924,plum=0x743394,
 lilac=0xb36bdb,sea=0x168888,mint=0x64dcac,leaf=0x96cc37,blue=0x3069ac,
 ice=0x79d9ef,night=0x403d86,rose=0xf44b8a
 const pair=[-1,1],cache=new Map()
 const clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.035})
 function sculpt(id){
  const vertices=[],normals=[],colors=[],indices=[]
  function part(g,c,x=0,y=0,z=0,a=0,rx=0,ry=0){
   g.rotateX(rx).rotateY(ry).rotateZ(a).translate(x,y,z)
   const start=vertices.length/3,tint=new T.Color(c)
   const p=g.attributes.position,n=g.attributes.normal
   for(let j=0;j<p.count;j++){
    vertices.push(p.getX(j),p.getY(j),p.getZ(j))
    normals.push(n.getX(j),n.getY(j),n.getZ(j))
    colors.push(tint.r,tint.g,tint.b)
   }
   for(let j=0;j<(g.index?.count??p.count);j++)indices.push(start+(g.index?g.index.getX(j):j))
   g.dispose()
  }
  function box(c,x,y,z,w,h,d,r=.1,a=0){
   r=Math.min(r,w*.49,h*.49,d*.49)
   const g=new T.BoxGeometry(w,h,d,5,5,5),p=g.attributes.position,n=g.attributes.normal
   const limit=new T.Vector3(w/2-r,h/2-r,d/2-r),min=limit.clone().negate()
   const v=new T.Vector3(),q=new T.Vector3()
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);q.copy(v).clamp(min,limit)
    v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z)
    q.addScaledVector(v,r);p.setXYZ(i,q.x,q.y,q.z)
   }
   part(g,c,x,y,z,a)
  }
  function ball(c,x,y,z,w,h=w,d=w,a=0){
   part(new T.SphereGeometry(1,20,14).scale(w,h,d),c,x,y,z,a)
  }
  function jewel(c,x,y,z,w,h=w,d=w){
   part(new T.OctahedronGeometry(1).scale(w,h,d),c,x,y,z)
  }
  function tube(c,r,pts){
   const v=pts.map(([x,y,z=0])=>new T.Vector3(x,y,z))
   const line=v.length===2?new T.LineCurve3(...v):new T.CatmullRomCurve3(v)
   part(new T.TubeGeometry(line,v.length===2?1:v.length*5,r,10,false),c)
   for(const p of [v[0],v.at(-1)])ball(c,p.x,p.y,p.z,r)
  }
  function ring(c,x,y,z,r,t,rx=0,ry=0,a=0){
   part(new T.TorusGeometry(r,t,10,36),c,x,y,z,a,rx,ry)
  }
  function lathe(c,x,y,z,path,a=0,rx=0){
   part(new T.LatheGeometry(path.map(([u,v])=>new T.Vector2(u,v)),32),c,x,y,z,a,rx)
  }
  function drum(c,x,y,z,r,h,a=0,rx=0){
   const b=Math.min(r*.24,h*.28,.085),k=h/2
   lathe(c,x,y,z,[[0,-k],[r-b,-k],[r-b*.25,b*.25-k],[r,b-k],[r,k-b],[r-b*.25,k-b*.25],[r-b,k],[0,k]],a,rx)
  }
  function relief(c,x,y,z,pts,d=.09,a=0,b=.023){
   const s=new T.Shape(pts.map(([u,v])=>new T.Vector2(u,v)))
   const g=new T.ExtrudeGeometry(s,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:3})
   part(g.translate(0,0,-d/2),c,x,y,z,a)
  }
  function burst(c,x,y,z,n,r,s,a=0){
   relief(c,x,y,z,Array.from({length:n*2},(_,i)=>[sin(i*pi/n)*(i%2?s:r),cos(i*pi/n)*(i%2?s:r)]),.075,a)
  }
  function heart(c,x,y,z,r){
   relief(c,x,y,z,[[0,-1],[-.93,-.03],[-.92,.47],[-.63,.77],[-.27,.75],[0,.49],[.27,.75],[.63,.77],[.92,.47],[.93,-.03]].map(p=>p.map(v=>v*r)))
  }
  function wing(c,x,y,z,s,w=1){
   for(let j=0;j<3;j++)ball(c,x+s*(.19-.035*j)*w,y-j*.11*w,z,(.31-.054*j)*w,.105*w,.1*w,s*(.52-j*.17))
  }
  function book(c,back,mark){
   box(snow,0,0,0,1.29,1.51,.38)
   for(const s of pair){
    box(c,0,0,s*.224,1.44,1.66,.14)
    for(const k of pair)box(gold,.59,k*.7,s*.3,.23,.23,.091,.05)
   }
   box(back,-.67,0,0,.24,1.66,.59)
   for(const s of pair)box(gold,-.67,s*.51,0,.26,.12,.61)
   box(red,-.18,-.79,.05,.19,.44,.05)
   if(mark){box(gold,.05,0,.33,.74,.74,.11,.055,pi/4);box(back,.05,0,.39,.58,.58,.08,.04,pi/4)
    tube(snow,.037,[[.14,.18,.43],[-.1,.04,.43],[.08,-.14,.43],[.18,-.03,.43]])}
   else jewel(lilac,.04,0,.32,.31,.42,.16)
  }
  const kind=id[0],i=Number(id.slice(1))
  if(kind==='W')switch(i){
   case 1:
    ball(ice,0,0,0,.83);ring(gold,0,0,0,.84,.075,.48,0,.34)
    tube(snow,.06,[[-.67,-.12,.49],[-.28,.13,.79],[.23,-.09,.8],[.68,.12,.49]]);break
   case 2:case 3:case 4:case 18:case 28:{
    const pole=i===4||i===28,big=i===18,w=big?.34:pole?.237:.20
    const y=pole?.31:big?-.39:-.28
    drum(pole?sea:wood,0,(y-1)/2,0,.093,y+1)
    drum(i===3?red:gold,0,-.955,0,.143,.17)
    const tint=i===2?mint:i===4?blue:big?ice:steel
    relief(tint,0,0,0,[[-w*.74,y],[-w,pole?.47:.61],[0,1],[w,pole?.47:.61],[w*.74,y]],.12)
    jewel(i===2?leaf:i===28?gold:i===4?ice:snow,0,(y+1)/2,.081,w*.48,(1-y)*.46,.064)
    box(gold,0,y,0,pole?.39:.72,.16,.31)
    if(big||i===2)for(const s of pair)wing(i===2?leaf:gold,s*.21,y+.14,.02,s,big?1:.65)
    break
   }
   case 5:case 6:{
    const thunder=i===6
    drum(thunder?sea:wood,0,-.27,0,.14,1.44);drum(gold,0,-.9,0,.19,.17)
    box(thunder?night:oak,0,.45,0,1.79,.84,.84,.19)
    for(const s of pair)drum(thunder?steel:gold,.78*s,.45,0,.46,.25,pi/2)
    if(thunder)relief(sun,0,.45,.45,[[.03,.31],[-.19,-.03],[0,-.03],[-.07,-.31],[.2,.055],[.02,.055],[.15,.31]])
    else tube(red,.054,Array.from({length:26},(_,j)=>[sin(j*.39)*j*.012,.45+cos(j*.39)*j*.012,.46]))
    break
   }
   case 7:case 31:{
    const c=i===7?mint:blue
    box(i===7?sea:night,0,-.21,0,.32,1.24,.32);box(gold,0,-.69,0,.39,.16,.36)
    tube(snow,.028,[[-.99,.25,-.05],[0,-.27,-.17],[.99,.25,-.05]])
    for(const s of pair){tube(c,.106,[[0,.39,0],[s*.58,.15,0],[s*.97,.27,0],[s*.7,-.035,0],[s*.42,-.06,0]])
     wing(steel,.38*s,.37,.02,s,.85)}
    jewel(gold,0,.31,.12,.32,.41,.22);jewel(ice,0,.31,.26,.19,.29,.17);break
   }
   case 8:
    drum(sea,0,-.34,0,.095,1.45);drum(gold,0,-.94,0,.127,.2)
    for(let s=-1;s<=1;s++){
     tube(gold,.072,[[0,.12],[s*.43,.21],[s*.48,.46]])
     jewel(ice,.48*s,s?.62:.78,0,.165,.287,.16)
    }break
   case 9:
    drum(wood,0,0,0,.91,.22,0,pi/2);ring(gold,0,0,0,.9,.107)
    for(let j=-2;j<=2;j++){
     const x=j*.32,h=Math.sqrt(.79-x*x)
     for(const s of pair)tube(0x934429,.016,[[x,-h,s*.108],[x,h,s*.108]])
    }
    burst(sun,0,0,.153,5,.57,.319)
    for(const s of pair)box(oak,s*.44,0,-.2,.21,.36,.21)
    drum(gold,0,0,-.245,.085,.9,pi/2);break
   case 10:case 29:book(i===10?plum:night,i===10?night:plum,i===29);break
   case 11:case 33:{
    const bear=i===11
    ball(red,0,.12,0,.76,.69,.48);ball(red,-.63,-.02,.15,.29,.39,.29,.55)
    box(bear?wood:plum,0,-.575,0,1.26,.45,.84,.18)
    for(let j=-1;j<=1;j++){
     box(red,j*.47,.55-Math.abs(j)*.082,0,.51,.69,.8,.23,-j*.19)
     if(!bear)box(gold,j*.46,.54-Math.abs(j)*.082,.4,.403,.45,.19,.093,-j*.19)
     else ball(snow,j*.266,.46-Math.abs(j)*.088,.456,.102,.137,.06,-j*.37)
    }
    if(bear)ball(snow,0,.04,.475,.26,.19,.06)
    else jewel(gold,0,-.57,.46,.203,.21,.099)
    break
   }
   case 12:
    drum(red,0,0,0,.79,1.16)
    for(const s of pair)drum(snow,0,s*.566,0,.866,.2)
    for(let j=0;j<8;j++)for(const s of pair){
     const a=j*pi/4,b=a+s*pi/4
     tube(snow,.052,[[.81*cos(a),-.496,.81*sin(a)],[.84*cos((a+b)/2),0,.84*sin((a+b)/2)],[.81*cos(b),.496,.81*sin(b)]])
    }
    for(const s of pair){drum(oak,0,-.64+s*.08,.8,.061,1.33,pi/2);ball(red,s*.69,-.64+s*.08,.8,.16)}break
   case 13:case 21:
    for(const s of pair){
     relief(i===13?leaf:mint,0,0,0,[[0,-.1],[-.18,.04],[-.32,.32],[-.62,.56],[-.88,.63],[-.56,.68],[-.29,.61],[-.05,.45],[.09,.16]],.15,(s<0?pi:0)+(i===21?-1.35:0))
    }
    ball(i===13?sea:gold,0,0,0,.195);break
   case 14:case 27:{
    const x=i===14?-.43:0
    drum(wood,x,-.09,0,.12,1.87);drum(gold,x,.71,0,.16,.31)
    for(const s of i===14?[1]:pair)relief(red,x,.49,0,[[.03,-.19],[.39,-.26],[.74,-.53],[.88,-.27],[.93,.03],[.84,.37],[.7,.52],[.37,.25],[.03,.19]].map(([u,v])=>[u*s,v]),.25)
    if(i===27)jewel(gold,0,.5,.15,.19,.31,.1)
    break
   }
   case 15:case 32:
    drum(wood,-.61,-.21,0,.113,1.55)
    for(const y of [-.91,.03])drum(gold,-.61,y,0,.16,.15)
    relief(i===15?lilac:plum,0,0,0,[[-.73,.11],[-.77,.43],[-.63,.78],[-.27,.99],[.13,1],[.49,.85],[.77,.55],[.87,.16],[.57,.47],[.22,.56],[-.12,.48],[-.39,.24],[-.48,.09]],.18)
    tube(steel,.045,[[-.43,.22,.101],[-.12,.49,.101],[.23,.568,.101],[.59,.47,.101],[.85,.18,.101]]);break
   case 16:
    drum(wood,-.4,-.23,0,.105,1.58)
    for(const y of [-.92,.44])drum(gold,-.4,y,0,.158,.2)
    tube(gold,.099,[[-.4,.47],[-.21,.87],[.16,.92],[.39,.69],[.39,.49]])
    lathe(mint,.39,0,0,[[0,-.12],[.44,-.12],[.46,-.05],[.34,.06],[.27,.39],[.16,.51],[0,.53]])
    ball(gold,.39,-.15,0,.143);break
   case 17:
    for(let j=0;j<4;j++)relief(j%2?fire:gold,0,0,0,[[-.3,.18],[-.29,.57],[0,.99],[.29,.57],[.3,.18]],.16,j*pi/2)
    ball(red,0,0,0,.4);ring(sun,0,0,.18,.34,.061);break
   case 19:case 25:case 26:case 30:{
    const c=i===19?mint:i===26?leaf:sun
    tube(i===30?fire:oak,.093,[[.42,-.91],[-.13,-.63],[-.36,0],[-.13,.63],[.42,.91]])
    tube(snow,.018,[[.42,-.91],[.42,.91]])
    for(const s of pair){
     ball(c,.397,s*.85,0,.39,.133,.154,s*.47)
     if(i!==26)ball(c,.3,s*.718,.01,.29,.091,.12,s*.2)
    }
    if(i===26)jewel(sea,-.36,0,.083,.173,.208,.121)
    break
   }
   case 20:
    drum(plum,0,-.52,0,.153,1.05);drum(gold,0,-.94,0,.18,.145)
    tube(plum,.131,[[-.582,.62],[-.53,.03],[0,-.1],[.53,.03],[.582,.62]])
    for(const s of pair)ball(lilac,s*.582,.62,0,.293);break
   case 22:
    box(wood,0,-.59,0,.31,.93,.3)
    relief(fire,0,0,0,[[0,1],[-.78,.22],[-.14,.22],[-.48,-.42],[.08,-.27],[.05,-.7],[.8,.16],[.21,.09],[.63,.68],[.04,.47]],.232)
    jewel(sun,0,.05,.137,.191,.217,.096);break
   case 23:
    for(let j=-2;j<=2;j++)ring(j%2?fire:red,j*.249,-j*.249,0,.312,.084,0,j%2?1.02:-.55,pi/4)
    break
   case 24:
    for(const r of [.51,.943])ring(gold,0,0,0,r,.076)
    for(const s of pair){jewel(mint,0,.732*s,0,.194,.225,.164);jewel(lilac,.732*s,0,0,.222,.196,.164)}
    break
  }
  if(kind==='A')switch(i){
   case 1:{
    lathe(snow,0,0,0,[[0,-.75],[.67,-.75],[.71,-.704],[.69,-.1],[.65,.13],[.54,.32],[.39,.46],[.23,.54],[0,.57]])
    for(const s of pair){
     drum(snow,s*.695,-.16,0,.174,.172,pi/2)
     ball(red,s*.1,.71,s*.23,.147,.318,.217,-s*.39)
    }
    ball(red,0,.766,0,.162,.39,.22,-.24)
    tube(ink,.087,[[-.49,-.077,.488],[-.24,-.124,.649],[0,-.138,.682],[.24,-.124,.649],[.49,-.077,.488]])
    box(ink,0,-.42,.686,.168,.65,.071,.03);break
   }
   case 2:case 4:case 7:{
    const hood=i===2,c=hood?0x90b844:i===4?plum:red
    // Closed fabric section revolved around the back, with an open front.
    const profile=hood?[[.805,-.77],[.72,-.58],[.9,-.19],[.84,.21],[.53,.63],[.2,.85],[0,.88]]:
      [[.97,-.85],[.91,-.69],[.6,.1],[.486,.73],[.43,.798]]
    const path=profile.concat(profile.slice().reverse().map(([r,h])=>[Math.max(0,r-.092),h-.04]),[profile[0]])
    const gap=hood?.91:.32
    part(new T.LatheGeometry(path.map(p=>new T.Vector2(...p)),32,gap,2*pi-2*gap),c)
    for(const s of pair){
     tube(i===4?gold:c,.062,profile.map(([r,h])=>[s*(r-.035)*sin(gap),h,(r-.035)*cos(gap)]))
     if(!hood){
      ball(c,.29*s,.646,.4,.472,.219,.18,-s*.44)
      if(i===4)drum(plum,.74*s,.035,0,.265,.96,.51*s)
     }
    }
    if(hood){ball(c,0,.63,-.462,.494,.313,.575);ball(c,0,.444,-.89,.275)}
    else{drum(c,0,.666,0,.554,.33);ball(gold,0,.58,.592,.187,.187,.118)}
    break
   }
   case 3:
    lathe(blue,0,0,0,[[0,-.78],[.817,-.78],[.691,-.24],[.814,.476],[.722,.69],[.398,.83],[.34,.7],[.34,0],[0,0]])
    for(let j=0;j<3;j++)for(let k=0;k<14;k++){
     const a=(k+j%2*.5)*pi/7,r=.688-.035*j
     ball(blue,r*sin(a),.452-j*.242,r*cos(a),.187,.199,.131)
    }
    for(const s of pair){ring(gold,s*.741,.458,0,.337,.084,0,pi/2);drum(ink,s*.742,.458,0,.32,.056,0,pi/2)}
    ball(steel,-.738,.696,0,.485,.221,.49,.61)
    ring(gold,0,.791,0,.407,.088,pi/2);ring(gold,0,-.735,0,.785,.092,pi/2)
    drum(red,0,-.413,0,.799,.227);box(gold,0,-.41,.8,.411,.313,.11)
    box(wood,0,-.41,.865,.231,.138,.052);break
   case 5:
    drum(wood,-.211,.023,0,.477,1.41);ball(wood,.222,-.434,0,.667,.413,.467)
    box(gold,.092,-.69,0,1.62,.26,.98,.128)
    drum(gold,-.211,.641,0,.562,.34);drum(wood,-.211,.81,0,.388,.033)
    for(const s of pair)wing(snow,-.21,.362,.411*s,-1,1.24);break
   case 6:
    for(const s of pair){
     ball(snow,.522*s,.11,0,.395,.464,.334,-s*.16)
     ball(snow,.238*s,.133,.125,.174,.283,.18,.61*s)
     box(ice,.53*s,-.313,0,.767,.298,.646,.144)
    }break
   case 8:
    lathe(sea,0,0,0,[[.488,-.787],[.579,-.787],[.599,.79],[.488,.79],[.488,-.787]])
    for(const s of pair)ring(gold,0,s*.727,0,.554,.094,pi/2)
    tube(gold,.054,Array.from({length:31},(_,j)=>[.615*sin(j*.41),-.544+j*.036,.615*cos(j*.41)]))
    for(const s of pair)ball(mint,.196*s,.265*s,.59,.31,.117,.107,.54)
    break
  }
  if(kind==='R')switch(i){
   case 1:case 2:{
    const c=i===1?gold:steel
    ring(c,0,-.219,0,.721,.152,1.01)
    drum(c,0,.311,.46,.491,.234);jewel(i===1?red:ice,0,.641,.46,.46,.438,.454)
    break
   }
   case 3:
    for(const s of pair)tube(gold,.053,[[0,.125],[.474*s,.917]])
    ring(gold,0,.176,0,.19,.059)
    part(new T.DodecahedronGeometry(.602).scale(1,1.15,.7),gold,0,-.437,0)
    jewel(fire,0,-.416,.275,.444,.564,.267);break
   case 4:
    tube(sea,.061,[[0,.06],[.22,-.53],[.53,-.87]])
    for(const s of pair)for(const k of pair)ball(k===s?mint:0x41a15c,.347*s,.347*k,0,.389,.479,.22,-s*k*.785)
    ball(sun,0,0,.148,.23);break
   case 5:
    for(const s of pair){
     ring(gold,s*.48,.498,0,.261,.086)
     tube(gold,.05,[[s*.48,.243],[s*.48,-.174]])
     lathe(ice,s*.48,0,0,[[0,-.82],[.162,-.77],[.278,-.63],[.287,-.469],[.19,-.262],[0,-.009]])
    }break
   case 6:
    ring(gold,0,.914,0,.226,.064);drum(oak,0,.676,0,.142,.21)
    drum(gold,0,-.121,0,.809,.401,0,pi/2);drum(snow,0,-.121,.201,.666,.065,0,pi/2)
    for(let j=0;j<12;j++)ball(oak,.549*sin(pi*j/6),-.121+.549*cos(pi*j/6),.242,.038)
    for(const s of pair)tube(night,.041,[[0,-.121,.255],[s*.315,s>0?.246:.026,.255]])
    ball(red,0,-.121,.264,.075);break
   case 7:book(plum,night,true);ring(steel,-.717,.408,0,.235,.052,pi/2);break
  }
  if(kind==='C')switch(i){
   case 1:case 2:
    drum(wood,0,.857,0,.295,.275);drum(gold,0,.67,0,.421,.175)
    lathe(i===1?red:blue,0,0,0,[[0,-.85],[.46,-.85],[.671,-.73],[.799,-.49],[.82,-.18],[.722,.11],[.344,.41],[.33,.66],[0,.66]])
    if(i===1)heart(snow,0,-.217,.791,.313)
    else tube(ice,.065,[[-.711,-.264,.354],[-.367,-.153,.727],[.32,-.303,.756],[.736,-.187,.316]])
    break
   case 3:
    ball(oak,0,0,0,1,.592,.63)
    for(let j=-1;j<=1;j++){
     const x=j*.43
     tube(sun,.073,Array.from({length:11},(_,k)=>{
      const a=-.71+k*.263,u=x+.161*sin(a)
      return [u,.596*sin(a)*Math.sqrt(1-u*u),.63*cos(a)*Math.sqrt(1-u*u)]
     }))
    }break
   case 4:
    ball(mint,0,0,0,.586,.474,.45)
    for(const s of pair){part(new T.CylinderGeometry(.356,.092,.478,6),mint,.716*s,0,0,-s*pi/2);ring(sea,s*.491,0,0,.203,.045,0,pi/2)}
    for(let j=-1;j<=1;j++)tube(snow,.048,Array.from({length:10},(_,k)=>{
     const v=k*.184-.82,x=j*.262+.148*sin(v),r=Math.sqrt(1-(x/.586)**2)
     return [x,.475*sin(v)*r,.451*cos(v)*r]
    }))
    break
   case 5:
    relief(fire,0,0,0,[[-.6,-.57],[-.531,.021],[-.24,.44],[-.17,.302],[-.147,.556],[.657,.927],[.554,.29],[.292,.14],[.428,.115],[.274,-.173],[-.29,-.57]],.107)
    tube(gold,.046,[[-.71,-.861,.056],[-.296,-.305,.07],[.408,.562,.07]]);break
   case 6:
    relief(sun,0,0,0,[[-1,-.546],[1,-.546],[1,-.146],[.88,0],[1,.146],[1,.546],[-1,.546],[-1,.146],[-.88,0],[-1,-.146]],.084)
    drum(red,0,0,.098,.412,.138,0,pi/2);ring(0xc92b32,0,0,.177,.294,.047);break
   case 7:
    ring(gold,.426,.426,0,.373,.126);tube(gold,.11,[[.141,.141],[-.845,-.845]])
    for(let j=0;j<2;j++)box(gold,-.47+j*.282,-.805+j*.282,0,.191,.511,.206,.062,.785)
    break
  }
  if(kind==='M')switch(i){
   case 1:
    lathe(wood,0,0,0,[[0,-.799],[.534,-.799],[.751,-.66],[.801,-.26],[.451,.34],[.751,.698],[.51,.71],[0,.328]])
    ring(gold,0,.282,0,.534,.084,pi/2)
    for(let j=-1;j<=1;j++)jewel([lilac,rose,ice][j+1],j*.297,.716,0,.2,.3,.215)
    break
   case 2:
    for(let j=-1;j<=1;j++)part(new T.OctahedronGeometry(1).scale(.333,j?.782:1,.378),[red,gold,ice][j+1],j*.418,j?-.12:.063,0,-j*.397)
    box(plum,0,-.712,0,1.41,.297,.737);break
   case 3:
    for(const s of pair)ball(s===1?mint:leaf,.383*s,.093*s,0,.428,.804,.283,-s*.674)
    tube(sea,.045,[[-.308,-.731,.24],[.459,.221,.29]]);break
   case 4:
    drum(wood,0,0,0,.512,1.42)
    for(const s of pair)drum(oak,0,s*.679,0,.708,.201)
    for(let j=-3;j<=3;j++)ring(gold,0,j*.145,0,.526,.089,pi/2)
    tube(gold,.057,[[0,.165,.583],[.624,-.16,.271],[1,-.431,0],[1.16,-.253,0]])
    break
  }
  if(ItemReliefs[id]){
   const [rows,motifs]=ItemReliefs[id],gem=kind==='G',trim=kind==='T'
   const palette={
    G:[red,fire,sea,plum,sea,red,night,0x47994c,leaf,night,0x288fc5,0x6fb9ed,blue,gold,sea,fire,0xf48814,red,plum,night,0x456deb,sea,0x77ac38,sea,0xa62e78,0x655489,rose],
    S:[0x2daa78,night,red,sea,0xf78a16,plum,rose,leaf,blue,red,0x50bce4,plum],
    T:[sea,0xb02a88,blue,fire,0x208450,leaf,red,oak,0x2088af,plum,night,night]
   }
   const tint=palette[kind][i-1],w=rows[0].length,h=rows.length
   const unit=2/Math.max(w,h),depth=gem?unit*.628:.573
   if(gem){
    rows.forEach((row,y)=>[...row].forEach((v,x)=>{
     if(v==='1')box(tint,(x-(w-1)*.5)*unit,((h-1)*.5-y)*unit,0,unit,unit,depth,unit*.164)
    }))
   }else{
    const octagon=r=>Array.from({length:8},(_,j)=>[r*cos(pi*(j+.5)/4),r*sin(pi*(j+.5)/4)])
    relief(trim?gold:tint,0,0,0,octagon(.967),depth-.164,0,.082)
    if(trim)for(const s of pair)relief(tint,0,0,s*.291,octagon(.858),.062,0,.033)
   }
   const face=depth/2+(trim?.064:0)
   if(id==='S02')for(const s of pair)ring(snow,s*.203,s*.203,face+.038,.316,.098,0,s*.18)
   else for(const [edge,...holes] of motifs){
    function points(arr){
     const pts=[]
     for(let j=0;j<arr.length;j+=2)pts.push(new T.Vector2(arr[j]*w*unit/1000,arr[j+1]*h*unit/1000))
     return pts
    }
    const outline=new T.Shape(points(edge))
    outline.holes=holes.map(p=>new T.Path(points(p)))
    const color=gem&&[1,2,4,6,10,13,16,18,20,25].includes(i)?sun:snow
    part(new T.ExtrudeGeometry(outline,{depth:.096,bevelSegments:2,bevelSize:.009,bevelThickness:.018}),color,0,0,face-.026)
   }
   if(id==='G02')ball(fire,-.128,.148,face+.012,.212,.25,.086,-.48)
   if(id==='G10')relief(ink,0,.294,face,[[0,-.29],[.041,-.29],[.041,-.049],[.393,.047],[.393,.104],[0,.043],[-.393,.104],[-.393,.047],[-.041,-.049],[-.041,-.29]],.07)
   if(id==='G18')ball(gold,.238,-.249,face+.045,.135,.135,.083)
  }
  if(!vertices.length)throw Error('Missing item geometry '+id)
  const mesh=new T.BufferGeometry()
  for(const [key,data] of [['position',vertices],['normal',normals],['color',colors]])
   mesh.setAttribute(key,new T.Float32BufferAttribute(data,3))
  mesh.setIndex(indices)
  mesh.center()
  mesh.computeBoundingSphere()
  const scale=1/mesh.boundingSphere.radius
  mesh.scale(scale,scale,scale)
  return mesh
 }
 function geometry(id){
  if(!cache.has(id))cache.set(id,sculpt(id))
  return cache.get(id)
 }
 function create(id){
  const m=new T.Mesh(geometry(id),clay)
  m.name=id
  return m
 }
 function studio(){
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xfff9f2,0xffd4c7,1.55))
  for(const [x,y,z,c,k] of [[-4,6,4,0xfff5df,2.02],[3,3,-3,0xffefd1,2.66],[4,1,2,0xc3edff,.67]]){
   const l=new T.DirectionalLight(c,k)
   l.position.set(x,y,z);scene.add(l)
  }
  return scene
 }
 return {create,geometry,studio}
})()
