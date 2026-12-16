'use strict'
// Artisan stamps and double-bevelled enamel. Render at 3x for board and codex.
function stampSheet(i){
 const a=document.createElement('canvas')
 const k=Math.ceil(420/Math.max(i.width,i.height)/100*10)/10
 a.width=100*i.width*k;a.height=100*i.height*k
 const c=a.getContext('2d')
 c.scale(k,k);c.lineJoin='round';c.lineCap='round'
 return [a,c]
}
function metal(c,x,y,X,Y,...stops){
 const f=c.createLinearGradient(x,y,X,Y)
 stops.forEach((v,j)=>f.addColorStop(j/(stops.length-1),v))
 return f
}
function teaTone(hex,n){
 return '#'+hex.slice(1).match(/../g).map(q=>Math.round(parseInt(q,16)*(1-Math.abs(n))+Math.max(n,0)*255).toString(16).padStart(2,'0')).join('')
}
function guildEmblem(i,sign,colour){
 const [a,c]=stampSheet(i)
 const plate=(x,y,w,h,r,fill)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()}
 let positions=[]
 for(let y=0;y<i.height;y++)for(let x=0;x<i.width;x++)if(i.mask[y][x]==='1'){
  const X=100*x,Y=100*y
  plate(X+3,Y+4,94,95,13,teaTone(colour,-.37))
  plate(X+3,Y+2,94,92,12,metal(c,X,Y,X+8,Y+98,teaTone(colour,.51),colour,teaTone(colour,-.05)))
  plate(X+9,Y+7,82,80,9,metal(c,X,Y,X,Y+94,colour,teaTone(colour,.2),colour))
  plate(X+12,Y+6,59,3,2,'#ffffff42')
  if(i.mask[y][x-1]==='1')plate(X-11,Y+13,22,69,6,metal(c,X,Y+13,X,Y+82,teaTone(colour,.19),colour,teaTone(colour,-.18)))
  if(i.mask[y-1]?.[x]==='1')plate(X+13,Y-14,69,26,6,metal(c,X+12,Y,X+89,Y,teaTone(colour,-.08),colour,teaTone(colour,-.17)))
  positions.push([X+50,Y+48])
 }
 const marks={
  ward:'M1 15L15 3L29 15L27 53L7 68L-12 62L-23 48L-24 14Z M-17 21L-16 44L3 57L17 45L17 21L0 14Z',
  sun:'M0 -33L7 -15L23 -25L16 -7L35 0L16 7L23 25L7 15L0 34L-7 15L-23 25L-16 7L-35 0L-16 -7L-23 -25L-7 -15Z M-8 0A8 8 0 1 0 8 0A8 8 0 1 0 -8 0',
  spear:'M0 -34L15 -6L5 3V30H-5V3L-15 -6Z M-24 1L-16 10V23L-28 10ZM24 1L16 10V23L28 10Z',
  crack:'M-19 -34H0L-5 -4L14 -17L11 3L26 -2L1 32L2 14L-16 29L-11 5L-26 9Z',
  cry:'M-33 -7H-24L-18 -20L-10 13L-5 -35L4 3L12 -27L20 -3H32V6H24L17 21L12 7L4 29L-2 7L-7 32L-14 21L-19 7L-25 3H-33Z',
  wheel:'M-34 9L-26 -16L-22 -7Q-11 -38 12 -31L3 -25Q37 -22 30 12L24 4Q22 35 -11 31L-3 24Q-26 23 -26 1ZM-14 0A14 14 0 1 0 14 0A14 14 0 1 0 -14 0',
  prism:'M0 -34L11 -7L0 19L-11 -7Z M-32 -9L-15 -3L-7 24L-24 13ZM32 -9L15 -3L7 24L24 13Z',
  galaxy:'M25 -2C44 27 -12 43 -22 17Q-4 31 16 11Q34 -9 3 -23Q20 -23 25 -2M-25 2C-44 -27 12 -43 22 -17Q4 -31 -16 -11Q-34 9 -3 23Q-20 23 -25 2M-10 0A10 10 0 1 0 10 0A10 10 0 1 0 -10 0',
  shift:'M-26 -27L-4 -6L-4 6L-26 27H-9L13 0L-9 -27Z M-31 -11L-19 0L-31 11L-12 0ZM4 -27L24 0L4 27H14L34 0L14 -27Z',
  feather:'M-26 31L-13 10Q-15 -29 30 -32L25 -10L10 -4L20 -3Q9 17 -5 14L-17 32L-23 32L15 -20L-28 29Z',
  web:'M-30 -27Q0 -7 30 -27Q10 0 30 27Q0 10 -30 27Q-10 0 -30 -27M-13 -10L0 -6L13 -10L9 0L13 10L0 6L-13 10L-9 0Z M-4 -33H4V33H-4ZM-34 -4H34V4H-34Z',
  rain:'M0 33L-12 12H-5V-31H5V12H12ZM-23 16L-33 0H-27V-21H-19V0H-13ZM23 16L13 0H19V-21H27V0H33Z',
  toxin:'M0 -34C-2 -24 -26 -6 -24 9Q-22 32 0 32Q22 32 24 9C26 -6 2 -24 0 -34ZM-14 5Q-6 5 -2 16Q-15 16 -14 5ZM14 5Q6 5 2 16Q15 16 14 5Z',
  mist:'M-31 -8Q-34 -22 -15 -18Q-8 -37 8 -22Q17 -20 12 -10H-24Q-29 -9 -31 -8 M-32 9Q-32 -5 -15 -4H15Q19 -21 29 -8Q39 9 18 9Z M-21 16H26Q24 28 6 23H-18Z',
  twin:'M-32 28L-15 -4L18 -31L0 -1ZM-12 31L3 5L32 -19L19 8Z'
 }
 const dot=(x,y)=>{c.beginPath();c.arc(x,y,4,0,7);c.fill()}
 positions.sort((p,q)=>Math.hypot(p[0]-a.width/(2*c.getTransform().a),p[1]-50*i.height)-Math.hypot(q[0]-50*i.width,q[1]-50*i.height))
 for(const [n,[x,y]] of positions.entries()){
  c.save();c.translate(x,y)
  if(n)c.scale(.65,.65)
  if(sign==='ward'&&!n)c.translate(0,-36)
  if(!n&&sign==='rain')c.rotate(.3)
  c.fillStyle=metal(c,0,-28,14,34,'#fffffa','#fffbd7',n?'#ffcc36':'#ffdb48')
  c.shadowColor='#51122585';c.shadowBlur=11;c.shadowOffsetY=7
  const star='M-27 0Q-4 -4 0 -27Q4 -4 27 0Q4 4 0 27Q-4 4 -27 0'
  c.fill(new Path2D(n?star:marks[sign]),'evenodd')
  if(n)dot(-22,21)
  c.restore()
 }
 return a.toDataURL()
}
function guildGear(i,type,colour){
 const [a,c]=stampSheet(i)
 const gold=metal(c,-10,-24,18,27,'#fff98d','#ffb426','#ef7925','#ffdb73'),ice=metal(c,-45,-46,18,35,'#eafcff','#9cdefd','#f6fafa','#4593cb')
 const tint=metal(c,-29,-69,32,57,teaTone(colour,.55),colour,teaTone(colour,-.28),colour)
 const stroke=(s,col,w=9)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(s))}
 const fill=(s,col=tint)=>{c.fillStyle=col;c.fill(new Path2D(s))}
 const star=(x,y,r=1)=>{c.save();c.translate(x,y);c.scale(r,r);fill('M0 -23L7 -9L23 -6L11 5L14 21L0 14L-14 21L-11 5L-23 -6L-7 -9Z',gold);c.restore()}
 const gem=(x,y,r=1)=>{c.save();c.translate(x,y);c.scale(r,r);stroke('M0 -23L20 0L0 23L-20 0Z',gold,10);fill('M0 -23L20 0L0 23L-20 0Z',tint);fill('M0 -23L0 0H-20Z','#fff7');c.restore()}
 c.translate(i.width*50,i.height*50)
 c.shadowColor='#3d171850';c.shadowBlur=8;c.shadowOffsetY=6
 if(type==='longbow'||type==='shortbow'){
  const v=i.height*50-15
  stroke('M64 -'+v+'L64 '+v,'#daa36c',4)
  for(let s of [1,-1]){
   c.save();c.scale(1,s)
   const path='M-49 0Q-56 '+v*.64+' 15 '+v*.77+'Q52 '+v*.83+' 64 '+v
   stroke(path,'#9c5225',25);stroke(path,tint,22);stroke(path,'#fff5',6)
   fill('M63 '+(v+8)+'L34 '+(v-20)+'L71 '+(v-38)+'Z',gold)
   c.restore()
  }
  stroke('M-50 -26V26',gold,32);gem(-50,0,.83)
 }else if(type==='lance'){
  c.scale(.9,1)
  stroke('M0 93V-88','#245e9b',23);stroke('M-4 90V-100','#77bdf4',7)
  fill('M0 -191L31 -114L0 -66L-31 -114Z',ice);gem(0,-110,.82)
  stroke('M-29 -76H29M-14 94H14M0 113V173',gold,20)
  stroke('M-13 128H13M-13 151H13',tint,10)
 }else if(type==='axe'){
  stroke('M0 -62V121','#84412c',38);stroke('M-8 -80V125','#b9643c',14)
  fill('M-135 -143Q-79 -122 0 -126Q79 -122 135 -143Q106 -118 134 -69L66 -54L23 -86H-24L-66 -54L-134 -69Q-106 -118 -135 -143',tint)
  fill('M-134 -69L-69 -54L-22 -86L-69 -71L-124 -85ZM134 -69L69 -54L22 -86L69 -71L124 -85Z',gold)
  stroke('M-10 49H10M-10 122H10',gold,26);star(0,-102,1.4)
 }else if(type==='crossbow'){
  stroke('M0 -106V118','#80411d',47);stroke('M0 -93V112',tint,35)
  stroke('M-123 -77L0 5L123 -77',gold,5)
  stroke('M-123 -83Q-80 -151 0 -101Q80 -151 123 -83',tint,27)
  stroke('M-124 -89Q-80 -156 0 -107Q80 -156 124 -89','#fff9',6)
  stroke('M0 -127V8',ice,13);fill('M0 -149L-22 -122H22Z',gold)
  gem(0,-64,1.22);stroke('M-17 119H17',gold,23)
 }else if(type==='crescent'){
  stroke('M-99 -106V125',tint,32);stroke('M-82 -108Q83 -176 135 -54Q41 -97 -77 -66',ice,9)
  fill('M-82 -108Q83 -176 135 -54Q41 -114 -77 -81',tint);star(-99,-95,1.4)
  stroke('M-109 122H-89M-109 21H-89',gold,26)
 }else if(type==='codex'){
  stroke('M-66 -76H74V70H-66Z',gold,18);fill('M-66 -76H74V70H-66Z')
  stroke('M-62 -67V64',teaTone(colour,-.25),27);stroke('M-42 -70V65','#dfb954',7)
  gem(13,-3,1.81);star(13,-3,.86);fill('M-27 70V95L-14 86L-1 95V70Z','#f45062')
 }else{
  fill('M-73 55Q-96 -41 -51 -75Q-9 -101 63 -73Q95 -43 71 53Z')
  stroke('M-45 -39V0M-7 -53V-8M31 -52V-12',gold,20)
  stroke('M-57 56H54','#3b2856',54);stroke('M-53 32H54M-53 80H54',gold,12)
  star(0,38,1.45)
 }
 return a.toDataURL()
}
function keyStamp(i){
 const [a,c]=stampSheet(i)
 c.translate(50,50);c.rotate(.755)
 const rim=metal(c,-21,0,21,0,'#f58b2b','#fff194','#ffbd19','#db7520')
 const sun=metal(c,0,-43,0,40,'#fffbb7','#ffcf25','#f29116','#ffca41')
 const line=(d,w,ink)=>{c.beginPath();c.strokeStyle=ink;c.lineWidth=w;c.stroke(new Path2D(d))}
 const key='M0 -7V40M0 25H13M0 38H9'
 for(const [color,d,offset] of [['#b05416',4,3],[rim,2,0],[sun,0,0]]){
  c.save();c.translate(0,offset);line(key,10+d,color)
  c.beginPath();c.arc(0,-23,19+d*.5,0,Math.PI*2);c.fillStyle=color;c.fill();c.restore()
 }
 c.fillStyle='#a95724';c.fill(new Path2D('M-11 -22L-2 -25L1 -34L4 -25L12 -22L4 -19L1 -11L-2 -19Z'))
 line('M-16 -23Q-14 -39 1 -39M-2 -1V32',2.8,'#fff8c3')
 line('M-6 8H6',6,'#ed8117');line('M-6 6H6',6,'#ffdb42')
 return a.toDataURL()
}
