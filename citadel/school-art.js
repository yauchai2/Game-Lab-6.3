'use strict'
// School cues share the spell batch, material and depth buffer. The hit
// dispatcher supplies the clipped endpoints. No renderer rolls, moves,
// touches a cooldown, or predicts that a delayed attack will connect.
const SchoolArt=(()=>{
 const {sin,cos,atan2,PI}=Math
 const aqua=0x43d8e0,ivory=0xfff7c9,ember=0xff6531,pine=0x135668
 function active(b,a){
  const {foot,floor,offset,screen,stroke,crescent,facet,quad}=b
  const fade=b.danger?.64:.95,t=b.quiet?0:elapsedFight
  b.rewind()
  if(a.id==='knight4'&&(a.wall||a.still)){
   const p=foot(hero,.23),n=a.wall?3:Math.min(2,a.still)
   for(let j=0;j<n;j++){
    const arc=j*TAU/3+PI*.5
    crescent(p,arc,1.81,1.15,.18,.04,.06,pine,0x9df5ff,fade,9,.16)
    if(a.wall)facet(offset(p,arc+.91,1.13),offset(p,arc+.91,1.09,.42),.126,0x488ccd,ivory,fade)
   }
  }else if(a.id==='warrior2'&&a.combo&&elapsedFight<a.ready){
   // A quicker beat as the fifth blow approaches. No number or new meter.
   const p=foot(hero,.49),beat=b.quiet?.65:.5+.5*sin(t*(6+2.3*a.combo))
   for(let j=0;j<a.combo;j++){
    const angle=1.57+(j-(a.combo-1)*.5)*.42
    const q=offset(p,angle,.96)
    facet(q,offset(q,angle+.9,.15,.23+beat*.23),.084,0xc32e13,0xffe594,fade)
   }
  }else if(a.id==='assassin3'&&a.anchor){
   const line=b.v().subVectors(foot(hero),foot(a.anchor)),distance=line.length()
   // A long-lived anchor may be on the other side of the room. Show
   // only short tapering ends until an actual strike spans the gap.
   if(distance<.52)return
   const p=foot(a.anchor,.125),q=foot(hero,.125)
   const share=Math.min(.5,2.38/distance)
   for(const side of [0,1]){
    stroke(9,u=>{
     const v=b.v().lerpVectors(side?p:q,side?q:p,share*u)
     v.w=1-u*u;v.y+=.079*sin(u*PI)
     return v
    },.064,0x513178,fade,0xdbacf6)
   }
  }else if(['warrior3','assassin4','ranger2'].includes(a.id)){
   for(const m of mobs){
    if(m.hp<=0||m.crystal)continue
    b.rewind()
    if(a.id==='ranger2'){
     if(!(m.venom>elapsedFight))continue
     const o=foot(m,1.13)
     for(let j=0;j<(b.busy?1:2);j++){
      const v=b.quiet?.37:(t*1.47+j*.46)%1
      const p=screen(o,.21+j*.4,.5+v*.46)
      quad(p,.104,.116,v,0x76a12b,fade,.98,5)
      quad(screen(p,1.79,.037),.043,.042,0,ivory,fade,.86,5)
     }
    }else{
     const wound=a.id==='warrior3',n=wound?m.wound:m.toxic
     if(!n)continue
     const o=foot(m,.9)
     for(let j=0;j<Math.min(n,3);j++){
      const p=screen(o,wound?-.63+j*.39:TAU*j/3+.3,.69)
      if(wound)facet(screen(p,1.06,-.24),screen(p,1.06,.23),.086,0x770d32,0xff8373,fade)
      else facet(p,screen(o,TAU*j/3+.3,.28),.111,0x89288d,0xdef482,fade)
     }
    }
   }
  }
 }
 function line(b,f,t){
  const {foot,offset,screen,stroke,crescent,facet,quad}=b
  const o=foot(f,.88,f.lift),p=foot({x:f.tx,y:f.ty},.91,f.targetLift)
  const a=atan2(p.z-o.z,p.x-o.x),back=f.beat===-1
  const u=b.quiet?.76:Math.min(1,t*1.45)
  const k=(1-b.soft((t-.33)/.67))*(b.busy?.78:.96)
  const at=x=>b.v().lerpVectors(o,p,x)
  const trail=(from,to,thick,c,edge,fade=1)=>stroke(3,v=>{
   const q=at(from+v*(to-from));q.w=.25+v*.75;return q
  },thick,c,k*fade,edge)
  const head=at(u)
  switch(f.motif){
   case 'knight1':{
    trail(0,u,.063,0x1873a1,ivory,.67)
    const turn=b.quiet?.14:t*TAU*1.24
    const edge=x=>screen(head,x,.42)
    for(let i=0;i<8;i++){
     const x=turn+i*PI/4,y=x+PI/4
     b.patch(head,edge(x),head,edge(y),0x244e88,i%2?0x73bae6:0x4e8fc5,k)
    }
    stroke(14,s=>edge(s*TAU),.082,0xffb849,k,ivory)
    if(back)stroke(9,s=>screen(head,a+s*4.4,.28),.061,aqua,k,ivory)
    facet(screen(head,turn,.22),screen(head,turn+PI,.22),.125,0xc97a21,ivory,k)
    break
   }
   case 'knight3':
    for(let j=0;j<4;j++){
     const x=j/4,y=Math.min(u,x+.237)
     if(y>x)facet(at(x),at(y),.12+.082*(1-x),0x25798c,0xaffff9,k)
    }
    break
   case 'warrior4':{
    const sign=f.beat?-1:1
    const fist=offset(head,a+PI*.5,.25*sign)
    facet(at(Math.max(0,u-.38)),fist,.254,0xbb2b20,0xffda69,k)
    crescent(fist,a-1.12,2.24,.53,.19,.04,sign*.28,ember,ivory,k,10)
    break
   }
   case 'mage1':
    for(const x of [o,p])quad(x,.16,.16,0,0xf3e9ff,k,.88,5)
    if(t>.069||b.quiet)stroke(9,(v,i)=>{
     const point=at(v)
     return offset(point,a+PI*.5,(b.noise(i+17)-.5)*.77*sin(v*PI),sin(i*7.91)*.22*sin(v*PI))
    },.148,0x7958e3,k,0xf6feff)
    break
   case 'mage3':
    stroke(9,s=>{
     const point=at(s)
     point.y+=1.48*(1-s)+sin(PI*s)*.31
     point.w=.44+.56*sin(PI*s);return point
    },.087,0x54c8be,k,0xfffdbe)
    break
   case 'ranger0':case 'ranger1':case 'ranger4':{
    const spin=f.motif==='ranger4',color=spin?0x23bfb0:0xe4a43a
    if(back&&!spin){
     for(let j=0;j<7;j++)if(u>j/7)trail(j/7,Math.min(u,(j+.65)/7),.084,pine,ivory)
    }else trail(0,u,.084,pine,color)
    facet(offset(head,a,-.54),offset(head,a,.14),.132,color,ivory,k,.42)
    if(spin)crescent(head,a-.86,1.72,.38,.21,.04,.15,pine,aqua,k,10)
    break
   }
   case 'assassin0':
    trail(0,u,.093,0x3f164c,0xffc3cb)
    crescent(p,a+PI-.89,1.68,.97,.267,.12,1.04,0x822184,0xffe1ca,k)
    break
   case 'assassin2':
    trail(Math.max(0,u-.48),u,.076,0x594489,aqua)
    for(let j=0;j<3;j++){
     const x=j*TAU/3+(b.quiet?0:t*5)
     facet(screen(head,x,.33),screen(head,x+.5,-.06),.086,0x413461,0x9bfeff,k)
    }
    break
   case 'assassin3':
    trail(0,1,.167,0x36144e,0xe0aeff)
    facet(offset(head,a,-.48,-.22),offset(head,a,.15,.35),.104,0xac4aee,aqua,k)
    break
   default:return false
  }
  return true
 }
 function bloom(b,f,t){
  const {offset,screen,floor,stroke,crescent,facet}=b
  const o=b.foot(f,.19),r=f.r/METRE
  const k=(1-b.soft((t-.11)/.89))*(b.danger?.59:.94)
  const u=b.quiet?.91:1-(1-t)**3
  const reach=r*(.35+.65*u),face=vector(f.facing19||hero.dir),angle=atan2(face.y,face.x)
  switch(f.motif){
   case 'knight0':
    for(let i=-2;i<=2;i++){
     const a=angle+i*.46
     facet(offset(o,a,.94,.63),floor(o,a,reach,.43),.11*(3-Math.abs(i)*.53),0x3680b5,0xeffff9,k)
    }
    break
   case 'knight2':
    for(let i=0;i<4;i++){
     const a=i*PI*.5,p=floor(o,a,reach*.76)
     facet(p,offset(p,a,.079,.5),.091,ember,0xffef7d,k)
    }
    break
   case 'knight4':
    for(let i=0;i<6;i++){
     const a=i*TAU/6
     const p=floor(o,a,reach,.25)
     facet(p,offset(p,a+.58,.33,.36),.142,pine,0xadf8ff,k)
    }
    break
   case 'warrior0':
    for(let i=0;i<2;i++){
     const turn=(f.beat?-1:1)*1.57*u+i*PI
     crescent(o,turn,2.29,reach,.37,.23+.23*f.beat,.16,ember,0xffdb75,k)
    }
    break
   case 'warrior1':
    for(let i=0;i<3;i++)stroke(6,(s,j)=>{
     const p=floor(o,TAU*i/3+f.beat*.94+(j%2?.213:-.213),s*reach)
     p.w=1.06-s*.95;return p
    },.17,0x562126,k,0xffaf43)
    break
   case 'warrior2':
    for(let i=0;i<5;i++){
     const a=TAU*i/5
     facet(floor(o,a,reach*.81),floor(o,a+.19,reach,.24+.91*(1-u)),.121,ember,ivory,k)
    }
    break
   case 'warrior3':case 'assassin4':
    for(let j=0;j<3;j++){
     const a=j*TAU/3+.41,wound=f.motif==='warrior3'
     const p=floor(o,a,reach*.64,.63)
     facet(screen(p,a+.7,-.37),screen(p,a+.7,.56),.169,wound?0x900e22:0x73289a,wound?0xff8656:0xbdff64,k)
    }
    break
   case 'mage0':case 'mage2':
    for(let i=0;i<(b.busy?4:7);i++){
     const a=i*2.4,d=.46+.48*b.noise(i),ice=f.motif==='mage0'
     const p=floor(o,a,reach*d)
     facet(p,offset(p,a+.39,.18+.22*d,ice?.47+d:.21+d*(1-u)),.19,ice?0x2884bf:0xb43610,ice?0xd7feff:0xffdb52,k)
    }
    break
   case 'mage1':
    for(let j=0;j<3;j++)facet(o,offset(o,2.09*j,reach*.62,.66),.061,0x5441d7,0xeadcff,k)
    break
   case 'mage4':
    for(let i=0;i<5;i++){
     const a=i*TAU/5+u,p=floor(o,a,(1-u*.85)*r,.35)
     facet(p,offset(p,a+1.12,.32,.19),f.beat?.131:.084,0x45175e,0xa889fe,k)
    }
    break
   case 'ranger2':
    for(let i=0;i<5;i++){
     const p=floor(o,i*2.4,reach*(.71+.13*sin(i)),.18+.52*u)
     b.quad(p,.21,.24,0,0xa8d743,k,.76,5)
    }
    break
   case 'ranger3':
    for(const sign of [-1,1])crescent(o,sign*PI*.5-1,2,r*(1-.82*u),.25,.28,.11,0x6d4a21,0xffd578,k)
    break
   case 'assassin1':
    crescent(o,angle+.9,-2.41,reach,.29,.45,.49,0x6b318d,0x94ffde,k)
    break
   default:return false
  }
  return true
 }
 const trace=(b,f,t)=>f.type==='bolt'?line(b,f,t):f.type==='burst'?bloom(b,f,t):false
 return {active,trace}
})()
