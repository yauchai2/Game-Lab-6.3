'use strict'
const TidePaint=(()=>{
 const S=Math.sin,C=Math.cos,sat=x=>bound(x,0,1)
 const tint=['#ffd366','#ec9865','#9ab4ff','#62e6d3','#d5a1ff']
 const plan=['','腕扣','絞盤','港鐘']
 const arc=(c,x,z,r,a=0,n=TAU)=>{c.beginPath();c.arc(x,z,r,a,a+n)}
 function stroke(c,w,hue){c.lineWidth=w;c.strokeStyle=hue;c.stroke()}
 function fill(c,hue){c.fillStyle=hue;c.fill()}
 function chevron(c,x,z,a,size,color){
  c.save();c.translate(x,z);c.rotate(a)
  c.beginPath();c.moveTo(-size,-size);c.lineTo(0,0);c.lineTo(-size,size)
  stroke(c,.091,color);c.restore()
 }
 // These marks live on the walkable surface, under the shadows and the
 // characters. Widths and timings are read from the actual attack records.
 function marks(c){
  const b=TideCrab.cur()
  if(!b)return
  const p=Tide.arena(),t=elapsedFight
  const [w,h]=Tide.limits()
  c.save();c.translate(p.x,p.y);c.scale(METRE,METRE)
  c.lineJoin='round';c.lineCap='round'
  c.beginPath();c.rect(-w,-h,w*2,h*2);c.clip()
  if(b.act===1)for(const {p,side}of b.scars){
   const {x,z}=Tide.at(p)
   arc(c,x,z,1.33);fill(c,'#76342131')
   for(let i=0;i<9;i++){
    const r=1.08+.81*S(i*5.03),a=i*TAU/9
    c.beginPath();c.moveTo(x+.02,z);c.lineTo(x+.72*C(a-.24),z+.72*S(a-.24))
    c.lineTo(x+.82*r*C(a),z+.82*r*S(a));c.lineTo(x+r*C(a+.08),z+r*S(a+.08))
    stroke(c,.095,'#874331af');stroke(c,.027,'#ffdeb487')
   }
  }
  for(const m of mobs){
   if(!m.tidePart||m.hp<=0)continue
   const {x,z}=Tide.at(m)
   const active=TideCrab.open(b,m.tideSlot)
   arc(c,x,z,m.alias?1.17:m.tideSlot===4?1.58:1.03)
   fill(c,active?'#ffce4f91':'#64252235')
   for(let j=0;j<3;j++){
    arc(c,x,z,(m.tideSlot===4?1.76:1.15),j*TAU/3+(prefs.motion?t*.96:0),1.46)
    stroke(c,.145,'#743729a1');stroke(c,.079,active?'#ffffb7':'#fff3be')
   }
  }
  if(b.act===2)for(const i of [2,3]){
   if(!b.left[i])continue
   const side=i===2?-1:1
   c.beginPath();c.moveTo(side*4.64,-1.25)
   for(const p of [[5.37,.305],[1.14,.39],[.79,1.18],[1.14,1.59],[5.35,1.59],[6.41,2.42]])
    c.lineTo(side*p[0],p[1])
   stroke(c,.14,'#763437cc');stroke(c,.068,'#ffeb97')
  }
  for(const a of b.sweep){
   if(t<a.at||a.resolved)continue
   const u=sat((t-a.at)/a.duration),late=a.end-t<.45
   const {kind,side,r}=a,{x,z}=Tide.at(a.p)
   const bright=late?'#ffffcf':'#ffe397',edge=late?'#fa442e':'#db5229'
   c.save()
   function area(){
    fill(c,'rgba(191,42,36,'+(.15+.21*u)+')')
    stroke(c,.154,'#5f1832db');stroke(c,.109,edge);stroke(c,.043,bright)
   }
   if(kind==='slam'||kind==='brood'){
    arc(c,x,z,r);area()
    arc(c,x,z,r*sat(.15+.845*u));fill(c,late?'#ff704069':'#ff934c66')
    for(let i=0;i<4;i++){
     const a=i*PI*.5+PI*.25
     arc(c,x,z,r+.16,a-.32,.64);stroke(c,.105,bright)
     chevron(c,x+(r-.27)*C(a),z+(r-.27)*S(a),a+PI,.217,bright)
    }
   }else if(kind==='lean'){
    for(let i=-3;i<=3;i++)for(let j of [-2.9,0,2.9]){
     const x=i*2.43+side*(prefs.motion?u*2.43:0)
     chevron(c,x,j,side>0?0:PI,.42,'#19485e')
     chevron(c,x-.075*side,j,side>0?0:PI,.33,'#dbfffb')
    }
   }else if(kind==='rope'){
    const dx=-side*5.44-x,dz=2.87-z,d=Math.hypot(dx,dz)
    c.translate(x,z);c.rotate(Math.atan2(dz,dx))
    c.beginPath();c.roundRect(-r,-r,d+2*r,2*r,r);area()
    c.beginPath();c.moveTo(0,0);c.lineTo(d,0);stroke(c,.13+u*.18,'#dc4b2c')
    for(let j=0;j<7;j++)chevron(c,(j+u)*d/7,0,0,.217,bright)
   }else{
    const echo=kind==='echo',rake=kind==='rake'||kind==='pinch'
    const seg=echo?[[-w-.27,x-r],[x+r,w+.27]]:[[x-r,x+r]]
    if(echo){
     c.fillStyle='#72fcc88f';c.fillRect(x-r,-h,2*r,2*h)
     for(let j=-2;j<=2;j++)chevron(c,x,j*1.65-(prefs.motion?u:0),-PI/2,.427,'#e9fff5')
    }
    for(const [l,right]of seg){
     c.beginPath();c.rect(l,-h+.018,right-l,2*h-.036);area()
     c.save();c.clip()
     if(rake){
      for(let j=-2;j<=2;j++)for(let k=0;k<4;k++)
       chevron(c,l+(side>0?3-k+.81-u:k+u)*(right-l)/4,j*1.72,side>0?PI:0,.43,bright)
     }else{
      const head=2*h*u-h
      for(let j=0;j<3;j++){
       c.beginPath()
       for(let k=0;k<=24;k++){
        const d=l+(right-l)*k/24
        c.lineTo(d,head-j*.34+.11*S(d*3+j*.61))
       }
       stroke(c,.22-j*.05,j?'#baf3eabd':'#fff7c9')
      }
     }
     c.restore()
    }
   }
   c.restore()
  }
  c.restore()
 }
 function caption(s,x,y,size=18,col='#fff9dc'){
  ctx.save();ctx.font='800 '+size+'px Travel,"PingFang TC",sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
  ctx.strokeStyle='#202936d9';ctx.lineWidth=4.8;ctx.strokeText(s,x,y)
  ctx.fillStyle=col;ctx.fillText(s,x,y);ctx.restore()
 }
 function pill(x,y,w,h,col){
  ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(h/2,w/2));fill(ctx,col)
 }
 function meter(x,y,w,a,tint,height=9){
  pill(x-2,y-2,w+4,height+4,'#292039cc')
  if(a>.001){
   const l=Math.max(height/2,w*sat(a))
   pill(x,y,l,height,tint);pill(x+1,y+.5,Math.max(2,l-2),height*.32,'#fffdeb94')
  }
 }
 function hud(){
  const t=elapsedFight,F=Tide.flight(),p=F.port,b=p?.boss,r=F.relay
  if(modal||!p)return
  const practice=lab?.tide
  ctx.save()
  const crop=world3D.port19?.safe??1,narrowHud=crop<.81,portrait=narrow&&!window.skillLab
  const left=600*(1-crop)
  const game=portrait&&!!practice?.ui
  const inset=portrait?game?129:88:narrowHud?68:38
  const hue='#'+TideRelay.kit().color.toString(16).padStart(6,'0')
  if(b){
   const moving=b.state==='rise'||b.state==='cross'||b.state==='end'
   if(!moving){
    const health=b.left.reduce((a,v)=>a+v,0)/b.max.reduce((a,v)=>a+v,0)
    const y=inset
    const n=bound(370*crop,Math.min(crop*945,221),370)
    caption('馱燈巨蟹     '+['','Ⅰ','Ⅱ','Ⅲ'][b.act]+'  '+TideCrab.acts[b.act],600,y-17,portrait?15:narrowHud?20:19)
    meter(600-n/2,y,n,health,'#ff7958',9)
    const strike=b.sweep.find(w=>w.at<=t)
    if(strike){
     const tips={slam:'落點鎖定後閃開',rake:'換邊避開低鉗',surge:'離開裂板',lean:'逆風移動',rope:'跨過繩影',brood:'離開索蠹',echo:'迎浪翻滾',pinch:'避開左右兩鉗',peal:'連續移動三次'}
     const z=y+30
     caption(TideCrab.names[strike.kind]+'  ·  '+tips[strike.kind],600,z,portrait?15:narrowHud?21:18,'#ffedaf')
    }
    for(const m of mobs){
     if(!m.tidePart||m.hp<=0)continue
     const i=m.tideSlot,x=projectPoint(m,m.alias?1.36:i===4?3.03:1.92)
     const active=TideCrab.open(b,i)
     const xx=bound(x.x,left+47,1153-left),yy=bound(x.y,115,569)
     const w=m.alias||active?86:68
     meter(xx-w*.5,yy,w,b.left[i]/b.max[i],active?'#ffcf41':'#fff3a6',7)
     if(active||b.age<2.31||i===4)
      caption(active?'破綻  ×1.5':m.alias?'腕扣':i<2?'岸柱':plan[b.act],xx,yy-14,16,active?'#fff5a0':'#fff9e8')
    }
   }
   if(moving){
    const intro=b.state==='rise',exit=b.state==='end'
    const k=exit?b.next:intro?2.8:2.5
    ctx.globalAlpha=prefs.motion?sat(Math.min((b.age-.13)/.39,(k-b.age)/.39)):1
    const x=(intro||exit)&&!portrait?600-312*crop:600
    const y=intro||exit?portrait?187:149:95
    caption(intro?'潮 音 燈 港':exit?'潮 聲 平 息':'第 '+(b.act+1)+' 幕',x,y,19,'#ffecae')
    caption(intro?'馱燈巨蟹':exit?'港鐘再次響起':b.act===1?'登上背甲':'前往鐘台',x,y+40,35)
    ctx.globalAlpha=1
   }
  }else{
   const k=p.pack
   caption(k.drill?'密集試招　'+(16-stageStats.kills)+' / 16':Tide.title()+'　'+Math.min(Math.max(k.wave,1),3)+' / 3',600,portrait?inset-18:37,portrait?16:22)
  }
  if(!b||b.live){
   const f=F.flash
   const n=practice&&window.skillLab?84:101
   if(f&&t-f.at<f.duration){
    const age=t-f.at
    ctx.globalAlpha=sat((f.duration-age)/.21)
    const rel=f.text===TideRelay.kit().name
    const y=portrait?484:narrowHud?577:581
    if(!rel)caption(f.text,600,y,portrait?15:21)
    else caption(f.text,600,y-Math.min(.24,age)*46,portrait?19:26,hue)
    ctx.globalAlpha=1
   }
   const anchor=portrait?600:left+(narrowHud?94:117),y=portrait?inset+(b?55:10):narrowHud?144:n
   if(r.active){
    if(!portrait)caption(TideRelay.kit().name,anchor,y,16,hue)
    const k=r.cooldown>t?sat(1-(r.cooldown-t)/2.4):r.receipt||r.chord?sat(1-(t-(r.receipt||r.chord).at)/4):1
    meter(anchor-53,y+15,106,k,r.cooldown>t?'#a7b5cc':hue,4)
    const jewel=TideRelay.kit().skill,slot=skills.findIndex(s=>s.i.id===jewel)+1
    const hint=r.cooldown>t?'接力  '+(r.cooldown-t).toFixed(1)+'s':r.chord?'施放 '+db[jewel].name+'  '+slot:r.receipt?'主攻命中接力':'主攻 ×3  ＋  '+db[jewel].name
    caption(hint,anchor,portrait?y:y+38,portrait?12:14)
   }else if(practice)caption(practice.off?'接力已關閉':'基礎旅裝',anchor,y,16)
   if((!b||b.act===2)&&r.best>1)caption('連破  '+r.best,600,portrait?y+36:113,portrait?14:19,'#fff1a1')
  }
  ctx.restore()
 }
 return {marks,hud}
})()
