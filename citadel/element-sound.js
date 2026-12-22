'use strict'
// A dry, event-sized bank. The mixer spatialises each release and contact
// independently. No room tone or audio samples from the reference clips.
const ElementSound=(()=>{
 const draws={G02:'emberDraw',G03:'shardDraw',G05:'windDraw',G07:'wardDraw',G08:'springDraw',G11:'tideDraw'}
 const settings={
  grassStep:[.181,.22],emberDraw:[.226,.31],hearth0:[1.04,.83],hearth1:[.986,.78],hearth2:[.961,.77],hearth3:[1.01,.74],ash:[.53,.41],
  shardDraw:[.178,.25],shardCast:[.37,.78],crystalBreak:[.891,.86],crystalChip:[.486,.47],
  windDraw:[.236,.31],whirl0:[.977,.82],whirl1:[.96,.89],whirl2:[1.01,.94],whirlStop:[.625,.28],
  wardDraw:[.22,.29],wardRise:[1.926,.69],wardTap:[.562,.84],wardPop:[1.12,.69],
  springDraw:[.243,.33],springHarp:[1.871,.81],
  tideDraw:[.251,.29],waveBreak:[1.344,.86],waveEcho:[.961,.5]
 }
 function build(name,{air,layer,glass,rand}){
  // A short, pitched bubble. Its resonant frequency rises as it detaches.
  function drop(t,f,d,g){
   layer(t,d,.005,f*.79,f*1.41,g,0,2.8)
   layer(t+.002,d*.73,.003,f*1.67,f*2.56,g*.187)
   layer(t,.038,.002,f*4.2,f*1.53,g*.8,.82)
  }
  // Scatter brief, high-frequency fissures under a much slower envelope.
  function crackle(count,start,tail,level){
   for(let j=0;j<count;j++){
    const f=rand(),t=start+f*tail,hz=1800+rand()*4660
    layer(t,.008+.033*rand(),.0011,hz,hz*.49,level*(1-.72*f),1.13)
    layer(t,.012,.0006,hz*.28,hz*.12,level*.42,3.2)
   }
  }
  if(name==='grassStep'){
   air(0,.124,.016,271,.116)
   layer(0,.178,.023,2370,604,.272,.92)
   layer(.018,.11,.027,4721,2051,.127,1.23)
  }else if(name==='emberDraw'){
   layer(0,.207,.151,225,913,.181,1.5)
   layer(.084,.129,.099,1731,5369,.072,1.69)
   crackle(7,.091,.069,.135)
  }else if(name.startsWith('hearth')){
   const n=+name.at(-1),t=[.134,.095,.109,.086][n],f=[1,.954,1.067,.861][n]
   // The thump peaks while the tongues curl in. Let the low pressure
   // outlive the hiss so the four separate blooms stay perceptible.
   air(0,.624,t,245*f,.223,3.04)
   air(.026,.803,t*.93,485*f,.096,2.34)
   layer(0,.538,t*.79,618*f,138*f,.8,1.93,2.88)
   layer(.023,.433,t*.86,973*f,255,.54,.88,2.91)
   layer(.051,.369,t*.63,141,49,.081,0,2.48)
   layer(.026,.592,t*.68,3095,457,.216,.84,3.33)
   layer(0,.43,t*.69,7793,1170,.19,.67,2.5)
   layer(.088,.819,.186,620,364,.251,1.39,1.83)
   layer(.011,.944,.202,5814,1742,.076,.87,1.09)
   crackle(87,.083,.871,.062)
  }else if(name==='ash'){
   air(.004,.486,.043,221,.053)
   layer(0,.461,.021,2103,545,.17,.77)
   crackle(23,.01,.386,.123)
  }else if(name==='shardDraw'){
   layer(0,.168,.111,881,2670,.189,3.57)
   layer(.045,.127,.075,1676,6391,.18,1.77)
   glass(.061,3093,.024,.109)
  }else if(name==='shardCast'){
   layer(0,.202,.059,1141,307,1.14,5.46,3.06)
   layer(.006,.182,.049,1089,381,.175,0,4.11)
   layer(0,.242,.051,1611,412,.73,1.51)
   layer(.045,.291,.074,9271,3706,.374,1.02,2.41)
   layer(.081,.181,.044,4655,2429,.289,1.36,1.94)
   air(.013,.23,.041,596,.085)
   glass(.077,3756,.016,.253)
  }else if(name==='crystalBreak'||name==='crystalChip'){
   const chip=name==='crystalChip',k=chip?.54:1
   air(.003,.157,.013,414,.112,3.13)
   layer(.001,.144,.009,1722,355,.722,1.23,3.43)
   layer(.003,.123,.012,9611,3193,.78,1.16)
   layer(.011,.077,.005,4591,607,.73,.58)
   layer(.005,.121,.003,9533,11362,.44,2.19)
   glass(.022,chip?2783:2064,.158,.744*k)
   glass(.032,3174,.083,.582*k)
   glass(.011,3532,.052,.27*k)
   glass(.053,4187,.035,.381*k)
   for(let i=0;i<14;i++){
    const b=rand(),t=.019+.244*b*b,hz=3200+rand()*7862
    layer(t,.034+rand()*.078,.002,hz,hz*(.982+.036*rand()),.044*(1-b*.56))
    layer(t,.044,.002,hz,2209,.173,1.54)
   }
   crackle(17,.071,.274,.137)
   if(!chip)for(const at of [.186,.293,.357])glass(at,5971+rand()*821,.026,.184)
  }else if(name==='windDraw'){
   layer(0,.225,.155,194,913,.65,1.84)
   air(.021,.202,.131,370,.051)
  }else if(name.startsWith('whirl')&&name!=='whirlStop'){
   const i=+name.at(-1),f=[.86,1,1.018][i]
   air(.058,.644,.146,396,.063,2.62)
   layer(.01,.62,.119,688,183,.56,3.06,3.57)
   layer(.052,.55,.127,1014,313,.43,2.19,2.97)
   for(let j=0;j<(i?3:1);j++){
    const at=.019+.103*j,hz=f*(j===1?1.13:1)
    layer(at,.169,.059,703*hz,305*hz,.166,0,2.29)
    layer(at,.147,.062,786*hz,309*hz,2.37,6.13,2.34)
    layer(at,.189,.063,1322,357,.663,2.12)
    layer(at,.158,.064,3085,744,.192,.87)
   }
   if(!i){
    air(.161,.72,.214,288,.084)
    layer(.176,.794,.184,445,247,.929,2.77,2.21)
    layer(.208,.664,.129,1284,560,.421,.92)
    layer(.266,.526,.119,2686,554,.211,.81)
   }
  }else if(name==='whirlStop'){
   layer(0,.584,.058,793,105,.622,2.6,2.54)
   layer(.037,.421,.114,2416,649,.323,.84)
   air(.014,.45,.086,330,.057)
  }else if(name==='wardDraw'){
   layer(0,.212,.158,278,397,.027)
   layer(.011,.19,.135,760,2827,.162,2)
  }else if(name==='wardRise'){
   air(0,.638,.133,172,.061,1.73)
   layer(.016,.776,.193,268,311,.104,0,1.61)
   layer(.081,1.16,.258,293.7,294,.063,0,2.14)
   layer(.08,.824,.368,427,587,.049,0,1.71)
   layer(.072,1.12,.249,550,554,.083,0,2.44)
   layer(.16,.939,.202,878,881,.055)
   layer(.124,.982,.261,1098,1106,.075)
   layer(0,.715,.366,372,1518,.296,1.97)
   layer(.02,.667,.391,2222,8441,.126,1.09)
   layer(.07,1.731,.393,294,292,.042,0,1.78)
   layer(.31,1.42,.186,1103,1106,.051,0,2.41)
   glass(.413,1319,.014,.89)
   glass(.456,2216,.012,.75)
  }else if(name==='wardTap'){
   layer(0,.11,.008,672,235,.69,2.44,3.86)
   layer(.003,.123,.006,487,219,.34,0,3.08)
   layer(.011,.138,.009,389,276,.133)
   layer(.008,.089,.004,1268,469,.3,2.23)
   layer(.012,.277,.012,695,633,.051)
   air(.002,.193,.011,303,.116,3.71)
   glass(.039,1108,.008,.38)
  }else if(name==='wardPop'){
   layer(.006,.218,.026,3217,882,.276,.83)
   drop(.004,717,.126,.224)
   drop(.066,829,.099,.139)
   drop(.116,1225,.072,.076)
   drop(.262,984,.103,.112)
   drop(.311,539,.077,.165)
   for(let i=0;i<5;i++)drop(.081+rand()*.253,793+rand()*1508,.053,.026)
   glass(.294,1047,.077,.639)
   glass(.311,4190,.028,.487)
   glass(.355,2091,.051,.73)
   glass(.374,1569,.074,.716)
   glass(.403,3138,.053,.701)
   layer(.293,.379,.039,9233,6984,.119,1.57)
  }else if(name==='springDraw'){
   layer(0,.22,.161,1318,7773,.116,4.35)
   layer(.147,.081,.064,6157,7275,.016)
  }else if(name==='springHarp'){
   // One ascending D-major figure. The body is a soft pluck, the glass
   // harmonic and the attack decay independently of the longer strings.
   const notes=[293.665,369.994,440,587.33,739.989]
   for(let i=0;i<notes.length;i++){
    const at=[.016,.105,.199,.344,.703][i],f=notes[i],length=.85+i*.067,k=i===4?1.21:1
    layer(at,length,.008,f*1.001,f,.086*k,0,2.74)
    layer(at+.004,length*.92,.014,f*.997,f,.043*k,0,2.81)
    layer(at,length*.81,.003,f*2.002,f*2,.048*k)
    layer(at,.372,.003,f*3.012,f*3.003,.017)
    layer(at,.235,.003,f*4.021,f*4.018,.013)
    if(i<4)glass(at+.011,6630+i*369,.012,.289)
    layer(at,.087,.006,4219+i*183,1138,.084,1.28)
    glass(at+.017,f*2,.022,.57+i*.032)
   }
   layer(0,.498,.081,6126,8517,.109,4.95)
   for(let i=0;i<6;i++)layer(.021+i*.035,.211,.041,6320+i*360,6880+i*360,.009)
   layer(.016,.786,.224,7896,3866,.044,.83)
   glass(.738,2960,.016,.627)
  }else if(name==='tideDraw'){
   layer(.014,.211,.161,481,906,.017)
   layer(0,.227,.123,308,1318,.421,3.79)
   drop(.132,784,.086,.021)
  }else if(name==='waveBreak'||name==='waveEcho'){
   layer(.001,.163,.058,1046,403,.167)
   layer(0,.232,.074,1081,409,1.32,4.67)
   layer(.031,.231,.068,1608,329,.414,1.36)
   air(.074,1.034,.204,353,.148,1.78)
   air(.121,1.058,.214,481,.118,1.94)
   layer(.053,.846,.161,463,271,.792,1.27,2.54)
   layer(.083,.862,.21,688,1641,.551,1.52,1.93)
   layer(.072,1.064,.215,2485,1278,.389,1.19,1.96)
   layer(.088,1.089,.253,4512,1798,.201,1.38,2.02)
   layer(.161,1.127,.173,3720,1742,.188,.78,1.82)
   layer(.228,.901,.213,673,383,.436,.95)
   layer(.298,.849,.166,5792,2630,.096,.74)
   // Individual breakers overlap with the long wash, followed by a few
   // smaller drops falling back down through the foam.
   for(let i=0;i<5;i++){
    const at=.113+i*.086,hz=698+910*rand(),k=1-.115*i
    layer(at,.47,.068+rand()*.07,hz*.61,hz*1.83,.427*k,2.76,2.1)
    layer(at+.028,.29,.049,4426,1530,.207*k,1.12,2.19)
   }
   for(let i=0;i<76;i++){
    const u=rand(),at=.103+u*.861,level=.25*(1-.76*u)
    layer(at,.04+rand()*.11,.009,1477+rand()*3823,635+rand()*1260,level,2.4)
    if(i%3===0)drop(at,699+rand()*1956,.038+rand()*.047,.084*level)
   }
   for(let i=0;i<7;i++)drop(.569+rand()*.34,725+rand()*1390,.032+rand()*.035,.015)
  }
 }
 return {settings,draws,build}
})()
