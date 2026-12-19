export const chapterStyle = `
#chapter{--aura:#ff9665;--side:clamp(30px,6.6vw,145px);position:fixed;inset:0;z-index:5;display:flex;flex-direction:column;justify-content:center;padding:0 var(--side);isolation:isolate;background:linear-gradient(90deg,#040912f7 0%,#050b13df 22%,#050a1482 46%,#090d1210 78%),linear-gradient(0deg,#030611c9,transparent 26%,transparent 74%,#0307119c);color:#fdf4df;font:14px Plex,monospace;user-select:none}
#chapter:before{position:absolute;inset:0;content:"";z-index:-1;pointer-events:none;background:radial-gradient(ellipse at 74% 46%,color-mix(in srgb,var(--aura) 9%,transparent),transparent 45%)}
#chapter[hidden],.storm-hidden .hud{display:none!important}
#chapter button,.hud.glass button,.compass button{cursor:pointer;font:inherit;color:inherit;background:none;border:0;touch-action:manipulation;display:inline-flex;align-items:center;justify-content:center;position:relative;transition:background .24s,color .2s,transform .23s cubic-bezier(.2,1.55,.45,1),border-color .22s,box-shadow .28s;outline-offset:4px;-webkit-tap-highlight-color:transparent}
#chapter button:focus-visible,.compass button:focus-visible{outline:2px solid #ffdf92}
#chapter button:active,.hud.glass button:active,.compass button:active{transform:scale(.91)}
#chapter svg,.hud.glass button svg,.compass svg{width:21px;height:21px;flex:none}
#chapter .mast,#chapter .chapter-bottom{position:absolute;left:var(--side);right:var(--side);display:flex;align-items:center;justify-content:space-between}
#chapter .mast{top:5.6vh}
#chapter .seal{display:flex;align-items:center;gap:14px;font-size:clamp(11px,1.1vw,16px);letter-spacing:.3em;color:#f4dcae}
#chapter .seal svg{height:40px;width:40px}
#chapter .soundset{display:flex;align-items:center;gap:10px}
#chapter .soundset button{padding:0 15px;height:44px;min-width:70px;border-radius:26px;font-size:12px;letter-spacing:.08em;border:1px solid #fff0c857;background:#0b101ab0;backdrop-filter:blur(12px)}
#chapter .soundset .quiet{padding:0;width:44px;min-width:44px}
#chapter:not([data-page=intro]) :is(.switch,.loadout){display:none}
#chapter .chapter-copy{width:fit-content;animation:arrive .62s cubic-bezier(.22,1,.36,1) both}
#chapter .chapter-kicker,#chapter .label-aura,#chapter small{display:flex;align-items:center;gap:12px;letter-spacing:.18em;text-transform:uppercase;font-size:11px;color:#e8cb9d}
#chapter .chapter-kicker:before{content:"";width:48px;height:1px;background:linear-gradient(90deg,var(--aura),#ffd79155)}
#chapter h1{font:normal clamp(48px,min(7.25vw,12vh),134px)/1.1 Cinzel,Georgia,serif;letter-spacing:-.055em;margin:1.9vh 0 1.35vh;text-shadow:0 6px 26px #0007}
#chapter em{margin-left:.08em;font-style:normal;color:color-mix(in srgb,var(--aura) 50%,#fff4dd);transition:color .3s}
#chapter p{margin:0;font:clamp(16px,1.36vw,21px)/1.55 Georgia,serif;color:#eadfcd;max-width:min(395px,41vw);text-shadow:0 2px 5px #000}
#chapter .loadout{margin:4.2vh 0 0}
#chapter .label-aura{font-size:11px;letter-spacing:.12em;color:#d1c5b5}
#chapter .label-aura i{width:4px;height:4px;background:var(--aura);transform:rotate(45deg)}
#chapter .label-aura b{font-weight:500;color:var(--aura)}
#chapter .intro-signs{display:flex;gap:13px;margin-top:14px;width:fit-content}
#chapter .disc,.compass .disc,.hud.glass .affinities button{position:relative;display:flex;align-items:center;justify-content:center;height:50px;width:50px;min-height:44px;padding:0;background:#0d141dcc;color:var(--tone);border:1px solid color-mix(in srgb,var(--tone) 32%,#20222f);border-radius:50%}
#chapter .disc span{display:none}
#chapter .disc[aria-pressed=true],.compass .disc[aria-pressed=true],.hud.glass .affinities button[aria-pressed=true]{color:var(--tone);border-color:var(--tone);box-shadow:0 0 24px color-mix(in srgb,var(--tone) 28%,transparent),inset 0 0 17px color-mix(in srgb,var(--tone) 35%,transparent);background:color-mix(in srgb,var(--tone) 18%,#0b101c);transform:translateY(-3px) scale(1.07)}
#chapter .disc[aria-pressed=true]:before,.hud.glass .affinities button[aria-pressed=true]:before,.compass .disc[aria-pressed=true]:before{position:absolute;inset:-5px;content:"";border:1px solid var(--tone);border-left-color:transparent;border-right-color:transparent;border-radius:50%;animation:orbit 7s linear infinite}
#chapter .choices{display:flex;gap:12px;margin-top:4.5vh;align-items:center}
#chapter .choices button{height:54px;padding:0 24px;gap:13px;border-radius:5px;background:#0a131ac2;border:1px solid #dfc59473;font:14px Plex,monospace}
#chapter .choices .begin{background:linear-gradient(110deg,#ffecc5,#e6bd7e);color:#211910;border-color:#ffe1a5;gap:26px;box-shadow:0 5px 25px #12090052}
#chapter .choices svg{transition:transform .25s}
#chapter .choices .learn svg{color:#f3ce93}
#chapter .chapter-bottom{bottom:5.7vh}
#chapter small{letter-spacing:.04em;color:#c1b8ac;text-transform:none}
#chapter small:before{content:"";height:5px;width:5px;transform:rotate(45deg);background:var(--aura);box-shadow:0 0 8px var(--aura)}
#chapter .dust{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:-1}
#chapter .dust i{position:absolute;bottom:0;width:3px;height:3px;background:var(--aura);box-shadow:0 0 7px var(--aura);border-radius:50%;animation:lift linear infinite}
.echo-wave{position:absolute;inset:-2px;border-radius:inherit;border:1px solid currentColor;pointer-events:none}
@keyframes orbit{to{transform:rotate(360deg)}}
@keyframes lift{0%,100%{opacity:0}15%,80%{opacity:.72}to{transform:translate(45px,-98vh)}}
@keyframes arrive{from{opacity:0;transform:translateY(15px)}to{opacity:1;transform:translateY(0)}}
@media(hover:hover){
 #chapter .choices button:hover,#chapter .soundset button:hover{transform:translateY(-3px);border-color:#ffe8b7;box-shadow:0 3px 25px #efbc672d}
 #chapter .begin:hover svg{transform:translateX(5px)}
 #chapter .learn:hover svg{transform:rotate(-13deg)}
}
@media(max-width:740px),(max-height:570px){
 #chapter{--side:5vw}#chapter .mast{top:4vh}#chapter .seal{letter-spacing:.15em;gap:8px}#chapter .seal svg{width:31px;height:31px}
 #chapter .soundset{gap:6px}#chapter .soundset button{padding:0 8px;min-width:54px;font-size:11px}
 #chapter .choices{gap:9px;margin-top:3.35vh}#chapter .choices button{height:47px;padding:0 14px;font-size:12px;gap:9px}#chapter .choices .begin{gap:13px}
 #chapter .disc{width:44px;height:44px}#chapter .loadout{margin-top:3vh}#chapter .intro-signs{gap:11px}
 #chapter h1{font-size:8.25vw}#chapter .chapter-bottom{bottom:4vh}
}
@media(max-aspect-ratio:9/10){
 #chapter{justify-content:flex-end;padding-bottom:max(9vh,48px);background:linear-gradient(0deg,#02060cfe,#040914e8 28%,#04091360 64%,#050d1370 100%)}
 #chapter h1{font-size:12.6vw}#chapter p{max-width:min(92vw,394px);font-size:16px}
 #chapter .chapter-kicker{font-size:10px}#chapter .intro-signs{margin-top:11px}
}
@media(max-height:600px){
 #chapter .chapter-bottom,#chapter .chapter-kicker{display:none}
 #chapter h1{font-size:clamp(38px,10vh,67px);margin:0 0 8px}
 #chapter .chapter-copy{margin-top:10vh}
 #chapter .choices{margin-top:16px}#chapter p{font-size:14px;line-height:1.35}
 #chapter .loadout{margin-top:15px}
 #chapter .intro-signs{margin-top:9px}
}
@media(max-height:460px){
 #chapter{justify-content:flex-end;padding-bottom:6vh}
 #chapter[data-page=intro] p,#chapter .label-aura{display:none}
 #chapter .choices{margin-top:12px}#chapter .loadout{margin-top:8px}
}
@media(max-width:365px){#chapter .choices button{padding:0 10px;gap:7px}#chapter .choices .begin{gap:10px}#chapter .seal{font-size:10px;letter-spacing:.1em}}
@media(prefers-reduced-motion:reduce){#chapter *,#chapter *:before,.hud.glass *,.hud.glass *:before,.compass *,.compass *:before{animation:none!important;transition:none!important}}
`;
export const hudStyle = `
.hud.glass{--gold:#f3d199;--aura:#f89561;--ink:#070d16d6;--hair:#ffdfaa54;background:linear-gradient(#040913b8,transparent 19%,transparent 74%,#030710c9);--pad:clamp(16px,2.8vw,55px);--floor:max(24px,3.5vh,env(safe-area-inset-bottom))}
.hud.glass button{font-size:12px;letter-spacing:.03em;background:var(--ink);border:1px solid var(--hair);color:#f5e9cf;border-radius:6px;backdrop-filter:blur(9px);pointer-events:auto}
.hud.glass .where{position:absolute;top:var(--pad);left:var(--pad);padding:0;border:none;gap:4px}
.hud.glass .small{color:#e9cf9c;font-size:10px}
.hud.glass .name{font-size:clamp(18px,2vw,28px)}
.hud.glass .mode{padding:3px;border-radius:28px;overflow:hidden;top:var(--pad);right:var(--pad);background:#080e19cb;border:1px solid var(--hair);backdrop-filter:blur(8px)}
.hud.glass .mode button{min-width:58px;min-height:38px;border:0;border-radius:24px;padding:0 11px;background:none;backdrop-filter:none;font-size:12px}
.hud.glass .mode button.on{background:#f6dcac;color:#151418}
.hud.glass .halt{position:absolute;top:var(--pad);right:calc(var(--pad) + 139px);width:44px;height:44px;border-radius:50%}
.hud.glass .dojo-entry,.hud.glass .place,.hud.glass .tour{position:absolute;top:calc(var(--pad) + 55px);padding:0 14px;min-height:44px;color:#f6dfb8}
.hud.glass .dojo-entry{left:var(--pad)}
.hud.glass .place{right:var(--pad)}
.hud.glass .tour{right:calc(var(--pad) + 146px)}
.hud.glass .minimap{top:calc(var(--pad) + 119px);height:96px;width:96px;border:1px solid #eecf8b77;box-shadow:0 0 0 4px #0b11185c}
.hud.glass .vitals{isolation:isolate;top:auto;bottom:calc(var(--floor) + 99px);padding:0 0 0 57px;width:clamp(175px,19vw,248px);border:none;background:none;gap:5px}
.hud.glass .wave-mark{width:46px;height:46px;position:absolute;left:0;top:4px;color:var(--aura);filter:drop-shadow(0 0 8px #000a);transition:color .28s}
.hud.glass .wave{grid-row:1;letter-spacing:.1em;font-size:11px;text-transform:uppercase;color:#ffda9d}
.hud.glass .rail{height:7px;border:1px solid #e3ccb45e;border-radius:12px;background:#101722e6}
.hud.glass .rail i{background:linear-gradient(90deg,#bf4335,#ff9a64);border-radius:6px}
.hud.glass .stamina .rail i{background:linear-gradient(90deg,#369186,#98edd4)}
.hud.glass .feedback,.hud.glass .retry{display:none}
.hud.glass .label{color:#ffe8be;font-size:21px}
.hud.glass .foe{top:calc(var(--pad) - 6px);gap:8px;padding:6px 34px}
.hud.glass .note{font-size:10px;letter-spacing:.14em;color:#fff1db}
.hud.glass .pips i{width:9px;height:9px}
.hud.glass .danger{background:#110e17;width:155px;height:3px;opacity:0}
.hud.glass .danger i{display:block;height:100%;background:#ff835d;transform-origin:left;box-shadow:0 0 12px #f67a4c}
.hud.glass.threat .danger{opacity:1}
.hud.glass.perfect .danger i{background:#ffda70}
.hud.glass .affinities{left:var(--pad);bottom:var(--floor);gap:13px;align-items:center}
.hud.glass .affinities button{--tone:var(--h);font-size:0;gap:0}
.hud.glass .affinities button:after{display:none}
.hud.glass .affinities sup{position:absolute;top:-9px;left:0;background:#0a0e16;border:1px solid #fff3;border-radius:40%;color:#f4e3c4;padding:1px 4px;font-size:10px}
.hud.glass .affinities span{display:none}
.hud.glass .open-wheel{position:absolute;left:calc(var(--pad) + 323px);bottom:var(--floor);width:50px;height:50px;border-radius:50%;color:var(--gold)}
.hud.glass .open-wheel kbd{position:absolute;left:0;top:-10px;background:#090d14;border-color:#fff4;font-size:10px;line-height:16px}
.hud.glass .actions{position:static;display:contents}
.hud.glass .actions .place,.hud.glass .dojo-entry.on{background:var(--ink);border-color:#eed3a780;color:#ffe9c5;font-weight:normal;gap:8px}
.hud.glass .actions .place kbd{color:var(--gold)}
.hud.glass .dojo-panel .dojo-buttons .dojo-duel{color:#1c150d}
.hud.glass .vitals:before{content:"";position:absolute;inset:-14px -25px;z-index:-1;background:radial-gradient(ellipse,#070c14d9,transparent 74%)}
.hud.glass .pad,.hud.glass .pad [data-action=cut]{display:none}
.hud.glass .pad button.in-use{color:var(--aura);border-color:var(--aura);background:#141923;box-shadow:0 0 14px color-mix(in srgb,var(--aura) 24%,transparent)}
@media(pointer:fine) and (min-width:860px){
.hud.glass:not(.dojo):not(.lake) .pad{position:absolute;bottom:var(--floor);right:calc(var(--pad) + 153px);display:flex;gap:8px;align-items:center}
.hud.glass .pad button,.hud.glass .pad [data-action=cut]{min-height:50px;width:60px;display:flex;align-items:center;justify-content:center;flex-direction:column;font-size:10px;gap:3px;border-radius:11px;overflow:visible}
.hud.glass .pad button svg{width:18px;height:18px;color:var(--gold)}
.hud.glass .pad kbd{position:absolute;top:-10px;font-size:10px;display:block;left:-3px;min-width:15px;line-height:15px;background:#070d18;border-color:#fce1ba52;padding:0 2px;color:#f9e4bb}
.hud.glass:not(.lake) .guide{display:none}
}
@media(pointer:fine) and (min-width:860px) and (max-width:924px){
.hud.glass:not(.dojo):not(.lake) .pad{gap:5px;right:calc(var(--pad) + 144px)}
.hud.glass .pad button,.hud.glass .pad [data-action=cut]{width:53px}
}

.hud.glass .actions .cast,.hud.glass .actions .release{position:absolute;right:var(--pad);bottom:var(--floor);height:56px;padding:0 12px 0 6px;border-radius:28px;gap:10px}
.hud.glass .cast .charge-ring{border-radius:50%;height:42px;width:42px;position:relative;display:grid;place-items:center;color:var(--aura);background:conic-gradient(var(--aura) var(--power,0deg),#f5eee533 0)}
.charge-ring:before{content:"";position:absolute;inset:3px;border-radius:50%;background:#0c131f}
.hud.glass .charge-ring svg{position:relative}
.hud.glass .charge-title{display:grid;text-align:left;gap:2px}
.hud.glass .charge-title b{font-size:10px;color:var(--gold);font-weight:400}
.hud.glass .charged{border-color:var(--aura);box-shadow:0 0 22px color-mix(in srgb,var(--aura) 35%,transparent)}
.hud.glass .guide{bottom:var(--floor);left:50%;transform:translateX(-50%);font-size:11px;max-width:34vw;justify-content:center;text-align:center;line-height:1.75}
.hud.glass:not(.lake) .guide{left:59%;max-width:30vw}
.hud.glass.lake .release{right:calc(var(--pad) + 158px);padding:0 15px}
.hud.glass.lake .charge-title b,.hud.glass.lake .open-wheel,.hud.glass.lake .halt,.hud.glass.dojo .open-wheel,.hud.glass.dojo .halt,.hud.glass.dojo .affinities,.hud.glass.dojo .actions,.hud.glass.dojo .pad,.hud.glass.lake .pad{display:none!important}
.hud.glass .aura-tag{display:none}
.hud.glass .hit-flare{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 96px #e6332bc9;opacity:0}
.hud.glass .pulse-text,.hud.glass .timing{position:absolute;left:50%;top:calc(var(--pad) + 100px);width:max-content;max-width:78%;font-size:14px;text-align:center;opacity:0;transform:translate(-50%,0);color:#ffedca;background:linear-gradient(90deg,transparent,#070d16dd 22% 78%,transparent);padding:8px 47px;transition:opacity .22s}
.hud.glass .pulse-text.lit{opacity:1}
.hud.glass .pulse-text[data-style=aura]{color:var(--aura)}
.hud.glass .pulse-text[data-style=hurt]{color:#ffa18b}
.hud.glass .timing{top:auto;bottom:23%;font-size:13px;letter-spacing:.04em;transition:opacity .14s,transform .16s;color:#ffcd9f;transform:translate(-50%,6px)}
.hud.glass .timing.show{opacity:1;transform:translate(-50%,0)}
.hud.glass .timing.gold{color:#ffe194;text-shadow:0 0 14px #ff9d51;transform:translate(-50%,0) scale(1.1)}
.hud.glass .timing span{display:block;background:currentColor;height:2px;margin:6px auto 0;transform:scaleX(var(--left))}
.hud.glass.lake .timing,.hud.glass.dojo .timing,.hud.glass.dojo .pulse-text{display:none}
.float-stick{position:fixed;display:grid;place-items:center;transform:translate(-50%,-50%) scale(.6);width:88px;height:88px;border:1px solid #ffe5bc80;background:#060a16a0;border-radius:50%;opacity:0;transition:opacity .13s,transform .13s}
.float-stick.active{opacity:1;transform:translate(-50%,-50%) scale(1)}
.float-stick i{display:block;width:32px;height:32px;border:2px solid var(--aura);border-radius:50%;background:#ffd99966}
`;
export const detailStyle = `
.compass{position:fixed;inset:0;margin:0;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;padding:0;overflow:hidden;background:radial-gradient(ellipse,#090e1ad1,transparent 72%);border:none;color:#fff1cd;font:13px Plex,monospace;user-select:none}
.compass::backdrop{background:#04071298;backdrop-filter:blur(5px)}
.compass[open]{display:flex;align-items:center;justify-content:center}
.compass section{--diam:min(420px,86vw,75vh);position:relative;width:var(--diam);height:var(--diam);animation:arrive .21s ease-out}
.compass .rim,.compass .axis{border:1px solid #ffe3a859;border-radius:50%;position:absolute;inset:8%;background:#060c1638;box-shadow:0 0 0 9px #0a101b70,inset 0 0 0 8px #0a101b75}
.compass .rim:before{content:"";position:absolute;inset:10px;border:1px dashed #ffe3a83d;border-radius:50%;animation:orbit 68s linear infinite}
.compass .axis{inset:29%;display:flex;align-items:center;justify-content:center;gap:4px;flex-direction:column;background:radial-gradient(circle at 50% 70%,color-mix(in srgb,var(--aura) 19%,#090d17),#090d17);border-color:var(--aura)}
.compass .axis b{color:var(--aura);font:clamp(17px,4vmin,26px) Cinzel,serif}
.compass .axis i{color:var(--aura)}
.compass .axis svg{width:32px;height:32px}
.compass .axis small{font-size:clamp(9px,1.8vmin,11px)}
.compass .disc{position:absolute;translate:-50% -50%;flex-direction:column;gap:6px;width:21%;height:21%;background:#0d121e;font-size:clamp(10px,1.9vmin,13px)}
.compass .disc svg{width:28%;height:28%}
.compass p{position:absolute;bottom:4vh;font-size:12px;text-align:center;color:#f1d299}
.compass .dismiss{position:absolute;right:4vw;top:4vh;border:1px solid #ffefc959;width:44px;height:44px;border-radius:50%;background:#09111dcc}
.hud.glass .dojo-panel{padding:14px 16px;gap:7px;border-color:#ead2ad54;background:linear-gradient(125deg,#081421da,#0a111eec);backdrop-filter:blur(15px);border-radius:12px;animation:enter-panel .28s ease-out}
@keyframes enter-panel{from{opacity:.01;translate:0 18px}}
.hud.glass .dojo-panel select{border-radius:6px;background:#0c1924b3;border-color:#ffe8bf40}
.hud.glass .dojo-meta .dojo-source{display:none}
.hud.glass .dojo-panel .dojo-duel{background:#f6dcab;color:#1a1a18}
.hud.glass .dojo-panel .impact-list{display:flex;align-items:center;gap:7px;position:absolute;bottom:calc(100% + 7px);left:50%;transform:translateX(-50%);background:#0a121ee6;padding:3px 9px 3px 14px;border:1px solid #efca8d52;border-radius:28px;font-size:11px;white-space:nowrap}
.hud.glass .impact-list[hidden]{display:none}
.hud.glass .impact-list button{min-height:36px;padding:0 12px;border-radius:22px;font-size:11px;color:#ffdd9a}
.hud.glass .impact-list .hot{color:#16120c;background:var(--gold)}
@media(hover:hover){
 .hud.glass button:not(.on):not(:disabled):hover,.compass button:hover{border-color:#ffdeb1;transform:translateY(-3px);box-shadow:0 6px 23px #0508107a}
 .hud.glass .affinities button:hover{border-color:var(--tone);transform:translateY(-6px) scale(1.1);box-shadow:0 4px 20px color-mix(in srgb,var(--tone) 28%,transparent)}
 .hud.glass .affinities button:hover span,.hud.glass .affinities button:focus-visible span{display:block;position:absolute;bottom:-19px;left:50%;transform:translateX(-50%);font-size:10px;color:var(--tone)}
}
@media(max-width:1120px){.hud.glass .guide{display:none}}
@media(max-width:860px),(max-height:550px){
.hud.glass{--pad:14px;--floor:18px}
.hud.glass .minimap{display:none}
.hud.glass .mode button{min-width:46px;padding:0 8px;font-size:11px}
.hud.glass .halt{right:calc(var(--pad) + 115px)}
.hud.glass .vitals{bottom:calc(var(--floor) + 76px);padding-left:0;width:167px}
.hud.glass .wave-mark{display:none}
.hud.glass .affinities{gap:8px}
.hud.glass .affinities button,.hud.glass .open-wheel{width:44px;height:44px;min-width:44px}
.hud.glass .open-wheel{left:calc(var(--pad) + 264px)}
.hud.glass .affinities sup{display:none}
.hud.glass .dojo-panel{padding:8px 10px;gap:4px}
.hud.glass .foe{left:50%;right:auto;top:var(--pad);align-items:center;padding:0;transform:translate(-50%,0)}
.hud.glass .foe.on{transform:translate(-50%,0)}
.hud.glass .label{font-size:16px}
.hud.glass .danger{width:100px}
.hud.glass .affinities{left:var(--pad);transform:none;right:auto;width:auto}
.hud.glass .place,.hud.glass .tour,.hud.glass .dojo-entry{font-size:11px;padding:0 10px}
.hud.glass .actions .cast,.hud.glass .actions .release{height:48px;min-width:0;font-size:11px;gap:5px}
.hud.glass.lake .actions .release{right:calc(var(--pad) + 107px)}
.hud.glass .tour{right:calc(var(--pad) + 112px)}
}
@media(pointer:coarse){
.hud.glass .guide{display:none}
.hud.glass .pad{display:flex;position:absolute;right:var(--pad);bottom:calc(65px + var(--floor));gap:9px}
.hud.glass .pad button{width:54px;height:54px;border-radius:50%;flex-direction:column;gap:2px;touch-action:none;font-size:10px}
.hud.glass .pad button svg{width:18px;height:18px;color:var(--gold)}
.hud.glass.defend .pad [data-action=guard]{box-shadow:0 0 18px #ffc56399;border-color:var(--gold)}
}
@media(max-width:640px){
.hud.glass{--pad:max(11px,env(safe-area-inset-left));--floor:max(16px,env(safe-area-inset-bottom))}
.hud.glass .name{font-size:17px}
.hud.glass .small{font-size:9px;letter-spacing:.15em}
.hud.glass .foe{top:calc(var(--pad) + 109px);gap:6px}
.hud.glass .pulse-text{top:calc(var(--pad) + 167px);font-size:12px}
.hud.glass .timing{bottom:33%;font-size:12px}
.hud.glass .vitals{width:138px;font-size:9px;gap:5px;bottom:calc(var(--floor) + 81px)}
.hud.glass .meter{grid-template-columns:31px 1fr}
.hud.glass .wave{font-size:9px}
.hud.glass .affinities{bottom:var(--floor);gap:clamp(5px,2.1vw,13px)}
.hud.glass .open-wheel{left:calc(var(--pad) + 220px + clamp(25px,10.5vw,65px))}
.hud.glass .actions .cast,.hud.glass .actions .release{bottom:calc(var(--floor) + 68px)}
.hud.glass .pad{bottom:calc(var(--floor) + 125px);gap:5px}
.hud.glass .pad button{width:48px;height:48px}
.hud.glass .dojo-entry,.hud.glass .place,.hud.glass .tour{top:calc(var(--pad) + 49px)}
.hud.glass .dojo-panel{width:calc(100vw - 2 * var(--pad))}
.hud.glass .dojo-panel .dojo-buttons button{font-size:10px}
.hud.glass .dojo-panel .impact-list{font-size:10px;gap:4px}
.hud.glass .impact-list button{padding:0 8px;font-size:10px}
.hud.glass.lake .tour{top:calc(var(--pad) + 99px);right:var(--pad)}
}
@media(max-height:550px){
.hud.glass .vitals{bottom:calc(var(--floor) + 58px);width:134px;font-size:9px;gap:2px}
.hud.glass .rail{height:5px}
.hud.glass .timing{bottom:24%;font-size:11px}
.hud.glass .pulse-text{top:30%;font-size:12px}
.hud.glass .dojo-panel{width:min(520px,calc(100vw - 20px));gap:4px;padding:5px 8px}
.hud.glass .dojo-panel .dojo-meta{display:none}
.hud.glass .dojo-panel .impact-list{bottom:calc(100% + 4px);top:auto;left:0;transform:none;position:absolute;font-size:10px;padding:3px 7px;border:none}
.hud.glass .impact-list button{min-height:30px}
.hud.glass .dojo-panel select{min-height:32px;padding:5px 8px;font-size:11px}
.hud.glass .dojo-panel .dojo-timeline{height:14px}
.hud.glass .dojo-buttons button{min-height:34px}
}
@media(max-width:640px) and (max-height:550px){
.hud.glass .foe{top:var(--pad)}.hud.glass .pad{bottom:calc(var(--floor) + 64px)}
.hud.glass .actions .cast,.hud.glass .actions .release{bottom:var(--floor)}
.hud.glass.lake .actions .release{bottom:calc(var(--floor) + 59px)}
}
@media(max-height:490px) and (min-width:560px){
.hud.glass .dojo-panel{width:min(48vw,380px);left:auto;right:var(--pad);transform:none}
.hud.glass .dojo-panel .dojo-buttons button{padding:2px 4px;font-size:10px}
.hud.glass .dojo-panel .impact-list{left:auto;right:0}
.hud.glass .dojo-panel .impact-list span{display:none}
}
@media(max-height:370px){.compass p{display:none}}
`;
