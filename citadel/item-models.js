'use strict'
// Local axes: +Y up, +Z facing the player. Recipes bake to one draw per item.
// No sprite planes or external textures. Measurements are in sculpt units.
const ItemModels=(()=>{
 const T=THREE,pi=Math.PI,sin=Math.sin,cos=Math.cos
 const gold=0xffb336,sun=0xffc33a,snow=0xffecd4,steel=0xc3d4ea,ink=0x342e36,
 wood=0xa85c42,oak=0xdb8542,red=0xed413e,fire=0xff6924,plum=0x824497,
 lilac=0xb36bdb,sea=0x277b7c,mint=0x64dcac,leaf=0x96cc37,blue=0x3069ac,
 ice=0x79d9ef,night=0x403d86,rose=0xf44b8a
 const pair=[-1,1],cache=new Map()
 // Narrow highlights follow the bevels on real rotating models, without
 // emitting light or making the field look like a second reward panel.
 const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.076})
 const clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.59,metalness:.035})
 function sculpt(id){
  const vertices=[],normals=[],colors=[],indices=[]
  function part(g,c,x=0,y=0,z=0,a=0,rx=0,ry=0){
   g.rotateX(rx).rotateY(ry).rotateZ(a).translate(x,y,z)
   const start=vertices.length/3,tint=new T.Color(c)
   const p=g.attributes.position,n=g.attributes.normal
   for(let j=0;j<p.count;j++){
    vertices.push(p.getX(j),p.getY(j),p.getZ(j))
    normals.push(n.getX(j),n.getY(j),n.getZ(j))
    // Soft bounce and a darker lower edge, retained in the GLB.
    const gain=.97+.105*Math.max(-1,Math.min(1,p.getY(j)))+.044*n.getY(j)
    colors.push(Math.min(1,tint.r*gain),Math.min(1,tint.g*gain),Math.min(1,tint.b*gain))
   }
   for(let j=0;j<(g.index?.count??p.count);j++)indices.push(start+(g.index?g.index.getX(j):j))
   g.dispose()
  }
  // A polished table, a light crown and an inset girdle. Each facet has
  // one normal. At bag size the original outline and inset glyph survive.
  function cutStone(c,x,y,points,depth,table){
   const t=depth*.5,faces=[]
   const layers=[[-t,.7],[-t*.12,1],[t*.17,1],[t,table]]
   const pt=(i,k)=>[points[i][0]*layers[k][1],points[i][1]*layers[k][1],layers[k][0]]
   for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length
    for(let k=0;k<3;k++){
     const a=pt(i,k),b=pt(j,k),d=pt(j,k+1),f=pt(i,k+1)
     faces.push(...a,...b,...d,...a,...d,...f)
    }
    faces.push(0,0,t,...pt(i,3),...pt(j,3),0,0,-t,...pt(j,0),...pt(i,0))
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(faces,3))
   g.computeVertexNormals()
   const base=colors.length
   part(g,c,x,y,0)
   for(let i=base;i<colors.length;i+=3){
    const side=normals[i+2],edge=side>.14&&side<.97
    const lift=edge?Math.max(0,.115-.125*normals[i]+.117*normals[i+1]):0
    const value=side<.12?.64:side>.985?.89:1.14
    for(let j=0;j<3;j++)colors[i+j]=Math.min(1,colors[i+j]*value+lift)
   }
  }
  function box(c,x,y,z,w,h,d,r=.1,a=0){
   r=Math.min(r,w*.49,h*.49,d*.49)
   const g=new T.BoxGeometry(w,h,d,9,9,9),p=g.attributes.position,n=g.attributes.normal
   const limit=new T.Vector3(w/2-r,h/2-r,d/2-r),min=limit.clone().negate()
   const v=new T.Vector3(),q=new T.Vector3()
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    // Put subdivisions on the fillets even for a very thin, wide piece.
    for(const axis of ['x','y','z']){
     const t=v[axis]/(limit[axis]+r)
     v[axis]=Math.sign(t)*(limit[axis]+r*Math.max(0,(Math.abs(t)*9-1)/8))
    }
    q.copy(v).clamp(min,limit)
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
  function soften(points,amount=.18){
   return points.flatMap((v,k)=>[-1,1].map(sign=>v.clone().lerp(points[(k+sign+points.length)%points.length],amount)))
  }
  function relief(c,x,y,z,pts,d=.09,a=0,b=.023,round=.105){
   const raw=pts.map(([u,v])=>new T.Vector2(u,v))
   const s=new T.Shape(round?soften(soften(raw,round),.22):raw)
   const g=new T.ExtrudeGeometry(s,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:3})
   part(g.translate(0,0,-d/2),c,x,y,z,a)
  }
  function burst(c,x,y,z,n,r,s,a=0){
   relief(c,x,y,z,Array.from({length:n*2},(_,i)=>[sin(i*pi/n)*(i%2?s:r),cos(i*pi/n)*(i%2?s:r)]),.106,a,.041,.13)
  }
  function heart(c,x,y,z,r){
   relief(c,x,y,z,[[0,-1],[-.93,-.03],[-.92,.47],[-.63,.77],[-.27,.75],[0,.49],[.27,.75],[.63,.77],[.92,.47],[.93,-.03]].map(p=>p.map(v=>v*r)))
  }
  function wing(c,x,y,z,s,w=1){
   for(let j=0;j<3;j++)ball(c,x+s*(.19-.035*j)*w,y-j*.11*w,z,(.31-.054*j)*w,.105*w,.1*w,s*(.52-j*.17))
  }
  function book(c,back,mark){
   const binding=id==='R07'
   box(snow,0,-.018,0,1.31,1.41,.426)
   // The covers wrap the page block, leaving the page edges visible.
   for(const s of pair){
    box(c,0,.044,s*.246,1.48,1.44,.16,.072)
    if(!binding)for(const k of pair){
     box(gold,.57,k*.604+.04,s*.324,.38,.165,.122,.058)
     box(gold,.68,k*.53+.04,s*.323,.164,.31,.124,.059)
    }
   }
   box(back,-.639,.035,0,.354,1.522,.661,.161)
   for(const s of pair)ring(binding?snow:0x56316d,-.609,s*.355,.005,.292,binding?.064:.043,pi/2)
   if(mark)relief(red,-.265,-.682,.143,[[-.142,.211],[.142,.211],[.142,-.242],[0,-.165],[-.142,-.242]],.045)
   if(mark){
    box(gold,.079,.114,.35,.842,.842,.11,.055,pi/4)
    box(back,.079,.114,.403,.631,.631,.083,.04,pi/4)
    relief(sun,.083,.125,.467,[[.08,.24],[-.083,.217],[-.206,.08],[-.217,-.09],[-.098,-.207],[.084,-.217],[.197,-.104],[.053,-.074],[-.035,.057]],.045)
   }else box(lilac,.064,.041,.371,.406,.406,.195,.087,pi/4)
  }
  function crystal(c,x,y,z,w,h,d,a=0){
   const g=new T.LatheGeometry([[0,-1],[.79,-.59],[1,.31],[0,1]].map(p=>new T.Vector2(...p)),5)
   g.scale(w,h,d)
   const faces=g.toNonIndexed()
   faces.computeVertexNormals()
   part(faces,c,x,y,z,a,0,.12)
  }
  function drop(c,x,y,z,r){
   lathe(c,x,y,z,[[0,-.97],[.43,-.9],[.78,-.68],[.98,-.33],[1,-.02],[.911,.335],[.67,.808],[.25,1.38],[0,1.62]].map(p=>p.map(v=>v*r)))
  }
  const kind=id[0],i=Number(id.slice(1))
  if(kind==='P'&&i>=1&&i<=5){
   // A roadside letter, never a bag item. The seal matches its place of origin.
   const wax=[sun,blue,leaf,fire,plum][i-1]
   box(0xe09f55,0,-.056,-.023,1.74,1.19,.23,.1)
   box(0xffebac,0,0,.016,1.77,1.19,.239,.1)
   for(const s of pair){
    tube(0xc68142,.034,[[s*.8,.445,.148],[s*.32,.074,.153],[0,-.086,.153]])
    tube(0xedb367,.024,[[s*.8,-.47,.138],[s*.29,.028,.151]])
    wing(snow,s*.94,.12,-.089,s,.92)
   }
   relief(0xfff7d4,0,0,.169,[[-.793,.518],[.793,.518],[0,-.037]],.055,0,.013,.052)
   relief(0xf7bb61,0,0,.194,[[.777,.462],[.545,.427],[.666,.26]],.044)
   // Five recognisable stamps in silhouette at handheld scale. A pale
   // embossed face and a dark edge carry the shape without relying on hue.
   ball(0x652326,0,-.136,.196,.384,.395,.061)
   ball(wax,0,-.109,.241,.356,.36,.105)
   const mark=(shape,dx=0,dy=0)=>relief(snow,dx,dy-.109,.364,shape,.063,0,.01,.121)
   if(i===1){
    for(let n=0;n<5;n++)ball(snow,.131*sin(n*pi*.4),.131*cos(n*pi*.4)-.109,.364,.099,.102,.028)
    ball(0x8c4b19,0,-.109,.39,.079,.081,.021)
   }else if(i===2){
    mark([[-.21,-.058],[-.036,.242],[-.036,-.058]])
    mark([[.017,-.058],[.017,.191],[.199,-.058]])
    mark([[-.255,-.101],[.255,-.101],[.127,-.222],[-.138,-.222]])
   }else if(i===3){
    mark([[-.24,-.031],[-.224,.098],[-.132,.192],[.008,.25],[.163,.178],[.241,.037],[.245,-.031]])
    mark([[-.074,-.077],[.088,-.077],[.128,-.208],[-.117,-.208]])
   }else if(i===4){
    mark([[-.195,-.105],[-.142,.107],[-.098,.039],[.012,.263],[.177,.067],[.208,-.063],[.149,-.19],[0,-.24],[-.116,-.223]])
    ball(0xbd4319,0,-.214,.402,.071,.091,.021)
   }else{
    mark([[-.241,-.138],[-.147,.002],[-.132,.127],[0,.231],[.127,.127],[.16,0],[.238,-.138]])
    ball(snow,0,-.306,.37,.071,.059,.031)
   }
  }
  if(kind==='W')switch(i){
   case 1:
    ball(0x58aff3,0,0,0,.829,.829,.467)
    ring(gold,0,0,0,.851,.108)
    tube(0x40e6d7,.094,Array.from({length:18},(_,j)=>{
     const x=j*.092-.782
     return [x,-.143*sin(x*3.96),.458*Math.sqrt(1-(x/.846)**2)]
    }));break
   case 2:case 3:case 4:case 18:case 28:{
    const pole=i===4||i===28,big=i===18,w=big?.285:pole?.199:.231
    const y=pole?.256:big?-.406:i===2?-.304:-.446
    drum(i===2||pole?0x285868:0x3d5277,0,(y-1)/2,0,pole?.092:.146,y+1)
    if(i!==2&&!big)drum(i===3?red:gold,0,-.944,0,pole?.116:.152,.19)
    if(i===2){
     for(const s of pair)ball(leaf,s*.251,-.112,.097,.253,.127,.117,s*.651)
     lathe(0x95cd8c,0,0,0,[[0,y],[.233,y],[.284,.109],[.261,.397],[.148,.803],[0,1]])
    }else if(pole){
     crystal(i===4?0x60b6f5:steel,0,.638,0,w,.425,.186)
     if(i===28)jewel(gold,0,.516,.152,.083,.194,.08)
    }else{
     const c=big?0x96dbed:0xfff1db
     for(const s of pair)relief(s<0?c:big?0x87c4dc:0xdfd4ca,0,0,0,[[0,y],[s*w*.89,y],[s*w,.674],[0,1]],.146,0,.009,.016)
    }
    box(gold,0,y,0,pole?.316:big?.943:.737,pole?.127:.187,.328,.087)
    if(big)for(const s of pair)wing(gold,s*.166,y+.171,.04,s)
    break
   }
   case 5:case 6:{
    const thunder=i===6
    drum(thunder?0x354861:wood,0,-.079,0,.158,1.84)
    drum(gold,0,-.903,0,.196,.207)
    if(thunder){
     for(const s of pair)part(new T.DodecahedronGeometry(.527).scale(.854,1,.97),0x7087b1,s*.527,.404,0)
     box(0x364d79,0,.404,0,.811,.809,.995,.174)
     relief(sun,0,.418,.514,[[.026,.288],[-.175,-.021],[0,-.021],[-.094,-.293],[.187,.054],[.027,.054],[.163,.288]],.061)
    }else{
     drum(0xe79644,0,.312,0,.522,1.612,pi/2)
     for(const s of pair)drum(0xf5a750,.703*s,.312,0,.556,.395,pi/2)
     drum(gold,0,.312,.549,.34,.099,0,pi/2)
     tube(0xde5d37,.055,Array.from({length:26},(_,j)=>[sin(j*.356)*j*.011,.312+cos(j*.356)*j*.011,.625]))
    }
    break
   }
   case 7:case 31:{
    const c=i===7?0x5cc2ad:0x507ba5
    drum(i===7?sea:0x314672,0,0,0,.171,1.617);drum(gold,0,-.728,0,.18,.198)
    tube(snow,.049,[[-.901,.341,-.071],[0,.693,-.088],[.901,.341,-.071]])
    for(const s of pair){
     relief(c,0,0,0,[[.116,.262],[.524,.196],[.731,.223],[.953,.415],[.977,.21],[.834,-.014],[.555,-.128],[.417,-.035],[.126,-.042]].map(([x,y])=>[x*s,y]),.181,0,.051,.18)
     if(i===31)wing(0x6594bd,.417*s,-.004,.063,s,1.076)
    }
    if(i===7)box(snow,0,.189,.141,.453,.733,.281,.134)
    else box(0x364a75,0,.194,.156,.619,.619,.321,.081,pi/4)
    jewel(i===7?ice:sun,0,.192,.281,.182,i===7?.276:.186,.147);break
   }
   case 8:
    drum(0x326065,0,-.354,0,.137,1.39);drum(gold,0,-.966,0,.158,.187)
    for(let s=-1;s<=1;s++){
     if(s)tube(gold,.119,[[0,.139],[s*.364,.089],[s*.544,.233],[s*.544,.395]])
     else drum(gold,0,.207,0,.163,.603)
     crystal(ice,.547*s,s?.568:.711,0,.24,s?.354:.463,.223)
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
    box(bear?0x394d73:plum,0,-.575,0,1.26,.45,.84,.18)
    for(let j=-1;j<=1;j++){
     if(!bear)box(red,j*.47,.55-Math.abs(j)*.082,0,.51,.69,.8,.23,-j*.19)
     if(!bear)box(gold,j*.46,.54-Math.abs(j)*.082,.4,.423,.54,.22,.109,-j*.19)
    }
    if(bear){
     ball(red,0,.211,0,.754,.766,.518)
     ball(snow,0,.102,.518,.277,.194,.088)
     for(let j=-1;j<=1;j++)ball(snow,j*.28,.49-Math.abs(j)*.096,.469,.121,.136,.081)
    }
    else jewel(gold,0,-.57,.46,.203,.21,.099)
    break
   }
   case 12:
    drum(red,0,0,0,.79,1.27)
    for(const s of pair)drum(snow,0,s*.59,0,.866,.248)
    for(let j=0;j<5;j++)for(const s of pair){
     const a=j*2*pi/5,b=a+s*2*pi/5
     tube(snow,.083,[[.81*cos(a),-.496,.81*sin(a)],[.84*cos((a+b)/2),0,.84*sin((a+b)/2)],[.81*cos(b),.496,.81*sin(b)]])
    }
    for(const s of pair){drum(snow,0,-.64+s*.08,.804,.074,1.33,pi/2);ball(red,s*.69,-.64+s*.08,.804,.203)}break
   case 13:
    for(const s of pair)relief(leaf,0,0,0,[[.034,-.148],[-.329,-.088],[-.572,.146],[-.724,.488],[-.943,.661],[-.561,.709],[-.208,.608],[.037,.312]],.189,s<0?pi:0,.057,.255)
    box(0x00a37b,0,0,.063,.491,.49,.49,.124,pi/4);break
   case 21:
    drum(0x275d58,0,-.198,0,.173,1.605);drum(gold,0,-.915,0,.198,.231)
    for(const s of pair){
     const pts=[[-.689,-.391],[-.581,.078],[-.273,.292],[.334,.244],[.738,.481],[.623,.083],[.293,-.191],[-.336,-.114]]
     relief(0x74cfb5,.172*s,.174+s*.331,.072,pts,.207,0,.049,.251)
    }break
   case 14:case 27:{
    const x=i===14?-.43:0
    drum(wood,x,-.036,0,.157,1.946)
    for(const s of i===14?[1]:pair){
     const mirror=pts=>pts.map(([u,v])=>[u*s,v])
     if(i===27)relief(gold,0,.327,0,mirror([[.508,.611],[.791,.452],[.937,.043],[.854,-.346],[.586,-.541],[.365,-.247],[.369,.241]]),.176,0,.045,.192)
     relief(i===27?0xe24b30:0xf15a4c,x,.358,0,mirror([[-.12,-.176],[.318,-.212],[.581,-.474],[.759,-.237],[.821,.043],[.725,.339],[.574,.553],[.336,.213],[-.12,.206]]),.286,0,.047,.18)
    }
    if(i===27){
     drum(gold,0,-.903,0,.214,.207);drum(gold,0,-.154,0,.187,.133)
     box(red,0,.343,.098,.521,.506,.236,.078,pi/4);jewel(gold,0,.353,.255,.2,.267,.14)
    }break
   }
   case 15:case 32:{
    drum(plum,-.607,-.21,0,.128,1.55)
    for(const y of [-.916,.005])drum(gold,-.607,y,0,.182,.18)
    const arc=(x,y,r,a,b)=>Array.from({length:22},(_,j)=>[x+r*cos(a+j*(b-a)/21),y+r*sin(a+j*(b-a)/21)])
    const blade=arc(.016,.207,.764,3.36,.013).concat(arc(.115,-.075,.718,.396,3.017))
    relief(i===15?0x9559ad:plum,0,0,0,blade,.197,0,.025,.088)
    const edge=arc(.091,-.074,.754,2.972,.399).concat(arc(.136,-.225,.744,.608,2.846))
    relief(0xe4dada,0,0,0,edge,.108,0,.016)
    if(i===32)box(gold,-.59,.329,.129,.2,.2,.136,.042,pi/4)
    break
   }
   case 16:
    drum(red,-.4,-.23,0,.119,1.58)
    for(const y of [-.92,.44])drum(gold,-.4,y,0,.158,.2)
    tube(gold,.099,[[-.4,.47],[-.21,.87],[.16,.92],[.39,.69],[.39,.49]])
    ball(gold,0,.924,0,.147);lathe(0x84c77c,.39,0,0,[[0,-.12],[.44,-.12],[.46,-.05],[.34,.06],[.27,.39],[.16,.51],[0,.53]])
    ball(0x6bae67,.39,-.15,0,.143);break
   case 17:
    for(let j=0;j<4;j++)relief(j%2?fire:gold,0,0,0,[[-.269,.182],[-.282,.534],[0,1],[.282,.534],[.269,.182]],.23,j*pi/2,.043,.16)
    ball(red,0,0,0,.341);ring(sun,0,0,.18,.314,.066);break
   case 19:case 25:case 26:case 30:{
    const c=i===19?mint:i===26?gold:0xffcf68
    tube(i===30?fire:i===26?0x86b13a:oak,i===25?.067:.119,[[.082,-.839],[-.237,-.519],[-.362,0],[-.237,.519],[.082,.839]])
    for(const s of pair){
     drum(gold,.047,.789*s,0,.149,.163,-s*.64)
     if(i===25)for(let j=0;j<3;j++)ball(c,.297-j*.03,(.913-.086*j)*s,0,.227-.034*j,.079,.097,s*(.473-j*.325))
     else {
      ball(c,.346,s*.923,0,.358,.152,.147,s*.456)
      if(i!==26)ball(c,.293,s*.77,.023,.27,.1,.12,s*.129)
     }
    }
    if(i===26){
     box(gold,-.349,0,.036,.416,.416,.264,.092,pi/4)
     box(0x009b74,-.349,0,.161,.26,.26,.146,.071,pi/4)
    }
    break
   }
   case 20:
    drum(plum,0,-.52,0,.153,1.05);drum(gold,0,-.94,0,.18,.145)
    tube(plum,.131,[[-.582,.62],[-.53,.03],[0,-.1],[.53,.03],[.582,.62]])
    for(const s of pair)ball(lilac,s*.582,.62,0,.293);break
   case 22:
    drum(wood,-.052,-.547,0,.174,.864);drum(gold,-.052,-.932,0,.213,.169)
    for(const s of pair)relief(s>0?fire:gold,0,.067,0,[[-.905,.021],[-.114,.861],[-.176,.404],[.243,.354],[-.474,-.401],[-.383,.022]],.215,s<0?pi:0,.046)
    drum(red,0,.042,.094,.247,.245,0,pi/2);ball(gold,0,.042,.237,.129);break
   case 23:
    for(let j=-2;j<=2;j++)ring(j%2?fire:red,j*.269,-j*.269,0,.332,.121,0,j%2?.885:-.691,pi/4)
    break
   case 24:
    lathe(0x314f8a,0,0,0,[[.498,-.062],[.962,-.062],[.962,.062],[.498,.062],[.498,-.062]],0,pi/2)
    for(const r of [.51,.943])ring(gold,0,0,0,r,.076)
    for(const s of pair){box(mint,0,.732*s,.082,.27,.27,.212,.063,pi/4);box(lilac,.732*s,0,.082,.275,.275,.211,.067,pi/4)}
    break
  }
  if(kind==='A')switch(i){
   case 1:{
    lathe(snow,0,0,0,[[0,-.75],[.67,-.75],[.71,-.704],[.69,-.1],[.65,.13],[.54,.32],[.39,.46],[.23,.54],[0,.57]])
    for(const s of pair)drum(snow,s*.695,-.16,0,.174,.172,pi/2)
    // Two swept, tapered feathers arch from the crown toward the back.
    for(const s of pair){
     const curve=new T.CatmullRomCurve3([[0,.476,.04],[.045*s,.798,-.021],[.137*s,.971,-.237],[.182*s,.954,-.486],[.209*s,.821,-.629]].map(v=>new T.Vector3(...v)))
     const g=new T.TubeGeometry(curve,22,.18,16),p=g.attributes.position
     for(let j=0;j<p.count;j++){
      const t=Math.floor(j/17)/22,origin=curve.getPointAt(t)
      const v=new T.Vector3().fromBufferAttribute(p,j).sub(origin)
      v.multiplyScalar(Math.sqrt(Math.max(0,1-t**6))*(.74+.37*sin(pi*t))).add(origin)
      v.x+=.231*t;v.y-=.102*t*s
      p.setXYZ(j,v.x,v.y,v.z)
     }
     g.computeVertexNormals();part(g,s===1?red:0xd92e3b)
    }
    const slot=new T.BoxGeometry(1.016,.178,.045,28,3,1),p=slot.attributes.position
    for(let j=0;j<p.count;j++){
     const x=p.getX(j),y=p.getY(j)
     p.setXYZ(j,x,y-.105+.124*x*x,p.getZ(j)+Math.sqrt(.694**2-x*x))
    }
    slot.computeVertexNormals();part(slot,ink)
    relief(ink,0,0,.696,[[-.114,-.097],[-.069,-.739],[.069,-.739],[.114,-.097]],.036,0,.006,.018);break
   }
   case 2:case 4:case 7:{
    const hood=i===2,c=hood?0x96b64a:i===4?plum:red
    const profile=hood?[[.891,-.77],[.739,-.653],[.712,-.471],[.878,-.221],[.935,.004],[.904,.244],[.769,.524],[.546,.72],[.291,.836],[0,.883]]:
      [[.967,-.85],[.927,-.719],[.63,.139],[.501,.63],[.438,.79]]
    const path=profile.concat(profile.slice().reverse().map(([r,h])=>[Math.max(0,r-.098),h-.04]),[profile[0]])
    const gap=hood?1.012:.354
    const cloth=new T.LatheGeometry(path.map(p=>new T.Vector2(...p)),48,gap,2*pi-2*gap)
    function fold(v){
     const [x,y,z]=v
     if(hood)return [x,y-.248*Math.max(0,z)*Math.max(0,y+.39),z-.653*Math.max(0,y)**2]
     return [x+(i===7?.206*(.5-y)**2:0),y+(i===7?-.112*x:0),z*.762]
    }
    const attr=cloth.attributes.position
    for(let j=0;j<attr.count;j++)attr.setXYZ(j,...fold([attr.getX(j),attr.getY(j),attr.getZ(j)]))
    cloth.computeVertexNormals();part(cloth,c)
    for(const s of pair){
     tube(i===4?gold:c,i===4?.091:.056,profile.map(([r,h])=>fold([s*(r-.039)*sin(gap),h,(r-.039)*cos(gap)])))
     if(!hood){
      if(i===4)drum(plum,.753*s,.027,0,.259,1.023,.569*s)
      relief(c,0,.482,.38,[[.016,.053],[.381,.329],[.628,.266],[.873,-.106],[.494,-.221],[.129,-.138]].map(([x,y])=>[x*s,y]),.149,0,.066,.184)
     }
    }
    if(hood){
     // A soft trailing point behind the hood, with a recessed lining.
     ball(c,0,.498,-.946,.434,.338,.362)
     ball(c,0,.32,-1.172,.201,.284,.217)
     const lining=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(Math.max(0,r-.131),y-.041)).reverse(),36,1.105,2*pi-2.21)
     const points=lining.attributes.position
     for(let k=0;k<points.count;k++)points.setXYZ(k,...fold([points.getX(k),points.getY(k),points.getZ(k)]))
     lining.computeVertexNormals()
     part(lining,0x496037)
    }else{
     lathe(c,0,.674,0,[[.419,-.161],[.549,-.124],[.543,.086],[.482,.146],[.407,.118],[.419,-.161]])
     ball(gold,0,.489,.557,.186,.186,.114)
    }
    break
   }
   case 3:
    lathe(blue,0,0,0,[[0,-.78],[.817,-.78],[.691,-.24],[.814,.476],[.722,.69],[.398,.83],[.34,.7],[.34,0],[0,0]])
    for(let j=0;j<3;j++)for(let k=0;k<14;k++){
     const a=(k+j%2*.5)*pi/7,r=.836-.035*j
     const plate=new T.SphereGeometry(1,16,10).scale(.196,.189,.058)
     part(plate.rotateY(a),j===0?0x5486c7:j===1?0x4f7cba:0x4674b5,r*sin(a),.452-j*.232,r*cos(a))
    }
    for(const s of pair){ring(gold,s*.826,.458,0,.337,.084,0,pi/2);drum(ink,s*.791,.458,0,.284,.075,0,pi/2)}
    ball(steel,-.715,.632,0,.514,.257,.513,.7);drum(steel,-.715,.612,0,.523,.145,.7)
    ring(gold,0,.79,0,.457,.087,pi/2+.27);ring(gold,0,-.735,0,.785,.092,pi/2)
    drum(red,0,-.413,0,.799,.227);box(gold,0,-.41,.8,.411,.313,.11)
    box(wood,0,-.41,.865,.231,.138,.052);break
   case 5:
    drum(wood,-.211,.023,0,.477,1.41);ball(wood,.222,-.434,0,.667,.413,.467)
    drum(gold,-.21,-.675,0,.501,.271)
    part(new T.CylinderGeometry(1,1,.257,32).scale(.687,1,.488),gold,.233,-.683,0)
    lathe(gold,-.211,.63,0,[[.373,-.171],[.519,-.174],[.563,-.109],[.561,.109],[.528,.167],[.392,.165],[.373,.138],[.373,-.171]])
    for(const s of pair)wing(snow,-.227,.385,.444*s,-1,1.41);break
   case 6:
    for(const s of pair){
     ball(snow,.522*s,.11,0,.395,.464,.334,-s*.16)
     ball(snow,.852*s,.058,.125,.189,.313,.182,-.61*s)
     drum(0x5986bd,.53*s,-.313,0,.362,.271,-s*.097)
    }break
   case 8:
    lathe(sea,0,0,0,[[.488,-.787],[.579,-.787],[.599,.79],[.488,.79],[.488,-.787]])
    for(const s of pair)ring(gold,0,s*.727,0,.554,.137,pi/2)
    tube(gold,.093,Array.from({length:27},(_,j)=>[.594*sin(j*pi/13),-.105*sin(j*pi/13),.594*cos(j*pi/13)]))
    for(const s of pair)ball(0xabc349,.277*s,.319*s,.537,.303,.133,.115,.79)
    break
  }
  if(kind==='H')switch(i){
   case 1:
    for(let j=0;j<6;j++){
     const a=j*pi/3
     ball(j%2?0xffaf17:0xffcf22,.585*sin(a),.585*cos(a),0,.249,.392,.19,-a)
    }
    ball(oak,0,0,.159,.455,.455,.219)
    for(let j=-1;j<2;j++)for(const k of pair)ball(0xffd330,j*.191,k*(.181-.085*Math.abs(j)),.364,.083)
    break
   case 2:
    for(const k of pair){
     ball(ice,k*.392,-.42,0,.453,.19,.234,k*.45)
     wing(0xffcf83,k*.327,.166,0,k,.897)
    }
    ball(sea,0,-.066,0,.56,.591,.298)
    ring(gold,0,-.066,.129,.536,.101)
    ball(0xc3f6ff,0,-.046,.26,.418,.418,.399)
    ball(0xffffff,-.114,.139,.597,.077)
    break
   case 3:
    drum(0xfbe885,0,-.262,0,.438,.963)
    for(const k of pair)drum(oak,0,k*.425-.252,0,.522,.148)
    for(let j=0;j<5;j++)drum(wood,.448*sin(j*pi*.4),-.252,.448*cos(j*pi*.4),.047,.842)
    ball(plum,0,.321,0,.641,.521,.641)
    for(let j=0;j<7;j++)ball(snow,.521*sin(j*pi*2/7),.535,.521*cos(j*pi*2/7),.109)
    ring(gold,0,.872,0,.136,.065)
    break
   case 4:
    box(ice,0,0,-.087,1.87,1.243,.325,.185)
    box(snow,0,0,.063,1.766,1.18,.209,.124)
    for(const s of pair){
     tube(0xff9442,.06,[[s*.834,.459,.183],[0,-.16,.183]])
     tube(0xf8c17a,.03,[[s*.777,-.489,.181],[s*.265,.03,.181]])
    }
    drum(red,0,-.036,.242,.33,.146,0,pi/2)
    heart(0xffbe4b,0,-.047,.342,.169)
    break
   case 5:
    for(const k of pair)wing(0xffedae,k*.49,.137,0,k,.98)
    ring(wood,0,.61,0,.197,.071)
    lathe(gold,0,0,0,[[0,-.422],[.58,-.422],[.63,-.354],[.62,-.247],[.498,-.127],[.445,.208],[.382,.391],[.27,.482],[0,.54]])
    ring(oak,0,-.218,0,.535,.045,pi/2)
    ball(oak,0,-.473,0,.156)
    burst(0xfffbdc,0,.123,.436,4,.23,.103)
    break
  }
  if(kind==='R')switch(i){
   case 1:case 2:{
    const c=i===1?gold:steel
    ring(c,0,-.219,0,.704,.166,.524)
    if(i===1){
     box(c,0,.473,.337,.854,.854,.399,.182,pi/4)
     crystal(red,0,.584,.532,.447,.451,.311)
    }else{
     drop(c,0,.469,.29,.47)
     drop(0x4ca9ed,0,.477,.489,.375)
    }
    break
   }
   case 3:
    for(const s of pair)for(let j=0;j<3;j++)ring(gold,s*(.123+j*.136),.446+j*.179,0,.127,.046,0,j%2?.803:-.313,s*.54)
    drum(gold,0,.326,0,.133,.371)
    crystal(0xff991e,0,-.396,0,.584,.791,.422)
    break
   case 4:
    for(let j=0;j<4;j++){
     const a=pi/4+j*pi/2
     for(const s of pair)ball(j%2?0x39a991:0x89cb63,.543*sin(a)+s*.159*cos(a),.543*cos(a)-s*.159*sin(a),0,.317,.47,.186,-a-s*.239)
    }
    ball(sun,0,0,.148,.274);break
   case 5:
    for(const s of pair){
     ring(gold,s*.48,.498,0,.257,.107)
     drum(gold,s*.48,.117,0,.103,.254)
     drop(0x34b8cf,s*.48,-.486,0,.348)
    }break
   case 6:
    ring(gold,0,.914,0,.226,.064);drum(oak,0,.676,0,.142,.21)
    drum(gold,0,-.121,0,.809,.401,0,pi/2);drum(snow,0,-.121,.201,.666,.065,0,pi/2)
    for(let j=0;j<12;j++)ball(gold,.542*sin(pi*j/6),-.121+.542*cos(pi*j/6),.242,.05)
    for(const s of pair)tube(0x354c73,.063,[[0,-.121,.255],[s*.315,s>0?.246:.026,.255]])
    ball(gold,0,-.121,.295,.112);break
   case 7:book(0x9561a1,plum,true);break
  }
  if(kind==='C')switch(i){
   case 1:case 2:{
    drum(wood,0,.857,0,.31,.287);drum(i===1?red:gold,0,.663,0,.438,.197)
    // Shared wave seam on a single lathed surface, including the back.
    const profile=[[0,-.85],[.371,-.85],[.538,-.797],[.682,-.691],[.781,-.55],[.833,-.324],[.832,-.151],[.829,-.145],[.793,-.012],[.767,.044],[.676,.163],[.499,.307],[.367,.413],[.325,.525],[.331,.66],[0,.66]]
    const surface=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),48)
    const p=surface.attributes.position,offset=colors.length
    if(i===2){
     for(let j=0;j<p.count;j++){
      const row=j%profile.length
      if(row===6||row===7)p.setY(j,p.getY(j)-.069*sin(5*p.getX(j)))
     }
     surface.computeVertexNormals()
    }
    part(surface,i===1?red:0x89d4ff)
    if(i===1)heart(snow,0,-.217,.79,.323)
    else{
     const liquid=new T.Color(0x139aff)
     for(let j=0;j<p.count;j++)if(j%profile.length<=6)liquid.toArray(colors,offset+j*3)
     ball(0xbbefff,-.379,.059,.644,.105,.058,.03,.65)
    }
    break
   }
   case 3:
    ball(0xf09b31,0,0,0,1,.689,.697)
    for(let j=-1;j<=1;j++){
     const x=j*.431
     tube(0xffdb87,.098,Array.from({length:15},(_,k)=>{
      const a=-.61+k*.171,u=x+.246*sin(a)
      return [u,.681*sin(a)*Math.sqrt(1-u*u),.681*cos(a)*Math.sqrt(1-u*u)]
     }))
    }break
   case 4:
    ball(0x53c585,0,0,0,.536)
    for(const s of pair)for(let j=-1;j<=1;j++)ball(0x67d98d,.683*s,j*.179,0,.26,.141,.185,j*s*.597)
    part(new T.SphereGeometry(.543,32,7,0,pi*2,1.262,.617),0xb2ffc1,0,0,0,.612)
    break
   case 5:
    relief(0xffad1a,0,0,0,[[-.654,-.57],[-.584,.031],[-.268,.458],[-.179,.319],[-.047,.596],[.673,.936],[.581,.279],[.319,.139],[.428,.095],[.276,-.172],[-.276,-.544]],.122,0,.068,.158)
    relief(fire,0,0,.069,[[-.566,-.479],[-.192,.277],[-.037,.641],[.682,.922],[.566,.389],[.246,.083]],.071,0,.043,.178)
    tube(red,.058,[[-.788,-.889,.103],[-.297,-.309,.137],[.428,.598,.161]]);break
   case 6:
    relief(0xffc45a,0,0,0,[[-1,-.546],[1,-.546],[1,-.203],[.843,-.153],[.781,0],[.844,.152],[1,.203],[1,.546],[-1,.546],[-1,.203],[-.844,.152],[-.781,0],[-.843,-.153],[-1,-.203]],.084,0,.031,.083)
    burst(0xd52720,0,0,.125,8,.461,.342)
    drum(red,0,0,.195,.332,.138,0,pi/2);ring(0xc92b32,0,0,.256,.294,.046);break
   case 7:
    ring(gold,.426,.426,0,.373,.151);tube(gold,.138,[[.141,.141],[-.845,-.845]])
    for(let j=0;j<2;j++)box(gold,-.47+j*.282,-.805+j*.282,0,.231,.55,.238,.075,.785)
    break
  }
  if(kind==='M')switch(i){
   case 1:
    lathe(wood,0,0,0,[[0,-.799],[.534,-.799],[.723,-.709],[.794,-.549],[.782,-.286],[.621,.049],[.451,.321],[.695,.592],[.734,.724],[.623,.756],[.453,.473],[0,.328]])
    ring(gold,0,.282,0,.502,.093,pi/2);ball(gold,0,.283,.54,.209,.209,.143)
    for(let j=-1;j<=1;j++)part(new T.IcosahedronGeometry(.244,0),j?lilac:0xd089e4,j*.297,j?.593:.729,0)
    break
   case 2:
    for(let j=-1;j<=1;j++)crystal([red,sun,0x509fff][j+1],j*.406,j?-.13:.093,0,.326,j?.754:.961,.366,-j*.397)
    for(let j=-1;j<=1;j++)ball(0xb280c2,j*.367,-.731,0,.347,j?.19:.351,.38)
    break
   case 3:
    ball(0x7aba15,-.319,.135,0,.431,.831,.279,.747)
    ball(0x81ba1a,.359,-.162,.187,.379,.846,.289,-.899)
    drop(0x55c4ef,-.043,.071,.312,.368)
    tube(0x78aa16,.072,[[-.431,-.697,.29],[.157,-.379,.472],[.688,.013,.424],[.931,.356,.178]]);break
   case 4:
    drum(wood,0,0,0,.512,1.42)
    for(const s of pair)drum(oak,0,s*.679,0,.708,.201)
    drum(wood,0,.773,0,.217,.047)
    for(let j=-3;j<=3;j++)ring(sun,0,j*.145,0,.526,.089,pi/2)
    tube(sun,.081,[[0,.165,.583],[.624,-.16,.271],[1,-.431,0],[1.16,-.253,0]])
    break
  }
  if(ItemReliefs[id]){
   const [rows,motifs]=ItemReliefs[id],gem=kind==='G',trim=kind==='T'
   // Midtones sampled from the corresponding art, before studio lighting.
   const palette={
    G:[0xe64032,0xf66c1c,0x2ea6a3,0x9057a9,0x3aa37a,0xe3423e,0x3d507c,0x61a144,0xa0bc36,0x4b4a90,0x358bb0,0x65abdf,0x2b75a0,0xf69b1d,0x3e9a93,0xf1622c,0xf8901b,0xe54845,0x9e50b5,0x5a48a4,0x4f6fd7,0x398370,0x7da642,0x37a69c,0xa24485,0x6a5492,0xd84878],
    S:[0x3aa973,0x4554a7,0xe44d46,0x20aa9c,0xf98b18,0x8952ab,0xea5d81,0x8bb63b,0x396ec4,0xe84844,0x59b3d7,0x7a4aa9],
    T:[0x249baa,0xb03f7e,0x1f62a2,0xe8592d,0x249767,0x91b743,0xdb4552,0xc57b20,0x2597b1,0x884aa4,0x484f9f,0x304986]
   }
   const tint=palette[kind][i-1],w=rows[0].length,h=rows.length
   const unit=2/Math.max(w,h),depth=gem?unit*.714:trim?.443:.648
   if(gem){
    const a=.49*unit,b=.298*unit
    const crown=[[-b,-a],[b,-a],[a,-b],[a,b],[b,a],[-b,a],[-a,b],[-a,-b]]
    rows.forEach((row,y)=>[...row].forEach((v,x)=>{
     if(v==='1'&&!(id==='G01'&&!y))cutStone(tint,(x-(w-1)*.5)*unit,((h-1)*.5-y)*unit,crown,depth,.794)
    }))
   }else{
    const octagon=r=>Array.from({length:8},(_,j)=>[r*cos(pi*(j+.5)/4),r*sin(pi*(j+.5)/4)])
    if(trim){
     relief(gold,0,0,0,octagon(.989),depth-.124,0,.062,.021)
     for(const s of pair)relief(tint,0,0,s*.216,octagon(.87),.042,0,.032,.027)
    }else cutStone(tint,0,0,octagon(1.063),depth,.782)
   }
   const face=depth/2+(trim?.047:0)
   if(id==='G01'){
    relief(sun,0,.43,0,[[-.373,-.384],[-.483,-.135],[-.394,.132],[-.22,.278],[-.243,.038],[.049,.312],[.006,.603],[.242,.462],[.355,.154],[.306,-.043],[.443,.108],[.397,-.213],[.198,-.397]],.291,0,.071)
    box(sun,0,-.5,face,.39,.39,.148,.073,pi/4)
   }else if(id==='G20'){
    for(const k of pair)tube(k===1?sun:snow,.114,Array.from({length:18},(_,j)=>{
     const a=j*.176,r=.307-j*.011
     return [.48+k*r*cos(a),-.5+k*r*sin(a),face+.045]
    }))
   }else if(id==='S02')for(const s of pair)ring(snow,s*.203,s*.203,face+.038,.316,.098,0,s*.18)
   else for(const [edge,...holes] of motifs){
    function points(arr){
     const pts=[]
     for(let j=0;j<arr.length;j+=2)pts.push(new T.Vector2(arr[j]*w*unit/1000,arr[j+1]*h*unit/1000))
     return pts
    }
    const outline=new T.Shape(soften(points(edge),.213))
    outline.holes=holes.map(p=>new T.Path(soften(points(p))))
    const accent=(id==='S12'&&Math.max(...edge)<165&&Math.min(...edge)>-165)
    const color=id==='S09'?0xf3f0f0:accent||gem&&[2,4,6,10,13,16,18,25].includes(i)?sun:snow
    const bevel=holes.length?.014:.022
    const raised=new T.ExtrudeGeometry(outline,{depth:.096,bevelSegments:4,bevelSize:bevel,bevelThickness:.048})
    // Darken the foot of each relief to suggest contact with its enamel seat.
    const start=colors.length
    part(raised,color,0,0,face-.04)
    for(let j=start;j<colors.length;j+=3){
     const light=.51+.49*Math.min(1,Math.max(0,(vertices[j+2]-face)/.055))
     for(let k=0;k<3;k++)colors[j+k]*=light
    }
   }
   if(id==='G06')ball(sun,.354,-.327,face+.069,.357,.387,.132,.61)
   if(id==='S06')for(const k of pair)box(snow,0,k*.451,face+.089,.809,.103,.064,.029)
   if(id==='S09')relief(steel,0,0,face+.071,[[0,-.601],[.387,-.258],[.534,.108],[.539,.309],[0,.584]],.019,0,.012,.024)
   if(id==='G22')relief(sun,.63,.095,face+.097,[[-.146,.107],[.152,.081],[-.024,-.176]],.045,.32)
   if(id==='G26')ball(snow,.49,-.627,face+.081,.344,.139,.109,.074)
   if(id==='G02')ball(0xe34426,-.271,.214,face+.045,.292,.285,.132,-.48)
   if(id==='G10')relief(ink,0,.294,face,[[0,-.29],[.041,-.29],[.041,-.049],[.393,.047],[.393,.104],[0,.043],[-.393,.104],[-.393,.047],[-.041,-.049],[-.041,-.29]],.07)
   if(id==='G18')ball(gold,.238,-.249,face+.088,.176,.176,.092)
  }
  if(!vertices.length)throw Error('Missing item geometry '+id)
  const mesh=new T.BufferGeometry()
  for(const [key,data] of [['position',vertices],['normal',normals],['color',colors]])
   mesh.setAttribute(key,new T.Float32BufferAttribute(data,3))
  mesh.setIndex(indices)
  mesh.center()
  // Match front elevation to the trimmed originals, independent of the grid.
  const aspects={
   P:[2.16,2.16,2.16,2.16,2.16],
   W:[.99,.46,.41,.26,.96,1.08,1.18,.76,.95,.93,.98,.93,1.15,.52,.87,.62,1,.61,.61,.92,.95,.97,1,.99,.51,.72,.99,.22,.85,.53,1.06,.76,.93],
   A:[.85,.99,.99,1.05,1.07,1.6,1.06,.82],R:[.92,.89,.59,1.01,1.02,.8,.9],H:[1,1.15,.71,1.52,1.26],
   C:[.83,.8,1.38,1.72,1.09,1.62,.94],M:[.88,1.03,1.2,1.17],
   G:[.51,.9,2.18,1.66,1.34,1.03,.97,1.03,1.3,.6,1.51,.98,.91,1.37,.41,.97,2.24,.99,.99,1,1.02,2.27,1.09,1.3,1.01,1.01,1.02]
  }
  const size=mesh.boundingBox.getSize(new T.Vector3())
  const ratio=(aspects[kind]?.[i-1]||1)*size.y/size.x
  mesh.scale(Math.sqrt(ratio),1/Math.sqrt(ratio),1)
  mesh.computeBoundingSphere()
  const scale=1/mesh.boundingSphere.radius
  mesh.scale(scale,scale,scale)
  return mesh
 }
 function geometry(id){
  if(!cache.has(id))cache.set(id,sculpt(id))
  return cache.get(id)
 }
 const material=id=>/^[GST]/.test(id)?stone:clay
 function create(id){
  const m=new T.Mesh(geometry(id),material(id))
  m.name=id
  return m
 }
 function studio(){
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xfffaf5,0xffd5c4,1.4))
  for(const [x,y,z,c,k] of [[-4,6,5,0xfff5ed,2.45],[2,4,-4,0xffeddb,2.35],[4,1,3,0xc3ebff,.89]]){
   const l=new T.DirectionalLight(c,k)
   l.position.set(x,y,z);scene.add(l)
  }
  return scene
 }
 return {create,geometry,material,studio,retire(){for(const g of cache.values())g.dispose();clay.dispose();stone.dispose()}}
})()
