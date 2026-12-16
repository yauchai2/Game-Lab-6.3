'use strict'
// Shadow roots keep the camera panel at device resolution in the full game.
const portraitStyle=`
:host{display:block;position:relative;height:100%;width:100%;font-family:ui-rounded,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;font-weight:700;font-size:16px;line-height:1.45;color:#4c2d21;--ink:#4c2d21;--paper:#fff7e8;--muted:#805637;--edge:#ffffffaa;--shade:#6b361624;--y:clamp(18px,4vw,72px);user-select:none;-webkit-user-select:none;color-scheme:light}
*{box-sizing:border-box;outline-offset:5px;-webkit-tap-highlight-color:transparent}
[hidden]{display:none!important}
button,input,select{font:inherit;color:inherit;border:none;line-height:1.3;margin:0;cursor:pointer;min-width:0;touch-action:manipulation}
button{border-radius:100px;display:inline-flex;align-items:center;justify-content:center;padding:0;gap:7px;background:transparent;position:relative;transition:translate .15s,box-shadow .2s ease,background .17s,color .16s}
button:disabled{opacity:.38;cursor:default}
button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #076dbf}
svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none;pointer-events:none}
@media(hover:hover){button:enabled:hover{translate:0 -2px;filter:brightness(1.035)}button.soft:hover{background:#fff8e9}button.mild:hover{background:#fff5}}
button:enabled:active{translate:0 2px;transition:none}
main{position:absolute;inset:0;isolation:isolate;overflow:hidden;background:var(--base)}
main::before{position:absolute;inset:0;content:"";z-index:-1;background:radial-gradient(ellipse at 51% 46%,var(--sun),transparent 68%),linear-gradient(160deg,#ffffff26,transparent 51%,#9a35140b)}
main.white{background:white}
.white::before,.white .floor,.white .stars,.white .ring{display:none}
.stage{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;cursor:grab;touch-action:none}
.stage.drag{cursor:grabbing}
.stage canvas{pointer-events:none;position:relative;width:var(--size);height:var(--size);flex:none;grid-area:1 / 1}
.floor{position:absolute;height:calc(var(--r)*.069);width:calc(var(--r)*.62);border-radius:50%;background:color-mix(in srgb,var(--accent) 31%, transparent);filter:blur(.7px);mix-blend-mode:multiply}
.stars{position:absolute;inset:0;pointer-events:none}
.stars i{position:absolute;display:block;background:var(--edge);width:var(--s);height:var(--s);clip-path:polygon(50% 0,58% 28%,68% 41%,100% 50%,70% 59%,59% 69%,50% 100%,41% 68%,30% 60%,0% 50%,29% 41%,40% 30%);animation:twinkle 5s infinite ease-in-out alternate}
@keyframes twinkle{to{transform:scale(.68) rotate(12deg);opacity:.53}}
.ring{position:absolute;inset:auto auto 0;width:min(91vh,91vw);height:min(91vh,91vw);border:1.2px solid #fff4;border-radius:50%;top:49%;left:50%;transform:translate(-50%,-50%);mask:linear-gradient(transparent,#000 13%,#000 60%,transparent 90%);pointer-events:none}
header,.tools{position:absolute;top:max(env(safe-area-inset-top),clamp(18px,4.2vh,52px));display:flex;align-items:center;gap:10px}
header{left:var(--y);font-size:clamp(15px,1.2vw,21px);height:45px;letter-spacing:.06em;pointer-events:none}
header svg{width:38px;height:38px;filter:drop-shadow(0 2px 0 #c8762766)}
.tools{right:var(--y)}
.soft,.solid{background:var(--paper);box-shadow:0 3px 0 #82441724,inset 0 1px 0 #fff,0 4px 14px #5727100b;min-height:44px;min-width:44px}
.soft{background:#fff8e9cf}
.soft[aria-pressed=true],.solid{background:var(--accent);color:#fff;box-shadow:0 3px 0 color-mix(in srgb,var(--accent) 65%,#291305 35%),inset 0 1px 0 #fff3,0 4px 14px #57271010}
.solid{padding:0 21px;font-size:15px}
.tools .soft[aria-pressed=true]{background:#fff;color:var(--accent);outline:2px solid var(--accent);outline-offset:2px}
.saveMenu{position:absolute;right:0;top:58px;z-index:2;border-radius:23px;background:var(--paper);box-shadow:0 5px 0 var(--shade),0 13px 37px #522f1521;padding:13px;min-width:226px}
.saveMenu p{font-size:12px;letter-spacing:.06em;color:var(--muted);margin:6px 12px 9px}
.saveMenu button{display:flex;width:100%;justify-content:flex-start;gap:14px;min-height:50px;padding:9px 14px;border-radius:12px;text-align:left;font-size:15px}
.saveMenu button:hover{background:#d4863b12}
.swatch{display:inline-block;width:30px;height:30px;border-radius:50%;background:#fff;border:2px solid #dab990;flex:none}
.grid{background:repeating-conic-gradient(#d8cec2 0% 25%,#fff 0% 50%) 50% / 13px 13px}
.info{position:absolute;top:42.5%;left:max(var(--y),8vw);transform:translateY(-50%);display:flex;flex-direction:column;align-items:flex-start;pointer-events:none}
.info>*{margin:0}
.detail{display:flex;align-items:center;gap:9px;font-size:clamp(13px,1.13vw,18px);letter-spacing:.085em}
#folio{display:inline-block;color:var(--paper);background:var(--accent);line-height:1;padding:7px 10px;border-radius:14px;font:900 13px/1 ui-rounded,"Arial Rounded MT Bold",sans-serif;letter-spacing:.06em}
h1{font-weight:950;font-size:clamp(36px,4.5vw,87px);line-height:1.55;letter-spacing:.045em;text-shadow:0 2px 0 #fff3}
.gear{display:flex;gap:3px;position:relative;pointer-events:auto;background:#fff5;border:1px solid #fff6;border-radius:48px;padding:4px}
.gear button{font-size:clamp(13px,1.18vw,17px);padding:9px clamp(11px,1vw,22px);white-space:nowrap}
.gear button[aria-pressed=true]{background:#fff8ec;box-shadow:0 2px 0 var(--shade),0 1px 4px #6d45321a;color:var(--accent)}
.nudge{position:absolute;top:45%;right:var(--y);display:flex;flex-direction:column;gap:13px;transform:translateY(-50%)}
.nudge button,.mild{width:44px;height:44px}
.nudge .pair{display:grid;justify-items:center;gap:1px;height:auto;border-radius:26px}
.pair button{width:42px;height:44px}
.pair::before{content:"";border-bottom:1px solid var(--shade);height:0;width:24px;position:absolute;top:44px}
.hint{position:absolute;left:var(--y);bottom:max(env(safe-area-inset-bottom),5.3vh);display:flex;align-items:center;font-size:13px;gap:7px;opacity:.82;letter-spacing:.03em;pointer-events:none}
.hint svg{width:26px;height:26px}
.actions{display:flex;gap:12px;align-items:center;position:absolute;bottom:max(env(safe-area-inset-bottom),4vh);right:var(--y);width:min(25.5vw,326px);justify-content:flex-end}
.track{flex:1;min-width:0;display:grid;gap:4px}
.actions .soft{flex:none}
.menus{display:flex;gap:10px;align-items:center;justify-content:space-between}
.select{display:flex;position:relative;min-width:0;align-items:center}
select{appearance:none;-webkit-appearance:none;display:block;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto;padding:3px 22px 3px 0;background:none}
.select svg{width:17px;height:17px;position:absolute;right:0;top:5px}
label{font-size:14px}
input{width:100%;height:18px;accent-color:var(--accent);-webkit-appearance:none;appearance:none;background:transparent;touch-action:none}
input::-webkit-slider-runnable-track{height:6px;border-radius:100px;background:linear-gradient(90deg,var(--accent) var(--tick),#61412429 var(--tick))}
input::-webkit-slider-thumb{width:15px;height:15px;appearance:none;-webkit-appearance:none;border:2px solid #fff;box-shadow:0 1px 3px #592d2450;border-radius:50%;margin-top:-4px;background:var(--accent)}
#speed{font:800 13px/1 ui-rounded,sans-serif;background:#fff7;padding:6px 9px;min-width:49px}
nav{display:flex;position:absolute;bottom:max(env(safe-area-inset-bottom),3.7vh);left:50%;transform:translateX(-50%);align-items:center;gap:clamp(9px,1.22vw,22px)}
nav button{flex:none;height:clamp(56px,5.5vw,86px);aspect-ratio:1;border-radius:50%;background:var(--tone);box-shadow:inset 0 -4px 0 var(--shade),0 3px 0 #59301a27,0 3px 8px #754d2814;border:3px solid var(--paper);transition:transform .23s ease;isolation:isolate}
nav button canvas{position:absolute;top:-6%;width:110%;height:110%;pointer-events:none;clip-path:circle(49% at 50% 47%);border-radius:50%}
nav button[aria-pressed=true]{transform:translateY(-7%) scale(1.115);outline:3px solid var(--accent);outline-offset:2px;box-shadow:0 3px 0 var(--shade),0 8px 14px var(--shade)}
nav button[aria-pressed=true]::after{content:"";position:absolute;top:-17px;left:calc(50% - 7px);width:14px;height:14px;transform:rotate(45deg);background:var(--accent);border-radius:3px 2px 7px 2px;z-index:-1}
.notice{position:absolute;bottom:18%;left:50%;transform:translateX(-50%);padding:9px 20px;background:#523426db;color:white;box-shadow:0 3px 0 #3d271832;border-radius:40px;font-size:14px;white-space:nowrap}
.fallback{margin:auto;padding:6vw;max-width:33em;text-align:center}
@media(max-width:1160px){.info{left:var(--y)}.hint{display:none}.actions{width:27%}.gear button{padding-inline:10px}.actions{gap:8px}}
@media(min-width:821px) and (max-height:640px){.info{top:41%}h1{font-size:37px}.tools,header{top:14px}nav button{height:min(8vw,10vh)}.actions,.hint,nav{bottom:15px}.nudge{gap:9px}.notice{bottom:22%}}
@media(max-width:820px),(max-aspect-ratio:1/1){
:host{--y:clamp(12px,4vw,27px)}
header,.tools{top:max(12px,env(safe-area-inset-top));gap:9px}
header{font-size:15px;gap:6px;height:39px}
header svg{width:28px;height:28px}
.solid,.soft,.nudge button,.mild{min-width:39px;min-height:39px;height:39px;width:39px;padding:0}
.solid span{display:none}
.nudge{gap:10px;top:43%;right:12px}
.pair{width:39px}.pair button{height:39px}.pair::before{top:39px}
.info{top:max(64px,calc(env(safe-area-inset-top) + 52px));left:var(--y);right:var(--y);transform:none;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:3px 9px}
.detail{font-size:12px;margin:0;grid-column:1/-1}
#folio{font-size:11px;padding:5px 9px}
h1{font-size:clamp(21px,5.8vw,36px);line-height:1.55}
.gear{justify-self:end;padding:3px}
.gear button{font-size:14px;padding:7px clamp(8px,2.5vw,22px)}
nav{bottom:max(94px,calc(env(safe-area-inset-bottom) + 77px));gap:clamp(9px,3vw,20px)}
nav button{height:clamp(42px,14.1vw,70px)}
.actions{left:var(--y);right:var(--y);width:auto;bottom:max(env(safe-area-inset-bottom),2.7vh);max-width:480px;margin:auto;gap:14px}
.actions .soft{width:46px;height:46px}
.actions .track{gap:2px}
.notice{bottom:23%;font-size:13px}
.ring{width:91vw;height:91vw}
.hint{display:none}
}
@media(max-height:520px) and (min-aspect-ratio:5/4){
:host{--y:max(14px,env(safe-area-inset-left),env(safe-area-inset-right))}
header,.tools{top:9px}
header{height:34px;font-size:13px}
header svg{width:27px}
.solid,.soft,.nudge button,.mild{height:36px;min-width:36px;width:36px;min-height:36px;padding:0}
.solid span{display:none}
.nudge{right:var(--y);gap:7px;top:47%}
.pair{display:none!important}
.info{display:flex;left:var(--y);top:43%;right:auto;transform:translateY(-50%);gap:7px;align-items:flex-start}
.detail{font-size:12px}#folio{font-size:10px;padding:4px 7px}
h1{font-size:26px;line-height:1.23}
.gear{padding:2px;align-self:start}
.gear button{font-size:12px;padding:6px 7px}
nav{bottom:13px;gap:9px;left:var(--y);transform:none}
nav button{height:clamp(34px,6.5vw,47px)}
nav button[aria-pressed=true]::after{display:none}
.actions{bottom:max(env(safe-area-inset-bottom),12px);left:auto;right:var(--y);width:29%;gap:6px}
.actions .soft{height:36px;width:36px}.actions select{font-size:13px}
#speed{font-size:11px;padding:5px;min-width:31px}
.track{gap:0}.select svg{top:3px}input{height:15px}
.notice{bottom:17%}
}
#orthos{padding:0 17px;font-size:15px;letter-spacing:.035em}
#orthos svg{width:20px}
#views,.sheet :is(.info,.nudge,.actions,.hint,.floor,.ring,.stars){display:none}
.sheet #views{position:absolute;display:flex;align-items:center;justify-content:center;left:50%;transform:translateX(-50%);bottom:calc(max(env(safe-area-inset-bottom),3.7vh) + clamp(56px,5.5vw,86px) + 32px);gap:24px;white-space:nowrap}
.sheet .stage{cursor:zoom-in}
.sheet:has(#angles button:not(:first-child)[aria-pressed=true]) .stage{cursor:zoom-out}
#poseTitle{font-size:clamp(18px,1.7vw,28px);letter-spacing:.03em;color:var(--accent)}
#angles{display:flex;align-items:center;border-radius:80px;padding:4px;gap:2px;background:var(--paper);box-shadow:0 2px 0 var(--shade),0 4px 14px #5727100b}
#angles button{padding:8px 21px;font-size:15px}
#angles button[aria-pressed=true]{background:var(--accent);color:white}
.sheet .notice{bottom:34%}
@media(max-width:820px),(max-aspect-ratio:1/1){
 #orthos{width:auto;min-width:60px;font-size:13px;padding:0 12px}
 #orthos svg{display:none}
 .sheet nav{bottom:max(22px,calc(env(safe-area-inset-bottom) + 14px))}
 .sheet #views{gap:14px;flex-direction:column;bottom:calc(max(22px,env(safe-area-inset-bottom)) + clamp(42px,14.1vw,70px) + 32px)}
 #angles button{font-size:14px;padding:8px clamp(10px,3.7vw,22px)}
 .sheet #poseTitle{font-size:21px}
}
@media(max-width:420px){
 header{font-size:14px;gap:3px}header svg{width:23px}
 .tools{gap:11px}
}
@media(max-width:360px){
 header{font-size:13px;letter-spacing:0;gap:0}header svg{display:none}
 .tools{gap:10px}
 :host{--y:12px}
}
@media(max-height:640px) and (min-aspect-ratio:5/4){
 .sheet #views{bottom:max(12px,env(safe-area-inset-bottom));left:auto;transform:none;right:var(--y);flex-direction:row}
 .sheet nav{bottom:max(14px,env(safe-area-inset-bottom));left:var(--y);transform:none}
 #poseTitle{display:none}
 #angles button{font-size:13px;padding:8px clamp(9px,1.65vw,20px)}
 .sheet nav button{height:clamp(32px,6vw,52px)}
 .sheet nav{gap:clamp(6px,1vw,12px)}
 .sheet header{height:36px}
 .sheet .notice{bottom:28%}
}
@media(prefers-reduced-motion:reduce){.stars i{animation:none} *{transition:none!important}}
`
