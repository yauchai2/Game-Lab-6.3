'use strict'
// Direct sRGB utility shaders. Materials share a sun, a soft shadow map,
// ambient bounce from the ground and a wind field anchored in world space.
const Paintbox=(()=>{
 const T=THREE
 // Rigid meshes use a constant negative ink value per triangle. Generate
 // material tests from the same palette the model builders use.
 const glaze=Object.fromEntries(Object.entries(Sculpt.finish).map(([name,code])=>[name,Math.round(-100*code)]))
 const vs=`
 uniform float uTime;
 uniform vec3 uHero;
 uniform mat4 uLight;
 uniform vec3 uSun;
 uniform float uTexelWorld;
 varying vec3 vW,vN,vPigment;
 varying vec4 vShade;
 varying float vK;
 void emit(vec3 w,vec3 n,vec3 inkColor,float k){
   vW=w;vN=n;vPigment=inkColor;vK=k;
   vec3 axis=normalize(n);
   float facing=clamp(dot(axis,uSun),0.,1.);
   float bias=min(.075,uTexelWorld*(1.99-1.58*facing*facing));
   vShade=uLight*vec4(w+axis*bias,1.);
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 }`
 const depthFilter=`
 float filteredShadow(vec3 uv){
   if(max(abs(uv.x-.5),abs(uv.y-.5))>.499)return 1.;
   // Pair the four texels on each axis into two linear comparisons.
   // The weights still integrate to a 3 x 3 box as the sample moves.
   float z=uv.z-.000143;
   vec2 f=uv.xy/uShadowPixel-.5;
   vec2 w=fract(f),p=(floor(f)+.5)*uShadowPixel;
   vec2 a=2.-w,b=1.+w;
   vec2 lo=p+(w-1.)/a*uShadowPixel;
   vec2 hi=p+(1.+w/b)*uShadowPixel;
   float h=texture(uDepth,vec3(lo,z))*a.x*a.y
          +texture(uDepth,vec3(hi.x,lo.y,z))*b.x*a.y
          +texture(uDepth,vec3(lo.x,hi.y,z))*a.x*b.y
          +texture(uDepth,vec3(hi,z))*b.x*b.y;
   return h/9.;
 }
`
 const shadowKernel=depthFilter+`
 float shade(){return filteredShadow(vShade.xyz*.5+.5);}
`
 // The four strongest local spell lights share the same palette on actors and terrain.
 const spellLight=`
 uniform vec4 uSpells[4];
 uniform vec3 uSpellHue[4];
 uniform int uSpellCount;
 vec3 spellLight(vec3 pos,vec3 n){
   vec3 sum=vec3(0.);
   for(int i=0;i<4;i++){
     if(i>=uSpellCount)break;
     vec4 src=uSpells[i];
     vec3 d=src.xyz-pos;
     float r=dot(d,d);
     float f=max(0.,1.-r*.085);
     float facing=max(0.,dot(n,d)*inversesqrt(.05+r));
     sum+=uSpellHue[i]*src.w*f*f*(.20+.64*facing)/(.87+.28*r);
   }
   return min(sum,vec3(.65));
 }`
 const light=`
${spellLight}
 varying vec3 vW,vN,vPigment;
 varying vec4 vShade;
 varying float vK;
 uniform float uTime;
 uniform float uNight;
 uniform float uGlow;
 uniform float uChapter;
 uniform float uGrey;
 uniform float uMotion;
 uniform float uPass;
 uniform float uShadowPixel;
 uniform vec3 uHero;
 uniform vec3 uSun;
 uniform vec3 uLightHue;
 uniform vec3 uFill;
 uniform vec3 uHit;
 uniform vec3 uFlare;
 uniform vec3 uMist;
 uniform vec3 uBounce;
 uniform highp sampler2DShadow uDepth;
 uniform sampler2D uNoise;
 uniform sampler2D uContact;
 const vec3 viewDir=vec3(0.,.62,.7846);
 vec2 loc(vec2 p){return (p*4.+.5)/vec2(801.,721.);}
 vec3 brush(vec2 p){return texture2D(uNoise,p).rgb;}
 vec2 hash2(vec2 a){
    vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.xx+p.yz)*p.zy);
 }
${shadowKernel}
 vec3 illuminate(vec3 pigment,vec3 n,float ao,float spec,float wrap){
   float shadeFactor=shade();
   float key=dot(n,uSun);
   float direct=clamp((key+wrap)/(1.+wrap),0.,1.)*shadeFactor;
   float sky=clamp(.57+.48*n.y,0.,1.);
   vec3 halfV=normalize(viewDir+uSun);
   float h=max(0.,dot(n,halfV));
   float fres=pow(max(0.,1.-abs(dot(n,viewDir))),3.);
   float rim=max(dot(n,normalize(vec3(-.53,.6,-.71))),0.);
   float flicker=uMotion*.007*sin(vW.x*.34+uTime*.68+vW.z*.43);
   // Warm reflected ground at the feet, cool sky on top.
   vec3 bounce=mix(uBounce*vec3(1.07,1.035,1.04),uFill*vec3(1.022,1.026,1.052),sky);
   float front=max(0.,dot(n,vec3(-.35,.34,.873)));
   bounce+=vec3(.091,.073,.06)*front*(1.-.6*sky);
   vec3 keyColor=uLightHue*(direct*.554+max(key,0.)*.051);
   vec3 lit=pigment*(bounce+keyColor+rim*vec3(.082,.071,.042)+flicker);
   lit+=uLightHue*(pow(h,24.)*spec*shadeFactor+.043*fres*sky+.074*rim*rim);
   lit+=vec3(.021,.054,.089)*sky*fres*(1.-shadeFactor);
   float mottled=brush(vW.xz*.054+vec2(sin(uTime*.22),cos(uTime*.14))*.011).g;
   float pattern=smoothstep(.18,.58,mottled);
   lit*=ao*mix(vec3(.943,.974,1.011),vec3(1.016,1.,.963),pattern);
   lit+=vec3(.012,.021,.044)*(1.-shadeFactor);
   vec3 d=vW-uHit;
   float factor=1.-smoothstep(.05,20.,dot(d,d));
   lit+=uFlare*factor*factor*(.26+.44*max(0.,dot(n,normalize(-d+.01))));
   if(uSpellCount>0)lit+=spellLight(vW,n);
   vec2 player=vW.xz-uHero.xz;
   // Keep the camera's centre clear. Air perspective is world-relative
   // and cannot wash out hazards, which are laid in after this pass.
   float fog=smoothstep(6.9,22.,length(player));
   lit=mix(lit,uMist,fog*.26);
   lit=min(lit,vec3(.946)+.054*(1.-exp(-max(lit-.946,vec3(0.))/.061)));
   if(uGrey>.5)lit=vec3(dot(lit,vec3(.26,.59,.15)));
   return lit;
 }`
 // A bright studio strip and a cool transmitted edge on the two
 // species of jelly. The body mask excludes opaque eyes and paper.
 const jellyLight=`
 vec3 jellyLight(vec3 c,vec3 n,float mask){
   float edge=1.-clamp(dot(viewDir,n),0.,1.);
   float lobe=max(0.,dot(n,vec3(-.358,.84,.408)));
   float pin=max(0.,dot(n,vec3(.587,.798,.133)));
   float lower=smoothstep(-.29,.726,-n.y+.25*n.x);
   vec3 glaze=c*vec3(.81,1.012,1.04)+vec3(.012,.052,.075);
   glaze+=vec3(.08,.29,.242)*lower;
   glaze+=vec3(.47,.666,.599)*edge*edge;
   glaze+=vec3(.84,.983,1.)*(.317*pow(lobe,18.)+.662*pow(lobe,224.)+.493*pow(pin,97.));
   return mix(c,glaze,mask);
 }`
 const foliage=vs+`
 attribute vec4 ink;
 attribute vec3 variety;
 varying vec2 grainUV;
 uniform float uSceneAge;
 #ifdef BARLEY
  uniform vec3 uGust;
 #endif
 uniform float uPass;
 void main(){
   mat4 m=instanceMatrix;
   vec3 scale2=vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz));
   vec3 w=(m*vec4(position,1.)).xyz;
   vec3 nor=normalize(mat3(m)*(normal/max(scale2,vec3(.001))));
   // A one-time wave through the plants and architecture on entering
   // a new landscape. It belongs to the world, never to a visibility batch.
   if(uSceneAge<.96){
    float k=clamp((uSceneAge-min(.32,distance(m[3].xz,uHero.xz)*.017)-.067*fract(m[3].x*.47+m[3].z*.13))/.52,0.,1.);
    float s=1.-smoothstep(0.,1.,k);
    w.y-=s*(.12+.18*min(1.,scale2.y))+.05*sin(6.283*k)*s;
    w.xz=m[3].xz+(w.xz-m[3].xz)*(1.-.064*s);
   }
   float t=uTime,wind=max(0.,ink.a);
   // Rigid tiles and buildings have zero wind. Keep the previous path
   // for foliage, and for every wheat vertex during a passing gust.
   #ifndef BARLEY
   if(wind!=0.){
   #endif
    float gust=sin(t*.94+w.x*.75+w.z*.47)+.44*sin(t*2.17+w.z*2.4-w.x*.34);
    float f=wind*(.72+.18*sin(1.7*w.y+t))*gust;
    #ifdef BARLEY
     float age=uGust.z-distance(w.xz,uGust.xy)*.054;
     float billow=smoothstep(0.,.21,age)*(1.-smoothstep(.21,.67,age));
     // All parts of each ear bend about the base, including the dry cap.
     float tip=smoothstep(.11,.92,position.y);
     f=.62*f+.28*tip*billow;
     w.y-=.085*tip*billow;
    #endif
    w.x+=f;
    w.z+=f*.43;
    w.y+=wind*.27*cos(t*2.4+w.x*2.+w.y*.3);
    vec2 to=w.xz-uHero.xz;
    float l=dot(to,to);
    if(wind>.0&&l<2.2&&w.y<uHero.y+.8){
     float r=wind*(1.-smoothstep(.14,1.78,l));
     w.xz+=r*to*4.;w.y-=r*1.74;
    }
   #ifndef BARLEY
   }
   #endif
   grainUV=position.xz;
   vec3 pigment=ink.rgb*variety;
   #ifdef BARLEY
    pigment*=.868+.141*billow;
   #endif
   emit(w,nor,pigment,ink.a);
 }`
 const inkPass=`
 // The three possible stations are the real simulation locations. Reserve
 // contrast for the working object below all hostile ground ink.
 uniform vec4 uWells[3];
 uniform vec4 uCourtLight,uReflection;
 float poolLight(vec2 p,vec4 s){
   vec2 v=p-s.xy;
   return 1.-smoothstep(.14,3.76,dot(v,v));
 }
 vec3 settle(vec3 rgb,vec2 p){
   for(int i=0;i<3;i++){
    vec4 s=uWells[i];
    if(s.z<.5)break;
    float weight=poolLight(p,s);
    if(weight>0.){
     vec3 shade=s.z<1.5?vec3(.067,.125,.089):s.z<2.5?vec3(.044,.18,.21):s.z<3.5?vec3(.133,.069,.231):vec3(.115,.091,.133);
     vec3 bounce=s.z<1.5?vec3(.219,.126,.024):s.z<2.5?vec3(.064,.152,.176):s.z<3.5?vec3(.225,.213,.081):s.z<4.5?vec3(.321,.137,.056):vec3(.256,.182,.054);
     rgb=mix(rgb,shade,.217*weight)+bounce*(s.w*weight);
    }
   }
   if(uReflection.z>0.){
    vec2 ray=(p-uReflection.xy)*vec2(1.,.719);
    float lens=1.-smoothstep(.0,2.1,dot(ray,ray));
    rgb+=uReflection.z*lens*lens*vec3(.35,.248,.089);
   }
   return rgb;
 }
 uniform sampler2D uWarnings;
 uniform vec3 uInlay;
 vec3 inlay(vec3 base){
   if(uInlay.z<.001)return base;
   vec2 at=(vW.xz-uInlay.xy)/uInlay.z+.5;
   if(max(abs(at.x-.5),abs(at.y-.5))>=.4999)return base;
   vec4 ink=texture2D(uWarnings,at);
   return mix(base,ink.rgb,ink.a);
 }`
 const leafFS=light+inkPass+`
 ${jellyLight}
 uniform sampler2D uFeet;
 uniform vec2 uFeetOrigin;
 uniform float uFeetWidth;
 uniform float uUnderfoot;
 uniform float uKind;
 varying vec2 grainUV;
 uniform float uTimber;
 uniform float uCity;
 uniform float uHide;
 uniform vec4 uCompanion;
 float cover(vec3 d){
   if(d.z<=0.||d.y<=.16||abs(d.x)>2.43)return 1.;
   float screen=length(vec2(d.x,(d.y*.79-.62*d.z-.86)*.82));
   float f=smoothstep(1.04,2.43,screen);
   float m=smoothstep(.08,.65,d.y)*(1.-smoothstep(8.,14.,d.z));
   #ifdef SOFT_CUT
    return 1.-m*(1.-f)*.91;
   #else
    return (1.-m)+m*f;
   #endif
 }
 void main(){
   if(uPass>.5){gl_FragColor=vec4(1.);return;}
   vec3 n=normalize(vN),d=vW-uHero;
   float keep=1.;
   if(uHide>.5){
    // Test the nearest silhouette once. A shared mask preserves the
    // foliage when both players pass behind the same wall or crown.
    keep=cover(d);
    if(uCompanion.w>.5)keep=min(keep,cover(vW-uCompanion.xyz));
    #ifndef SOFT_CUT
     if(keep<1.&&hash2(floor(gl_FragCoord.xy)).x>keep)discard;
    #endif
   }
   vec2 swatch=(vW.xz+vW.y*vec2(.63,1.43))*.111;
   vec3 micro=brush(swatch);
   float ao=.99+.047*(micro.b-.49);
   vec3 c=vPigment;
   if(uKind==0.){
    vec3 a=brush(swatch*2.41);
    c*=.953+.061*micro.r+.045*a.g;
    n.xz+=.081*(a.bg-.5);
    if(uTimber>.5){
     // Grain on the long axis, edge polish on the bevel.
     float strip=texture2D(uNoise,vec2(.038,.54)*grainUV+.014*micro.rb).g;
     c*=.956+.076*strip;
     c+=vec3(.046,.028,.007)*smoothstep(.14,.86,abs(n.y))*(1.-abs(n.y));
    }
   }
   if(uKind>0.&&uKind<4.){
    float back=max(0.,dot(-n,uSun));
    c+=vec3(.064,.068,.013)*back;
    ao*=.944+.063*clamp(d.y*.37,0.,1.);
    float leaf=smoothstep(.36,.65,micro.g*.74+.26*micro.r);
    c*=mix(vec3(.845,.948,1.072),vec3(1.04,1.026,.92),leaf);
    n=normalize(n+vec3(micro.r-.5,micro.b-.5,micro.g-.5)*.232);
   }
   vec3 lit=illuminate(c,normalize(n),ao,uKind>0.?.031:.061,uKind>0.?.32:.14);
   if(uKind==1.){
    // Group the canopy in large lit masses. Cool undersides are quieter
    // than the silhouettes of party members and buildings.
    float upper=smoothstep(-.28,.79,n.y+.18*(micro.g-.5));
    lit*=mix(vec3(.633,.768,.966),vec3(.952,.989,.899),upper);
    lit+=mix(vec3(.012,.023,.033),vec3(.023,.016,.012),upper);
   }
   if(uKind>0.)lit+=vec3(.006,.031,.043)*(1.-smoothstep(.05,.52,lit.g));
   if(uNight>.5&&uKind==3.)lit+=vPigment*mix(.23,.061,smoothstep(-.7,.44,n.y));
   if(uNight>.5){
    float glow=smoothstep(.33,.81,c.b)*smoothstep(.25,.73,c.g);
    lit+=c*(glow*.172+.015)*(1.+.09*sin(uTime*.93+vW.x));
    lit=mix(lit,vec3(.265,.27,.525),.113);
    lit=min(lit,vec3(.857,.916,.993));
   }
   if(uChapter==3.&&uKind==0.){
    float dust=smoothstep(.68,.94,n.y+.108*(micro.r-.5))*smoothstep(.34,.82,c.b);
    lit=mix(lit,vec3(.887,.945,.966),.32*dust);
    lit*=mix(vec3(.81,.864,.947),vec3(1.),smoothstep(-.18,.47,n.y));
   }
   if(uChapter==4.){
    float brass=smoothstep(.22,.49,c.r-c.b);
    lit=mix(lit,lit*vec3(.82,.79,.78)+vec3(.025,.032,.046),brass*.85);
   }
   if(uCity>.5&&uKind==3.)lit*=.93;
   if(uKind==3.&&uNight<.5){
    lit=mix(lit,vec3(.51,.64,.34),.09*uCity);
   }
   if(uChapter==4.)lit=mix(lit,vec3(.73,.823,1.),.84*smoothstep(1.09,5.42,uHero.y-vW.y));
   if(uKind==3.&&uCity<.5){
    // Tuck small wildflowers back into the lawn beside the errand.
    float amount=.0;
    for(int i=0;i<3;i++){
     if(uWells[i].z<.5)break;
     amount=max(amount,poolLight(vW.xz,uWells[i]));
    }
    float court=1.-smoothstep(3.8,8.65,length(vW.xz-uCourtLight.xy));
    vec3 leaf=uNight>.5?vec3(.17,.243,.327):vec3(.352,.422,.244);
    if(uChapter==3.)leaf=vec3(.541,.648,.765);
    lit=mix(lit,leaf,min(.77,.128*court+.594*amount));
   }
   // Lit panes and blown glass carry light even under deep eaves. Leave
   // doorframes, ironwork and unlit panes in the ordinary shadow pass.
   int surface=int(floor(.5-100.*vK));
   if(surface==${glaze.pane}||surface==${glaze.light}){
    float bulb=surface==${glaze.light}?1.:0.;
    vec3 warm=mix(lit,c,.46+.24*bulb+.12*uNight);
    warm+=vec3(.119,.072,.014)*(.86+.56*bulb);
    lit=uGrey>.5?vec3(dot(warm,vec3(.26,.59,.15))):warm;
   }
   if((surface==${glaze.prism}||surface==${glaze.pearl})&&uGrey<.5){
    // A cool inner bounce in the ice, a warmer milky edge on pearls.
    float pearl=surface==${glaze.pearl}?1.:0.;
    vec3 N=normalize(n);
    float edge=1.-clamp(abs(dot(N,viewDir)),0.,1.);
    float shine=max(0.,dot(N,normalize(viewDir+uSun)));
    float sky=smoothstep(.41,.76,reflect(-viewDir,N).y);
    lit=mix(lit,c,.18+.14*pearl);
    lit+=mix(vec3(.026,.216,.25),vec3(.183,.082,.112),pearl)*(edge*edge+.56*sky);
    lit+=vec3(.86,.964,1.)*(.17*pow(shine,16.)+.33*pow(shine,68.));
   }
   if(surface==${glaze.brass}&&uGrey<.5){
    vec3 N=normalize(n);
    float gild=pow(max(0.,dot(N,normalize(viewDir+uSun))),26.);
    float edge=1.-min(1.,abs(dot(viewDir,N)));
    float glint=smoothstep(.44,.78,reflect(-viewDir,N).y);
    lit=mix(lit,c,.145)+vec3(1.,.85,.47)*(.34*gild+.117*glint+.108*edge*edge);
   }
   #ifdef SPRING
    if(surface==${glaze.water}||surface==${glaze.stream}||surface==${glaze.foam}){
     // Highlight the eight places where the jets land, independently of
     // the fountain's placement. Fold the lower pool into eighths.
     float flow=uTime*uMotion;
     vec3 aqua=mix(lit,c,surface==${glaze.water}?.31:.56);
     if(surface==${glaze.water}){
      vec2 p=abs(grainUV);
      if(p.x>p.y)p=p.yx;
      float splash=min(length(p-vec2(0.,SPRING)),length(p-vec2(SPRING*.70710678)));
      vec3 wave=brush(grainUV*.478+flow*vec2(.061,-.042));
      float phase=splash*29.-flow*6.42+wave.r*1.92;
      float ring=sin(phase)*.5+.5;
      float crown=(1.-smoothstep(.08,.47,splash))*smoothstep(.66,.99,ring);
      float crest=smoothstep(.56,.98,wave.g*.81+micro.b*.29);
      aqua+=vec3(.73,.98,1.)*(.159*crest+.213*crown+.038);
     }else{
      float fres=1.-min(abs(dot(n,viewDir)),1.);
      float glint=pow(max(dot(normalize(n),normalize(viewDir+uSun)),0.),32.);
      float spray=.5+.5*sin(vW.y*16.+flow*11.+grainUV.x*9.);
      float streak=pow(spray,6.);
      aqua+=vec3(.63,.91,1.)*(.36*glint+.137*fres*fres+.143*streak);
     }
     lit=uGrey>.5?vec3(dot(aqua,vec3(.26,.59,.15))):aqua;
    }
   #endif
   if(uKind==5.)lit+=c*.18;
   if(uKind==8.&&c.r>.72&&c.g>.58)lit=mix(lit,c,.757)+vec3(.118,.064,.004);
   if(uKind==9.){
    // A warm bounce from the rug. The postman's dark eyes stay dark.
    float fill=.42+.31*max(0.,n.y)+.24*max(0.,n.z);
    lit=mix(lit,c*vec3(1.07,1.,.96),fill*.65)+vec3(.015,.022,.022)*fill;
   }
   if(uKind==10.){
    float gel=smoothstep(.36,.62,c.b-c.r)*smoothstep(.48,.66,c.b);
    lit=mix(lit,c,.247+.133*max(n.y,0.));
    lit=jellyLight(lit,n,gel);
   }
   if(uKind==7.)lit=mix(lit,c,.731)+vec3(.132,.019,0.);
   if(uKind==6.)lit+=vec3(.3,.156,.025)*smoothstep(.56,.8,c.r);
   if(uUnderfoot>.5&&n.y>.56){
    vec2 footprint=(vW.xz-uFeetOrigin)/uFeetWidth+.5;
    if(max(abs(footprint.x-.5),abs(footprint.y-.5))<.5&&d.y<.49)lit*=1.-.53*texture2D(uFeet,footprint).a;
    lit=inlay(settle(lit,vW.xz));
   }
   gl_FragColor=vec4(lit,keep);
 }`
 const terrainVS=vs+`
 attribute vec4 ink;
 void main(){emit(position,normal,ink.rgb,ink.a);}`
 const turfFS=light+inkPass+`
 uniform vec3 uLawn;
 uniform float uCity;
 uniform vec3 uGold;
 uniform vec3 uDark;
 uniform vec3 uEarth;
 uniform vec3 uSand;
 uniform vec3 uPave;
 uniform sampler2D uFields;
 uniform float uSceneAge;
 uniform vec4 uArenas[5];
 uniform sampler2D uCourt;
 uniform sampler2D uFeet;
 uniform sampler2D uAlter;
 uniform vec2 uFeetOrigin;
 uniform float uFeetWidth;
 // Alpha holds the seamless distance to a cellular edge at 32 px per cell.
 // Mip filtering removes tiny grains without aliasing at overview scale.
 float cells(vec2 p){return texture2D(uNoise,p*(1./16.)).a;}
 void main(){
   if(uPass>.5){gl_FragColor=vec4(1.);return;}
   #ifdef CLOUD_CLIFFS
   if(vK>5.26)discard;
   #endif
   vec2 p=vW.xz,uv=loc(p);
   vec4 surface=texture2D(uFields,uv);
   vec4 dye=texture2D(uContact,uv);
   vec3 marks=texture2D(uAlter,uv).rgb;
   vec3 n=normalize(vN);
   vec3 coarse=brush(p*.039),med=brush(p*.153),fine=brush(p*.474);
   float scatter=med.y*.36+fine.r*.39+coarse.y*.25;
   float path=1.-smoothstep(.36,.57,surface.r+(scatter-.5)*.49);
   path=max(path,smoothstep(.065,.88,dye.g+(scatter-.5)*.23));
   float plaza=1.-smoothstep(.42,.566,surface.g+.125*(med.r-.5));
   float shore=1.-smoothstep(.48,.69,surface.b+.078*(med.g-.5));
   float yellow=smoothstep(.216,.831,.806*coarse.r+.194*med.r);
   vec3 lawn=mix(uDark,uLawn,.322+.678*smoothstep(.128,.61,coarse.g*.729+med.g*.271));
   lawn=mix(lawn,uGold,yellow*.755);
   float tip=smoothstep(.67,.91,med.b*.44+fine.g*.56);
   lawn*=.959+.082*fine.b+.088*(scatter-.48)+.033*tip;
   vec2 glint=p*vec2(12.,20.)+vec2(.18*med.g,.28*med.r);
   vec2 blade=fract(glint)-.5,bd=hash2(floor(glint));
   blade.x+=blade.y*(bd.y-.5)*1.5;
   float grain=(1.-smoothstep(.04,.224,length(blade*vec2(1.,.39))))*smoothstep(.48,.72,bd.x);
   lawn+=vec3(.043,.042,.008)*grain;
   // The nine-neighbour grit test matters only where a dirt path is
   // exposed. Keep the same blend at both feathered pavement edges.
   vec3 hue=lawn;
   if(path>0.&&plaza<1.){
    vec3 soil=mix(uEarth,uSand,.34*med.g+.63*coarse.b);
    float grit=cells(p*3.35+med.rg*.48);
    float fleck=(1.-smoothstep(.015,.086,grit))*smoothstep(.41,.6,med.r);
    soil*=.99+.034*med.b+.04*(fine.b-.45)-.054*fleck+.021*(coarse.r-.5);
    hue=mix(lawn,soil,path);
   }
   if(plaza>0.){
    vec2 q=mat2(.85,.53,-.53,.85)*p*mix(1.,.815,uCity);
    q.y*=1.338;
    q+=.076*(med.xy-.5);
    q.x+=floor(q.y)*.5;
    vec2 g=fract(q);
    vec2 seed=hash2(floor(q));
    // Recessed mortar and bevels. Warp before staggering the courses.
    float radius=.069+.048*seed.y;
    vec2 dist=(.5-abs(g-.5))*vec2(1.,.747);
    vec2 corner=max(radius-dist,0.);
    float joint=max(0.,min(min(dist.x,dist.y),radius-length(corner)));
    float bevel=smoothstep(.004,.024,joint)*(1.-smoothstep(.023,.078,joint));
    vec2 edge=(g-.5)*(1.-smoothstep(vec2(.02),vec2(.089),dist));
    n.xz+=mat2(.85,-.53,.53,.85)*edge*.484*plaza;
    vec3 pave=uPave*(.893+.141*seed.x+.067*med.r+.043*(fine.g-.5));
    pave*=mix(vec3(.709,.691,.707),vec3(1.),smoothstep(.0,.035,joint));
    pave+=vec3(.066,.059,.049)*bevel;
    float moss=(1.-smoothstep(.031,.115,joint))*smoothstep(.5,.72,scatter);
    if(plaza>.005&&uCity<.5){
      vec4 puck=vec4(0.);
      for(int j=0;j<5;j++){
       vec4 mark=uArenas[j];
       vec2 rel=(p-mark.xy)/mark.z;
       if(dot(rel,rel)<1.24)puck=vec4(rel,mark.w,1.);
      }
      if(puck.w>.5){
       float d=length(puck.xy);
       vec2 offset=vec2(mod(puck.z,2.),floor(puck.z*.5))*.5+.25;
       vec2 tuv=offset+clamp(puck.xy+vec2(med.rg-.5)*.003,-.993,.993)*.25;
       vec3 stamp=texture2D(uCourt,tuv,-.43).rgb;
       float glaze=.942+med.b*.052+.052*(fine.g-.5)+.071*(scatter-.5);
       if(uChapter==3.){
        vec3 waves=brush(p*.069+vec2(.01,-.016)*uTime*uMotion);
        glaze+=.085*(waves.g-.48);
       }
       if(uChapter==2.)glaze+=.11*sin(d*17.-uTime*1.24)*smoothstep(.6,.96,d)*uMotion;
       float w=1.-smoothstep(.898,1.032,d+(scatter-.55)*.136);
       float quiet=1.-smoothstep(.374,.89,d);
       vec3 chalk=mix(stamp,vec3(dot(stamp,vec3(.265,.602,.133))),.116);
       vec3 court=mix(chalk*glaze,uPave*.89,.147+.322*quiet);
       float release=smoothstep(.62,.732,d)*(1.-smoothstep(.753,.983,d));
       if(length(p-uCourtLight.xy)<uCourtLight.z*.72)court+=release*vec3(.167,.125,.046)*uCourtLight.w;
       pave=mix(pave,court,w);
       moss*=(1.-w*.94);
      }
    }
    if(uCity>.5){
     vec2 v=p-vec2(100.,92.576);
     float r=length(v);
     float phi=atan(v.x,v.y+.0001);
     float a=mod(phi+.39269908,.78539816)-.39269908;
     vec2 l=abs(vec2(sin(a),cos(a)))*r;
     float gold=1.-smoothstep(.039,.073,min(abs(r-3.19),abs(r-2.554)));
     float band=(1.-smoothstep(.244,.286,abs(r-2.873)));
     float inset=1.-smoothstep(.053,.095,abs(l.x)+abs(r-2.871)*.731-.086);
     // Rounded petal mosaic in the plaza, fitted between two brass inlays.
     float petal=1.-smoothstep(.89,1.,length((l-vec2(0.,1.469))*vec2(2.37,1.18)));
     float heart=1.-smoothstep(.49,.558,r);
     vec3 glaze=mix(vec3(1.,.756,.419),vec3(.58,.729,.711),band);
     glaze=mix(glaze,vec3(1.08,.926,.627),step(2.45,r)*inset);
     glaze=mix(glaze,vec3(1.066,.769,.341),gold);
     glaze=mix(glaze,vec3(.97,.794,.487),petal*(1.-heart));
     float rim=1.-smoothstep(.025,.099,abs(r-.517));
     glaze=mix(glaze,vec3(.556,.762,.737),rim);
     pave=mix(pave,vec3(.984,.833,.678)*(.93+.18*seed.x+.08*(fine.y-.5)),.39);
     // A broad pale landing under the party. Inlaid brass is confined to
     // the perimeter. The opening faces the bell, even on a return visit.
     float quiet=1.-smoothstep(1.7,3.7,r);
     float outward=smoothstep(.945,.977,dot(v/max(.001,r),vec2(.811,-.585)));
     float decor=max(gold,band)*(1.-outward);
     pave=mix(pave,vec3(.928,.823,.672)*(.969+.05*seed.x+.035*med.r),.74*quiet);
     pave=mix(pave,glaze*(.927+.087*med.g),.64*decor+.086*petal+.052*rim);
     float shaft=(1.-smoothstep(.6,1.36,abs(v.x-6.16)))*(1.-smoothstep(1.5,3.8,abs(v.y+5.376)));
     pave=mix(pave,vec3(1.,.877,.574),shaft*.62);
     moss*=.156;
    }
    hue=mix(hue,mix(pave,lawn,moss),plaza);
   }
   float beach=uChapter==1.?1.-smoothstep(.5,.99,surface.b):shore;
   hue=mix(hue,uSand*(.93+.12*fine.g),beach*(uChapter==1.?.95:.58));
   hue=mix(hue,uEarth*.63,smoothstep(.29,.67,1.-n.y));
   hue=mix(hue,vec3(.57,.34,.16),marks.r*.85);
   hue=mix(hue,vec3(.68,.9,.95),marks.g*.85);
   float contact=surface.a*smoothstep(.09,.72,uSceneAge);
   float ao=(1.-.461*dye.r)*(1.-.465*contact);
   n.xz+=vec2(fine.b-.5,fine.r-.5)*.086+vec2(med.g-.5,med.b-.5)*.102;
   vec3 lit=illuminate(hue,normalize(n),ao,.024,.18);
   lit*=.96;
   if(uCity>.5){
    // Filter high-frequency foliage shadows at the quiet centre only.
    float court=1.-smoothstep(1.25,3.3,distance(p,vec2(100.,92.576)));
    lit=mix(lit,vec3(.949,.842,.704),.282*court);
   }
   if(uChapter==3.)lit=mix(lit,vec3(.502,.666,.802),.135);
   if(uChapter==2.)lit*=vec3(.85,.856,.945);
   #ifdef CLOUD_CLIFFS
   {
    vec2 sc=vec2(p.x-p.y*.24,vW.y*.66+p.y*.51);
    vec3 srf=brush(sc*.043);
    vec3 rock=mix(vec3(.48,.347,.565),vec3(.994,.69,.368),.7*srf.y+.31*srf.b);
    rock*=.747+.334*shade();
    lit=mix(lit,rock,smoothstep(.008,.184,vK));
    lit=mix(lit,vec3(.74,.83,1.),.91*smoothstep(.81,4.71,vK));
    if(vK>3.9&&hash2(gl_FragCoord.xy).x<smoothstep(3.9,5.26,vK))discard;
   }
   #endif
   vec2 foot=(p-uFeetOrigin)/uFeetWidth+.5;
   if(max(abs(foot.x-.5),abs(foot.y-.5))<.5){
    float c=texture2D(uFeet,foot).a;
    lit*=1.-vec3(.59,.586,.503)*c;
   }
   lit+=vec3(1.,.29,.009)*marks.r*marks.r*(.25+.18*sin(uTime*9.+vW.x*3.));
   vec2 mid=p-uCourtLight.xy;
   if(uCity<.5&&uCourtLight.z>0.){
    float rr=dot(mid,mid);
    float quiet=1.-smoothstep(6.,38.,rr);
    // Preserve the ambient hue while easing little, high-contrast marks
    // in the centre. A small warm clearing frames the first two slimes.
    if(uChapter==0.)lit+=vec3(.053,.024,.004)*quiet;
    if(uChapter==3.)lit-=vec3(.025,.022,.012)*quiet;
   }
   lit=inlay(settle(lit,p));
   gl_FragColor=vec4(lit,1.);
 }`
 const waterVS=vs+`
 attribute vec4 ink;
 #ifdef CHANNEL18
 uniform float uChannel;
 #endif
 void main(){
   vec3 p=position;
   float wobble=sin(p.x*2.+uTime*1.74)+cos(p.z*2.1+uTime*1.31)+sin(4.*p.z+uTime*.74+p.x);
   p.y+=wobble*.017*(1.-ink.y);
   #ifdef CHANNEL18
   emit(p,normal,ink.rgb+vec3(1.87*(1.-uChannel),0.,0.),ink.a);
   #else
   emit(p,normal,ink.rgb,ink.a);
   #endif
 }`
 const waterFS=light+inkPass+`
 uniform float uCity;
 uniform vec3 uWaterA,uWaterB;
 uniform vec4 uRipples[4];
 // A pair of broken crests travels with the surface, under the landing
 // cues. A timber deck, a rock or a frozen pool can interrupt the wake.
 float wake(vec2 p,float grain){
   float mark=0.;
   for(int i=0;i<4;i++){
    vec4 s=uRipples[i];
    if(s.w<=0.)break;
    vec2 d=p-s.xy;
    if(dot(d,d)>6.25)continue;
    float r=length(d);
    vec2 face=d/max(.015,r);
    float reach=dot(face,vec2(.819,.574));
    float a=1.-smoothstep(.013,.063,abs(r-s.z+grain*.042));
    float b=1.-smoothstep(.004,.046,abs(r-s.z*.64+grain*.031));
    float arc=a*smoothstep(.18,.68,abs(reach))+.72*b*smoothstep(.34,.74,-reach);
    mark=max(mark,s.w*arc);
   }
   return mark;
 }

 uniform sampler2D uAlter;
 // Advect both axes through two moving noise bands. The edge pattern
 // follows the flow, so it can ripple without a per-pixel lattice search.
 float filigree(vec2 uv,vec3 a,vec3 b){
   vec2 bend=.822*(a.rg-.5)+.152*(b.gr-.5);
   vec2 wave=vec2(sin(uv.y*.97+uTime*.63),cos(uv.x*.96-uTime*.72));
   return texture2D(uNoise,(uv*1.12+bend+.217*wave)*(1./16.)).a;
 }
 void main(){
   vec2 p=vW.xz;float t=uTime,edge=vPigment.x;
   vec3 tint=texture2D(uAlter,loc(p)).rgb;
   vec2 uv=vec2(.81*p.x,.99*p.y)+vec2(t*.12,t*-.32);
   vec3 a=brush(uv*.11),b=brush(uv*.25-vec2(0.,t*.1));
   float depth=smoothstep(.0,3.5,-edge+.64*(a.r-.5));
   float vein=filigree(uv,a,b);
   float lines=(1.-smoothstep(.006,.079,vein))*(.17+.79*smoothstep(.27,.69,b.b));
   float w=sin(6.*p.y+1.3*sin(3.*p.x)+t*2.+b.r*3.);
   float foam=1.-smoothstep(.0,.135,abs(edge+.21+.11*w+.18*(a.r-.5)));
   foam+=.62*(1.-smoothstep(.0,.072,abs(edge+.63+.24*w)))*smoothstep(.44,.85,b.g);
   vec3 pigment=mix(uWaterA,uWaterB,depth*.87+.13*a.b);
   vec3 n=normalize(vec3((b.r-.5)*.44,1.,(a.r-.5)*.53));
   vec3 c=illuminate(pigment,n,.98,.069,.27);
   c+=vec3(.039,.178,.203)*lines+.027*w;
   c=mix(c,vec3(.91,1.,.98),clamp(foam*(.61+.28*smoothstep(.24,.75,a.r))+.52*lines*smoothstep(.551,.79,a.r),0.,1.));
   #ifdef CHANNEL18
    // A reflected morning sky inside the cloud causeway. Keep the ford
    // sufficiently dark to distinguish its moving end from the bank.
    if(uChapter==4.)c=mix(c,vec3(.541,.719,.836)+vec3(.19)*smoothstep(.31,.77,a.g),.64);
    c*=.948+.041*depth;
   #endif
   if(uCity>.5)c=mix(c,pigment,.169);
   float frozen=max(tint.g,uChapter==3.&&vPigment.y>.45?1.:0.);
   c=mix(c,mix(vec3(.41,.77,.94),vec3(.94,1.,1.),.22+lines*.63),frozen);
   if(uRipples[0].w>0.&&frozen<.2){
    float crest=wake(p,b.r-.5)*smoothstep(.03,.22,-edge);
    c=mix(c,vec3(.899,1.,.99),.89*crest);
   }
   c+=vec3(.44,.462,.69)*tint.b;
   if(frozen>.34&&uChapter==3.)c=mix(c,vec3(.481,.764,.912),.147+.077*a.r);
   c=settle(c,p);
   float fringe=1.-smoothstep(-.16,.16,edge+.063*(b.g-.5));
   if(fringe<.01)discard;
   gl_FragColor=vec4(vPigment.y>.45?inlay(c):c,(vPigment.y>.45?.74:.955)*fringe);
 }`

 // Stored as authored sRGB. Art direction is also used for the offline
 // terrain export. The last entry is the warm or cool reflected ground.
 const plaza=['79af47','c1c752','27694a','c9824b','f4daab','e6bc93','3cb7ad','147789','ffe5be','849aaa','93b6b2','815e50']
 const tones=[
  ['82ba3f','d3c448','31865b','bb7745','f0c17c','bfa382','41c9ac','19778b','ffe8cf','869bab','96bc9d','795946'],
  ['8bb656','e0c570','428e70','d09a69','f6e0b3','e2c798','30d6bf','107f9c','fff3dc','829faf','92d6d3','72534d'],
  ['386985','649e99','282e54','6c5482','b48dac','76669b','299aaf','342c67','e8cdff','8593c7','6966a5','453260'],
  ['c6e2f3','e8f5f6','89afd3','85aecb','d9eef7','96b6d4','57c5d9','25689f','fff2e9','889ec4','badcef','475b7e'],
  ['78b9a0','ded083','528c92','bf945d','ebcc92','b2b6c7','81c9d9','588bbb','fff1d6','839aba','c8d6ea','725861']
 ]
 const vec=code=>new T.Vector3(...Sculpt.rgb(code))
 function tex(a,w,h,lin=true){
  const t=new T.DataTexture(a,w,h,T.RGBAFormat)
  t.magFilter=t.minFilter=lin?T.LinearFilter:T.NearestFilter
  t.needsUpdate=true;return t
 }
 // Tiles wrap in both axes. Bake the distance once for the whole world,
 // in unused texture storage shared by pebble paths and refracted light.
 function cells(a,w){
  const n=16,step=w/n,rand=Atlas.rng(58392)
  const x=new Float32Array(n*n),z=new Float32Array(n*n)
  for(let j=0;j<n*n;j++){
   x[j]=.17+.66*rand()
   z[j]=.17+.66*rand()
  }
  const dx=new Float32Array(9),dz=new Float32Array(9)
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){
   let h=0
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const q=((v+j+n)%n)*n+(u+i+n)%n
    dx[h]=x[q]+i;dz[h++]=z[q]+j
   }
   for(let j=0;j<step;j++){
    let k=((v*step+j)*w+u*step)*4+3
    const y=(j+.5)/step
    for(let i=0;i<step;i++){
     const t=(i+.5)/step
     let nearest=8,next=8
     for(let l=0;l<9;l++){
      const du=dx[l]-t,dv=dz[l]-y,r=du*du+dv*dv
      if(r<nearest){next=nearest;nearest=r}
      else if(r<next)next=r
     }
     a[k]=Math.min(255,Math.round(255*(Math.sqrt(next)-Math.sqrt(nearest))))
     k+=4
    }
   }
  }
 }
 function paintNoise(){
  const w=512,a=new Uint8Array(w*w*4),rand=Atlas.rng(938145)
  const source=new Float32Array(w*w)
  for(let i=0;i<w*w;i++)source[i]=rand()
  const get=(x,z,n)=>source[(x&(n-1))+(z&(n-1))*w]
  function soft(a,b,n){
   let x=a*n,z=b*n,u=Math.floor(x),v=Math.floor(z)
   x=Atlas.smooth(x-u);z=Atlas.smooth(z-v)
   return (1-z)*((1-x)*get(u,v,n)+x*get(u+1,v,n))+z*((1-x)*get(u,v+1,n)+x*get(u+1,v+1,n))
  }
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
   const x=i/w,z=j/w,k=(i+j*w)*4,u=x+z,v=x-z
   const n=soft(x,z,8)*.58+soft(x,z,32)*.29+soft(u,v,64)*.13
   const m=soft(v+.33,z+.7,16)*.46+soft(x-.32,z+.57,64)*.35+soft(v,u,128)*.19
   const h=soft(x,v,64)*.35+soft(x+1.6*n*.039,z,128)*.29+soft(u,-z+.06*m,256)*.24+source[i+j*w]*.12
   for(let j=0;j<3;j++)a[k+j]=Math.round(255*Atlas.clamp(.5+([n,m,h][j]-.5)*1.54))
  }
  cells(a,w)
  const t=tex(a,w,w)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter
  return t
 }
 // Project the bases of fixed masonry into the spare ground channel.
 // This is a one-time bake, at the same resolution as the paths. Moving
 // actors and breakable props deliberately have no permanent imprint.
 function groundContacts(fields,batches){
  const {Q,N,H}=Atlas
  function base(p,w,d,dx=0,dz=0,round=false){
   const c=Math.cos(p.a),s=Math.sin(p.a)
   const x=p.x+dx*p.sx*c+dz*p.sz*s,z=p.z+dz*p.sz*c-dx*p.sx*s
   w*=p.sx;d*=p.sz
   const blur=.25+Math.min(.296,.227*Math.min(w,d))
   const rx=Math.abs(w*c)+Math.abs(d*s)+blur,rz=Math.abs(w*s)+Math.abs(d*c)+blur
   const j1=Math.min(H,Math.ceil((z+rz)*Q)),i1=Math.min(N,Math.ceil((x+rx)*Q))
   const i0=Math.max(0,Math.floor((x-rx)*Q))
   for(let j=Math.max(0,Math.floor((z-rz)*Q));j<j1;j++){
    const v=j/Q-z
    for(let i=i0;i<i1;i++){
     const u=i/Q-x,a=Math.abs(c*u-s*v),b=Math.abs(c*v+s*u)
     const dist=round?Math.sqrt(a*a+b*b)-w:Math.max(a-w,b-d)
     if(dist>=blur)continue
     const k=(j*N+i)*4+3,t=Math.min(1,(blur-dist)/(blur+.089))
     fields[k]=Math.max(fields[k],Math.round(255*t*t*(3-2*t)))
    }
   }
  }
  for(const [key,rows] of Object.entries(batches)){
   for(const p of rows){
    if(p.spin||p.hidden)continue
    switch(key){
     case 'arch': base(p,.806,.729,-2.31);base(p,.806,.729,2.31);break
     case 'pillar':case 'ruin':case 'spire':base(p,.816,.719);break
     case 'lowwall':case 'wall':base(p,1.46,.442);break
     case 'chest':base(p,.835,.56);break
     case 'landmarkFont':base(p,1.997,1.997,0,0,true);break
     case 'landmarkGuild':base(p,2.851,2.017);base(p,1.54,.737,0,2.809);break
     case 'landmarkHome0':case 'landmarkHome1':case 'landmarkHome2':
     case 'landmarkHome3':case 'landmarkHome4':case 'landmarkForge':
      base(p,2.162,1.566);break
     case 'landmarkLibrary':base(p,1.553,1.553,0,0,true);break
     case 'landmarkHome':base(p,2.15,2.15,0,0,true);break
     case 'snowman':base(p,.686,.686,0,0,true);break
     case 'shell':base(p,.399,.253,0,.26);break
     case 'coral':case 'reef':case 'hibiscus':base(p,.386,.386,0,0,true);break
     case 'landmarkLamp':base(p,.311,.311);break
    }
   }
  }
 }
 function pigment(s,landscape,baseNoise){
  const {N,H}=Atlas,area=s.chapter,colors=s.city?plaza:tones[area],u={}
  const fields=new Uint8Array(N*H*4),imprint=new Uint8Array(N*H*4)
  const {water,track,stone}=s.samples
  for(let i=0;i<water.length;i++){
   fields[i*4]=Math.round(255*Atlas.clamp(.5+track[i]*.27))
   fields[i*4+1]=Math.round(255*Atlas.clamp(.5+stone[i]*.19))
   fields[i*4+2]=Math.round(255*Atlas.clamp(.5+water[i]*(area===1?.048:.144)))
  }
  groundContacts(fields,landscape.batches)
  const add=(name,value)=>u['u'+name]={value}
  ;['Lawn','Gold','Dark','Earth','Sand','Pave','WaterA','WaterB','LightHue','Fill','Mist','Bounce'].forEach((name,i)=>add(name,vec(colors[i])))
  const data={City:+!!s.city,SceneAge:1,Gust:new T.Vector3(0,0,-10),Time:0,Grey:0,Pass:0,Chapter:area,Motion:1,Glow:0,Night:area===2?1:0,ShadowPixel:1/1536,TexelWorld:.02,Depth:null,Feet:null,FeetWidth:36,
   Court:Courts.create(s),Arenas:Courts.placement(s),
   Warnings:null,Inlay:new T.Vector3(),FeetOrigin:new T.Vector2(),Light:new T.Matrix4(),Sun:new T.Vector3(.57,1,-.53).normalize(),
   SpellCount:0,Spells:Array.from({length:4},()=>new T.Vector4()),SpellHue:Array.from({length:4},()=>new T.Vector3()),
   Ripples:Array.from({length:4},()=>new T.Vector4(0,0,0,0)),
   Wells:Array.from({length:3},()=>new T.Vector4(0,0,0,0)),CourtLight:new T.Vector4(-100,-100,0,0),Reflection:new T.Vector4(0,0,0,0),
   Hero:new T.Vector3(),Companion:new T.Vector4(0,0,0,0),Flare:new T.Vector3(),Hit:new T.Vector3(),Noise:baseNoise,Contact:tex(landscape.dapple,N,H),Fields:tex(fields,N,H),Alter:tex(imprint,N,H)}
  for(const [k,v] of Object.entries(data))add(k,v)
  return u
 }
 function form(u,key){
  const crown=/^(tree|bush|fern|grass|sprout|flowers|cap)/.test(key)
  const kind=/^(flowers|cap|crystal)/.test(key)?3:key==='coin'?5:key==='landmarkBell'?6:key==='coal'?7:key==='amberPane'?8:key==='picnic'?9:key==='courier'?10:crown?1:0
  const hide=/^(tree|arch|ruin|spire|pillar|wall|crystal|landmark|sails|wheel|amberPane)/.test(key)
  const soft=hide&&!!u.uCovered?.value
  const defines=soft?{SOFT_CUT:1}:key==='goldWheat'?{BARLEY:1}:{}
  if(key==='landmarkFont'||key==='carp')defines.SPRING=CityKit.spring.radius(1).toFixed(6)
  return new T.ShaderMaterial({vertexShader:foliage,fragmentShader:leafFS,alphaToCoverage:soft,defines,uniforms:{...u,uKind:{value:kind},uTimber:{value:+/^(plank|trim|beam|bridgeEnd|pier)$/.test(key)},uHide:{value:+hide},uUnderfoot:{value:+/^(block|plank|paver|trim|beam|threshold|bridgeEnd)$/.test(key)}},side:T.DoubleSide})
 }
 function channel(u){
  const shader=new T.ShaderMaterial({vertexShader:waterVS,fragmentShader:waterFS,
   defines:{CHANNEL18:1},uniforms:{...u,uChannel:{value:1}},transparent:true,depthWrite:false,side:T.DoubleSide})
  shader.forceSinglePass=true
  return shader
 }
 function terrain(s,u){
  const T=THREE,{N,H,Q}=Atlas,{ground,water,pool,waveY}=s.samples
  const landMat=new T.ShaderMaterial({vertexShader:terrainVS,fragmentShader:turfFS,uniforms:u,side:T.DoubleSide,defines:s.chapter===4?{CLOUD_CLIFFS:1}:{}})
  const riverMat=new T.ShaderMaterial({vertexShader:waterVS,fragmentShader:waterFS,uniforms:u,transparent:true,side:T.DoubleSide})
  riverMat.forceSinglePass=true
  const tiles=new T.Group(),size=40
  const vertices=(size+1)**2,indices=new Uint16Array(size*size*6)
  for(let j=0,i=0;j<size;j++)for(let k=0;k<size;k++){
   const a=j*(size+1)+k,b=a+size+1
   indices[i++]=a;indices[i++]=b;indices[i++]=a+1;indices[i++]=b;indices[i++]=b+1;indices[i++]=a+1
  }
  const normals=new Float32Array(N*H*3)
  for(let j=0;j<N*H;j++){
   const u=ground[j%N?j-1:j]-ground[j%N===N-1?j:j+1],v=ground[j<N?j:j-N]-ground[j>=N*(H-1)?j:j+N],l=Math.sqrt(u*u+v*v+.25)
   normals[j*3]=u/l;normals[j*3+1]=.5/l;normals[j*3+2]=v/l
  }
  function patch(col,row,wet){
   const positions=new Float32Array(vertices*3),normal=new Float32Array(vertices*3)
   const pens=new Float32Array(vertices*4)
   let nearby=false
   const sub=wet?[]:indices
   for(let j=0,k=0;j<=size;j++)for(let i=0;i<=size;i++,k++){
    const g=(row+j)*N+col+i
    positions[k*3]=(col+i)/Q;positions[k*3+1]=wet?waveY[g]+.012:ground[g];positions[k*3+2]=(row+j)/Q
    if(s.book.abyss?pool[g]<.79:water[g]<1.1)nearby=true
    if(wet){
     pens[k*4]=water[g];pens[k*4+1]=pool[g]<.67?1:0
     normal[k*3+1]=1
     if(i<size&&j<size&&water[g]<.86&&(!s.book.abyss||pool[g]<.64)){
      const b=k+size+1
      sub.push(k,b,k+1,b,b+1,k+1)
     }
    }else{
     if(s.book.abyss)pens[k*4+3]=Math.max(0,s.samples.floor[g]-ground[g])
     for(let m=0;m<3;m++)normal[k*3+m]=normals[g*3+m]
    }
   }
   if(!sub.length)return
   const g=new T.BufferGeometry()
   for(const [name,array,n] of [['position',positions,3],['normal',normal,3],['ink',pens,4]])g.setAttribute(name,new T.BufferAttribute(array,n))
   g.setIndex(new T.BufferAttribute(wet?new Uint16Array(sub):sub,1))
   const m=new T.Mesh(g,wet?riverMat:landMat)
   if(wet){m.renderOrder=2;m.layers.set(2)}
   else{m.layers.set(0);m.layers.enable(1)}
   m.matrixAutoUpdate=false;tiles.add(m)
   if(!wet&&nearby)patch(col,row,true)
  }
  for(let j=0;j<H-1;j+=size)for(let i=0;i<N-1;i+=size)patch(i,j,false)
  if(!s.book.abyss){
   // A coarser 40 m apron keeps the world edge outside the farthest view.
   // All edges on the playable side share the 0.25 m survey spacing.
   function extend(x,z,dx,dz,nx,nz){
    const vec=[],rgb=[],index=[],waterPos=[],waterInk=[],waterIdx=[]
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
     const ax=x+dx*i/nx,az=z+dz*j/nz,b=Atlas.margin(s,ax,az)
     const k=j*(nx+1)+i
     vec.push(ax,b.ground,az);rgb.push(0,0,0,0)
     waterPos.push(ax,b.waveY+.012,az);waterInk.push(b.water,0,0,0)
     if(i<nx&&j<nz){
      const d=k+nx+1
      index.push(k,d,k+1,d,d+1,k+1)
      if(b.water<2.84)waterIdx.push(k,d,k+1,d,d+1,k+1)
     }
    }
    function slot(pos,pen,idx,wet){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('ink',new T.Float32BufferAttribute(pen,4))
     g.setIndex(idx);g.computeVertexNormals()
     const m=new T.Mesh(g,wet?riverMat:landMat)
     if(wet){m.layers.set(2);m.renderOrder=2}
     else m.layers.enable(1)
     m.matrixAutoUpdate=false;tiles.add(m)
    }
    slot(vec,rgb,index,false)
    if(waterIdx.length)slot(waterPos,waterInk,waterIdx,true)
   }
   for(let i=0;i<200;i+=20)for(let z of [-40,180])extend(i,z,20,40,80,40)
   for(let i=0;i<180;i+=20)for(let x of [-40,200])extend(x,i,40,20,40,80)
   for(let x of [-40,200])for(let z of [-40,180])extend(x,z,40,40,40,40)

  }
  return tiles
 }
 return {plaza,vs,light,jellyLight,spellLight,depthFilter,shadowKernel,inkPass,tex,paintNoise,pigment,form,terrain,tones,channel}
})()
