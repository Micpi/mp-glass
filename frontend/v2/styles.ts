import { css } from 'lit';

/**
 * MP Nexus v2: one app on every screen. The house floats on the photo; panels of glass around it. On a phone the page
 * fills the screen above a tab bar; on a tablet held upright the page sits above a card; on a tablet held sideways a
 * rail of tabs runs down the left; on a computer the tabs sit in a header. Big screens keep the plan in a side panel.
 */
export const nexusStyles = css`
  :host{--accent:var(--mp-accent,#70b9ff);--t1:#f7fbff;--t2:#aebfd0;--warn:#ffd45c;--border:var(--mp-control-border,rgba(213,234,255,.12));--line:var(--mp-control-border,rgba(213,234,255,.12));
    display:block;width:100%;min-width:0;height:var(--mp-app-height,100vh);position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;
    color:var(--t1);font:14px/1.4 var(--mp-body-font,Inter,ui-sans-serif,system-ui,sans-serif);background:#061421;-webkit-tap-highlight-color:transparent}
  *{box-sizing:border-box}
  button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}
  a{color:inherit;text-decoration:none}
  button:focus-visible,a:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--mp-accent,#69b7ff);outline-offset:2px}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .backdrop,.shade{position:absolute;inset:0;pointer-events:none}
  .backdrop{z-index:-2;background-size:cover;background-repeat:no-repeat;filter:blur(var(--mp-bg-blur,0)) saturate(var(--mp-bg-saturation,1));transform:scale(1.02)}
  /* The home page of the hologram: the house alone on the photo, everything else around it. */
  .shade.light{background:linear-gradient(180deg,rgba(4,12,22,.5),rgba(4,12,22,.05) 28%,rgba(4,12,22,.08) 60%,rgba(4,12,22,.66)),radial-gradient(1050px 560px at 0 0,rgba(4,14,28,.62),rgba(4,14,28,.46) 28%,rgba(4,14,28,.2) 60%,rgba(4,14,28,.06) 82%,transparent)}
  .shome{position:absolute;inset:0;overflow:clip;--foot:max(14px,env(safe-area-inset-bottom),var(--safe-area-inset-bottom,0px));--dock:0px}
  .shome[data-history]{--dock:126px}
  .shome .stage-plan{position:absolute;inset:0;min-height:0}
  .shead::before{content:"";position:absolute;z-index:-1;left:-140px;top:-120px;width:calc(100% + 260px);height:calc(100% + 230px);background:radial-gradient(closest-side,rgba(3,12,24,.3),rgba(3,12,24,.17) 50%,rgba(3,12,24,.05) 80%,transparent)}
  .shead{position:absolute;left:24px;top:max(20px,env(safe-area-inset-top),var(--safe-area-inset-top,0px));max-width:min(440px,calc(100% - 210px));pointer-events:none;text-shadow:0 1px 14px rgba(0,8,18,.75);display:grid;gap:10px;justify-items:start}
  .shead>:not(.hclock,.spulse),.shead button{pointer-events:auto}
  .hclock{font-size:58px;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
  .spulse{margin:0;font-size:17px;line-height:1.35;text-wrap:balance}.spulse b{font-weight:400}.spulse b::first-letter{text-transform:uppercase}.spulse button{text-align:left;color:#ffd98a;text-decoration:underline;text-decoration-color:rgba(255,217,138,.4);text-underline-offset:4px}.spulse small{display:block;margin-top:2px;font-size:15px;color:#dbe7f2}
  .stools{position:absolute;right:20px;top:max(20px,env(safe-area-inset-top),var(--safe-area-inset-top,0px));z-index:5;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
  /* The controls are signs of light like the house, without a box: the photo shows around them, a soft shadow keeps them readable. */
  .stool,.smode,.sscenes>button{color:#e4f1fd;white-space:nowrap;text-shadow:0 1px 8px rgba(0,8,18,.95),0 0 2px rgba(0,8,18,.85)}
  :is(.stool,button.smode,.sscenes>button) svg{filter:drop-shadow(0 0 5px rgba(0,10,22,.95));transition:color .25s,filter .25s}
  :is(.stool,button.smode,.sscenes>button):is(:hover,:focus-visible,[aria-expanded=true],[aria-pressed=true]){color:#fff}
  :is(.stool,button.smode,.sscenes>button):is(:hover,[aria-expanded=true],[aria-pressed=true]) svg{color:#d5efff;filter:drop-shadow(0 0 3px rgba(0,10,22,.8)) drop-shadow(0 0 9px var(--accent))}
  .stools::before{content:"";position:absolute;z-index:-1;right:-20px;top:-40px;width:190px;height:calc(100% + 120px);background:radial-gradient(closest-side at 72% 45%,rgba(3,12,22,.62),transparent);pointer-events:none}
  .stool{position:relative;display:flex;align-items:center;justify-content:center;width:44px;height:44px}
  .stool .txt{position:absolute;right:46px;font-size:15px;opacity:0;transform:translateX(6px);transition:opacity .2s,transform .2s;pointer-events:none}
  .stool:is(:hover,:focus-visible) .txt{opacity:1;transform:none}
  .stool .bdg{position:absolute;top:-6px;right:-6px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;display:grid;place-items:center;background:#ffd45c;color:#0a2338;font:700 11px/1 system-ui,sans-serif}
  .smenu{width:248px;max-height:min(70vh,560px);overflow:auto;padding:8px;border-radius:18px;display:grid;gap:2px}
  .smenu nav{display:grid;gap:2px}.smenu :is(nav a,nav button),.smenu>button{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 12px;border-radius:12px;width:100%;text-align:left}
  .smenu :is(nav a,nav button):hover,.smenu>button:hover{background:rgba(197,220,243,.14)}.smenu .tgrid{grid-template-columns:1fr;margin-top:6px}
  .sveil{position:absolute;inset:0;z-index:4}
  .sbar{position:absolute;left:0;right:0;bottom:calc(var(--foot) + var(--dock));z-index:5;height:112px;display:grid;grid-template-columns:minmax(0,1fr) 112px minmax(0,1fr);align-items:center;gap:14px;pointer-events:none}
  .sbar>div{display:flex;gap:0;align-self:end}.sbar>.sring+div{justify-content:flex-end}.sbar button{pointer-events:auto}
  .smode{position:relative;display:grid;justify-items:center;align-content:end;gap:5px;width:104px;height:72px;padding-bottom:20px;font-size:14px;box-sizing:content-box;transform:translateY(calc(-1 * var(--rise,0px)))}.smode:disabled{opacity:.6}
  .smode::after{content:"";position:absolute;left:50%;bottom:4px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:#9fd6ff;opacity:.75;transition:transform .3s,opacity .3s,box-shadow .3s}
  .smode[aria-pressed=true]::after{transform:scale(1.6);opacity:1;background:#fff;box-shadow:0 0 6px 2px var(--accent),0 0 18px 6px color-mix(in srgb,var(--accent) 60%,transparent)}
  .sring{position:absolute;left:50%;bottom:0;transform:translateX(-50%);overflow:visible;pointer-events:none;fill:none;stroke:#9fd6ff;stroke-width:1.1;-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 42%,transparent 45%,transparent 55%,#000 58%,#000 86%,transparent);mask:linear-gradient(90deg,transparent,#000 14%,#000 42%,transparent 45%,transparent 55%,#000 58%,#000 86%,transparent)}
  .sring path{opacity:.6}.sring .tick{opacity:.32}
  mp-nexus-arc .sorb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
  .sorb{position:relative;width:112px;height:112px;border-radius:50%}.sorb mp-nexus-orb{position:absolute;inset:-22px}
  .sorb{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;z-index:1}
  /* While the sphere is at work the house steps back and the other signs leave it the place. */
  .stage-plan{transition:transform .55s cubic-bezier(.2,.8,.25,1),opacity .4s;transform-origin:50% 40%}
  .shome:is([data-sphere=scenes],[data-sphere=voice]) .stage-plan{opacity:.55;pointer-events:none}.shome[data-sphere=scenes] .stage-plan{transform:translateY(-6%) scale(.82)}.shome[data-sphere=scenes]:not([data-scenic]) .stage-plan{opacity:.85}.shome[data-sphere=scenes][data-peek] .stage-plan{opacity:1;transform:translateY(-10%) scale(.78)}
  .shome[data-sphere]:not([data-bar]) :is(.smode,.sring){opacity:0!important;pointer-events:none!important}.smode,.sring{transition:opacity .3s}.shome[data-sphere]:not([data-bar]) mp-nexus-arc{--way:0;pointer-events:none}
  .shome[data-sphere=scenes] .smenu{display:none}mp-nexus-room{transition:opacity .3s,visibility .3s}.shome[data-sphere] mp-nexus-room{opacity:0;visibility:hidden}
  .shalo,.sdial{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);overflow:visible;fill:none;pointer-events:none;z-index:0}
  .shalo .echo{stroke:#8fe3f5;stroke-width:1.4;opacity:calc(.6 - var(--i)*.17);transform:scale(calc(1 + var(--lvl)*.12*(1 + var(--i))));transition:transform .12s}
  .shalo .hold{stroke:#fff;stroke-width:3;stroke-linecap:round;filter:drop-shadow(0 0 6px #9fe6ff)}.shalo.press .hold{animation:sfill .36s linear .12s both}.shalo.listening .hold{stroke-dasharray:62 38;animation:sturn 2.6s linear infinite}.shalo.thinking .hold{stroke-dasharray:18 32;animation:sturn 1s linear infinite}.shalo:is(.idle,.speaking) .hold{opacity:.35;stroke-width:1.5}
  @keyframes sfill{from{stroke-dashoffset:100;opacity:0}15%{opacity:1}to{stroke-dashoffset:0;opacity:1}}@keyframes sturn{from{rotate:0deg}to{rotate:360deg}}
  .sdial line{stroke:#9fc6e6;stroke-width:2;opacity:.4}.sdial line.on{stroke:#ffd08a;opacity:.95}.sdial .lit{stroke:#ffcf87;stroke-width:3;stroke-linecap:round;filter:drop-shadow(0 0 7px #ffae4a)}.sdial .knob{fill:#fff;filter:drop-shadow(0 0 9px #ffc56e)}
  .sdial .grab{stroke:transparent;stroke-width:44;pointer-events:stroke;touch-action:none;cursor:grab}
  :is(.stalk,.sreply){position:absolute;left:50%;transform:translateX(-50%);z-index:6;display:grid;justify-items:center;text-align:center;text-shadow:0 1px 10px rgba(0,8,18,.95),0 0 3px rgba(0,8,18,.9);bottom:calc(var(--foot) + var(--dock) + 172px);width:min(720px,calc(100% - 32px));animation:fade .3s ease-out}
  :is(.stalk,.sreply)::before{content:"";position:absolute;z-index:-1;inset:-60px -40px;background:radial-gradient(closest-side,rgba(3,12,22,.6),rgba(3,12,22,.34) 55%,transparent);pointer-events:none}
  .stalk{gap:8px;max-height:46%}.stalk small{font-size:15px;color:#a9dcec}.stalk p{margin:0;font-size:32px;line-height:1.25;text-wrap:balance}.stalk .said{font-size:26px;overflow:auto;max-height:30vh;scrollbar-width:none}.stalk .heard:has(~.said){font-size:18px;color:#c9dbec}
  .stalk .note{font-family:inherit;font-size:14px}.stalk .touched{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 20px}.stalk button{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 8px;font-size:15px;color:#e4f1fd}.stalk .quit{color:#a9c4da;font-size:14px}
  .sreply{pointer-events:none;gap:4px;bottom:calc(var(--foot) + var(--dock) + 128px)}.sreply.dial{bottom:calc(var(--foot) + var(--dock) + 152px)}.sreply b{font-size:38px;font-weight:400;line-height:1.15}.sreply small{display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:0 14px;font-size:16px;color:#d6e2f3}.sreply button{pointer-events:auto;min-height:44px;padding:0 6px;font-size:16px;color:#fff;text-decoration:underline;text-decoration-color:rgba(255,255,255,.4);text-underline-offset:4px}
  .swaves{position:absolute;left:50%;bottom:calc(var(--foot) + var(--dock) + 56px);width:0;height:0;z-index:3;pointer-events:none}.swaves i{position:absolute;left:-46vw;top:-33vw;width:92vw;height:66vw;border-radius:50%;border:2px solid hsl(var(--hue) 95% 80%);opacity:0;animation:swave 1.9s cubic-bezier(.15,.6,.4,1) calc(var(--i)*.2s) both}
  @keyframes swave{0%{transform:scale(.06);opacity:0}12%{opacity:.75}100%{transform:scale(1);opacity:0}}
  :host([layout=phone]) :is(.stalk){bottom:calc(var(--foot) + var(--dock) + 140px)}:host([layout=phone]) .stalk p{font-size:25px}:host([layout=phone]) .stalk .said{font-size:21px}:host([layout=phone]) .sreply{bottom:calc(var(--foot) + var(--dock) + 104px)}:host([layout=phone]) .sreply.dial{bottom:calc(var(--foot) + var(--dock) + 124px)}:host([layout=phone]) .sreply b{font-size:30px}:host([layout=phone]) .sreply small{font-size:14px}:host([layout=phone]) .swaves{bottom:calc(var(--foot) + var(--dock) + 44px)}
  @media(prefers-reduced-motion:reduce){.stage-plan,.smode,.sring{transition:none}.swaves{display:none}.shalo .hold,:is(.stalk,.sreply){animation:none!important}}
  .sscenes{position:absolute;left:50%;width:0;height:0;bottom:calc(var(--foot) + var(--dock) + 56px);z-index:5}.sscenes>button{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:84px;min-height:56px;font-size:13px;top:-22px;animation:fade .4s ease-out both}
  .sscenes .talk{right:74px}.sscenes .set{left:74px}.sscenes .first{left:-120px;top:-170px;width:240px;font-size:18px;gap:10px}
  .sscenes .tip{position:absolute;left:-150px;width:300px;bottom:62px;margin:0;text-align:center;font-size:14px;color:#c3d6e8;text-shadow:0 1px 8px rgba(0,8,18,.95),0 0 2px rgba(0,8,18,.85);pointer-events:none}
  .sday{position:absolute;left:16px;right:16px;bottom:var(--foot);z-index:3;padding:14px 20px 8px 14px;border-radius:24px}
  .sside{position:absolute;left:20px;top:190px;bottom:calc(var(--foot) + var(--dock) + 14px);width:390px;z-index:4;display:flex;flex-direction:column;justify-content:flex-start;pointer-events:none}.sside>.panel{pointer-events:auto;max-height:100%;min-height:0}
  .shome:has(.sside) .shead>:not(.hclock,.spulse){display:none}
  :host([layout=phone]) .shead{left:16px;max-width:calc(100% - 92px)}:host([layout=phone]) .hclock{font-size:42px}:host([layout=phone]) .spulse{font-size:16px}:host([layout=phone]) .stools{right:14px;gap:8px}
  :host([layout=phone]) .shome[data-history]{--dock:128px}
  :host([layout=phone]) .sbar{height:88px;grid-template-columns:minmax(0,1fr) 84px minmax(0,1fr);gap:3px}
  :host([layout=phone]) .sbar .smode{width:72px;height:60px;padding-bottom:18px;gap:3px;font-size:13px}
  :host([layout=phone]) .sscenes .talk{right:46px}:host([layout=phone]) .sscenes .set{left:46px}:host([layout=phone]) .sscenes>button:not(.first){width:72px;top:-14px;font-size:13px}:host([layout=phone]) .sscenes .tip{font-size:13px;bottom:52px;left:-130px;width:260px}
  /* In a room the sphere stays alone under the bar; on a low page it leaves the place when there is none. */
  .shome[data-inside] :is(.smode,.sring){visibility:hidden}.shome[data-inside] mp-nexus-arc{--way:0;pointer-events:none}.shome[data-inside=left] .shead{display:none}@media(max-width:759px){.shome[data-inside=left] .sbar{display:none}}
  mp-nexus-room{--low:calc(var(--foot) + var(--dock) + 124px)}:host([layout=phone]) mp-nexus-room{--low:calc(var(--foot) + var(--dock) + 98px)}
  .shome[data-inside] .shead>:not(.hclock,.spulse){display:none}mp-nexus-room{z-index:3}.shome[data-inside] .spulse{display:none}
  .shome:has(~.sremote) :is(mp-nexus-room,.sbar,.stools){visibility:hidden}
  .sremote{position:absolute;inset:0;z-index:20;display:grid;place-items:center;overflow:auto;background:radial-gradient(circle at 50% 55%,rgba(3,12,22,.95),rgba(3,12,22,.8));animation:fade .25s ease-out}.sremote>div{width:min(420px,calc(100vw - 36px));padding:14px 0 20px;box-sizing:border-box}
  .sremote header{display:flex;justify-content:space-between;align-items:center;gap:12px}.sremote header b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:22px;font-weight:600}.sremote .rclose{display:flex;align-items:center;gap:7px;flex:none;min-height:44px;font-size:15px;color:#cfe6fb}
  @media(max-height:499px) and (min-width:600px){.sremote>div{width:min(760px,calc(100vw - 60px));padding:6px 0}.sremote .remote-body{max-width:none;width:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 32px;align-content:start}.sremote .rc-nav{grid-row:1/span 6}}
  :host([layout=phone]) .sorb{width:84px;height:84px}:host([layout=phone]) .sorb mp-nexus-orb{inset:-18px}:host([layout=phone]) .sscenes{bottom:calc(var(--foot) + var(--dock) + 44px)}
  :host([layout=phone]) .sday{left:10px;right:10px;padding:14px 14px 8px 10px}
  @media(prefers-reduced-motion:reduce){.sscenes>button{animation:none}}
  /* While its rooms are pointed at, the house stays in full light. */
  .shome[data-sphere=scenes][data-aim]:not([data-scenic]) .stage-plan{opacity:1!important;transform:translateY(-6%) scale(.86)}:host([layout=phone]) .shome[data-sphere=scenes][data-aim]:not([data-scenic]) .stage-plan{transform:translateY(-5%)}.shome[data-aim]::before{opacity:.5!important}
  .sreply .after{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:0 6px;font-size:15px;color:#c9dbeb}.sreply .after button{font-size:16px;padding:0 9px}:host([layout=phone]) .sreply .after{font-size:14px;gap:0 2px}:host([layout=phone]) .sreply .after button{font-size:14px;padding:0 6px}
  .spulse small.say button{display:inline;min-height:0;padding:9px 0;margin:-9px 0;color:#fff;font-weight:600;text-decoration:underline;text-decoration-color:#8fcaff99;text-decoration-thickness:1px;text-underline-offset:5px}.spulse small.say button::after,.spulse small.say button::before{display:none}.spulse small.say button[aria-pressed=true]{color:#8fcaff;margin-right:7px}.spulse small.say button:focus-visible{outline:none;border-radius:4px;background:#8fcaff38;text-decoration-thickness:2px}.spulse small.say button.do{text-decoration:none;color:#9fd2ff}.spulse small.say button:disabled{opacity:.5}.spulse small.say span{white-space:nowrap}.shome:has(small.say)[data-sphere=scenes] .shead{z-index:12}@media(max-height:480px) and (orientation:landscape){.spulse small.say{display:block;max-width:196px}.spulse small.say i{display:none}}.spulse small.say i{font-style:normal}
  .thread{list-style:none;margin:0;padding:4px 0 8px;position:relative}.thread::before{content:"";position:absolute;left:7px;top:26px;bottom:34px;width:1.5px;background:linear-gradient(#8fcaff80,#8fcaff1f)}.thread li{display:flex;align-items:center;gap:14px;min-height:62px}.thread li>i{flex:none;width:9px;height:9px;margin:0 3px;border-radius:50%;background:rgb(var(--c));box-shadow:0 0 0 4px rgba(var(--c),.22),0 0 12px 3px rgba(var(--c),.6);z-index:1}.thread .what{flex:1;min-width:0;text-align:left;border:0;background:none;padding:6px 0;color:inherit;font:inherit;min-height:44px;cursor:pointer}.thread b{display:block;font-size:16px;font-weight:600;color:#fff}.thread small{display:block;font-size:14px;color:#c9dbeb;line-height:1.35}.thread .undo{flex:none;border:0;background:none;min-height:44px;min-width:44px;padding:0 4px;font:inherit;font-size:15px;font-weight:600;color:#9fd2ff;cursor:pointer}.thread li.gone{opacity:.55}.thread li.gone>i{box-shadow:none;background:#8aa0b4}
  .ssun{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border:0;padding:0;background:none;border-radius:50%;z-index:2;cursor:pointer;touch-action:none}.ssun[data-held]{cursor:grab;z-index:4}.ssun[data-held]::after{content:"";position:absolute;inset:7px;border-radius:50%;border:1.5px solid #fff9;}.ssun[data-held]:active{cursor:grabbing}
  @media(min-height:1001px){:host([layout=portrait]) .sside:has(.thread)>.panel{max-height:350px}}
  .shome[data-forecast] :is(.sbar,.swaves){visibility:hidden}.shome[data-forecast] .shead small{font-size:17px}@media(max-height:480px){.shome[data-forecast] .spulse small{display:block}.shome[data-forecast] .stools{visibility:hidden}.shome[data-forecast] .shead{max-width:230px}}.sfore{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:8px;max-width:1240px;margin:0 auto;padding:8px 10px 6px 14px}.sfore .fx{width:44px;height:48px;display:grid;place-items:center;border:0;background:none;color:#dbe7f2;cursor:pointer;border-radius:12px}:host([layout=phone]) .sfore{gap:0;padding:6px 4px 4px 8px}
  .shome[data-bar] .sscenes>button{display:none}.shome[data-bar] .sbar{z-index:6}
  @media(max-height:619px){.shome:not([data-peek]) .sscenes .tip{display:none}.shome[data-sphere=scenes]:not([data-scenic]) .stage-plan{opacity:.45}}
  mp-nexus-daylight.backdrop{background:none}
  mp-nexus-sky{z-index:-1}.full mp-nexus-sky{z-index:0}
  .shade{z-index:-1;background:linear-gradient(180deg,rgba(4,14,26,.35),rgba(4,14,26,.75))}
  .serif{font-family:var(--mp-display-font,Georgia,serif);font-weight:400}
  .lbl{font-size:13px;letter-spacing:.22em;color:var(--t2);text-transform:uppercase}
  .muted{color:var(--t2)}
  .glass{background:linear-gradient(145deg,color-mix(in srgb,var(--mp-tint,#12344f) calc(var(--mp-opacity,.62)*100%),transparent),rgb(from var(--mp-tint,#12344f) r g b / calc(var(--mp-opacity,.62) + .1)) 72%),linear-gradient(180deg,rgba(255,255,255,.08),transparent 28%);
    border:1px solid var(--border);box-shadow:0 20px 50px rgba(0,8,18,calc(var(--mp-shadow,.35) + 0)),inset 0 1px rgba(255,255,255,.12);backdrop-filter:blur(var(--mp-blur,24px)) saturate(145%);-webkit-backdrop-filter:blur(var(--mp-blur,24px)) saturate(145%)}

  /* The frame of the app, one grid per kind of screen. */
  .app{position:absolute;inset:0;display:grid;gap:12px;padding:12px}
  :host([layout=phone]) .app{grid-template:"main" minmax(0,1fr) / minmax(0,1fr);padding:0;gap:0}
  :host([layout=portrait]) .app{grid-template:"main" minmax(0,1.15fr) "side" minmax(0,1fr) "nav" auto / minmax(0,1fr);padding:0 16px;gap:8px}
  :host([layout=rail]) .app{grid-template:"nav main side" minmax(0,1fr) / 92px minmax(0,1.33fr) minmax(320px,1fr);padding:12px 12px 12px 0}
  :host([layout=rail]) .rail{margin:-12px 0}
  :host([layout=desk]) .app{grid-template:"head head" 64px "main side" minmax(0,1fr) / minmax(0,1.7fr) minmax(360px,1fr);padding:12px 16px 16px;max-width:var(--mp-max-width,1560px);margin:0 auto}
  .main{grid-area:main}.side{grid-area:side}

  /* Panels: a header, then a body that scrolls on its own. */
  .panel{position:relative;display:flex;flex-direction:column;min-height:0;min-width:0;overflow:hidden;border-radius:var(--mp-radius,24px)}
  .panel.card{border-radius:var(--mp-radius,24px)}
  :host([layout=phone]) .main,:host([layout=portrait]) .main{border-radius:0;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}
  .hd{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:16px 20px 12px;min-width:0}
  .hd>div{min-width:0}
  .hd .title{font-size:24px;line-height:1.15;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .hd .rgt{margin-left:auto;display:flex;align-items:center;gap:8px;flex:0 0 auto}
  .body{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 20px 18px;display:flex;flex-direction:column;gap:12px;scrollbar-width:thin;scrollbar-color:var(--mp-control-border,rgba(213,234,255,.12)) transparent}
  .body>*{flex-shrink:0}
  :host([layout=phone]) .hd{padding:max(14px,env(safe-area-inset-top),var(--safe-area-inset-top,0px)) 16px 10px}
  :host([layout=phone]) .body{padding:0 14px 104px}
  :host([layout=portrait]) .hd{padding:18px 4px 10px}:host([layout=portrait]) .main .body{padding:0 4px 12px}

  /* Buttons. */
  .ib{display:grid;place-items:center;width:38px;height:38px;flex:0 0 auto;border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:rgba(197,220,243,.1);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));color:#dbe8f5}
  .ib:hover{background:rgba(197,220,243,.16)}
  .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:0 16px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent);color:#dae7f3;font-weight:600;font-size:13px;white-space:nowrap}
  .btn:hover{background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 88.71%),100%),transparent)}
  .btn.primary{background:var(--mp-primary-background,var(--accent));color:var(--mp-on-accent,#061421);border-color:color-mix(in srgb,var(--accent) 70%,white);box-shadow:0 0 24px color-mix(in srgb,var(--accent) 27%,transparent)}
  .btn.gold{color:#0a2338;background:linear-gradient(135deg,#ffe481,#ffc540);border-color:#ffea9d;box-shadow:0 8px 22px rgba(255,192,45,.2)}
  .btn:disabled{opacity:.45;cursor:default}
  .pill{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:99px;font-size:13px;white-space:nowrap;background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 80.65%),100%),transparent);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));color:#dbe8f5}
  .pill b{color:#fff}
  button.pill:hover{background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 88.71%),100%),transparent)}
  .pill[aria-pressed=true]{border-color:color-mix(in srgb,var(--accent) 70%,white);background:color-mix(in srgb,var(--accent) 25%,transparent);color:#fff}
  .pill.warn{border-color:rgba(255,212,92,.5)}
  .stat{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;-webkit-mask:linear-gradient(90deg,#000 88%,transparent)}.stat::-webkit-scrollbar{display:none}
  .sec{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
  .sec b{font-size:15px}.sec a,.sec button{color:var(--accent);font-size:13px}
  .rlab{font-size:13px;font-weight:800;letter-spacing:.15em;color:var(--accent);margin:4px 0 0;text-transform:uppercase}

  /* Navigation: a bar of tabs at the bottom, a rail on the left, or a header on top. */
  .tabbar{grid-area:nav;display:flex;justify-content:space-around;gap:2px;padding:8px;border-radius:calc(var(--mp-radius,22px) * 22 / 22);margin:0 0 14px}
  :host([layout=phone]) .tabbar{position:absolute;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom),var(--safe-area-inset-bottom,0px));z-index:8;margin:0}
  .tabbar a,.tabbar button{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 4px;border-radius:calc(var(--mp-radius,22px) * 12 / 22);font-size:13px;color:var(--t2)}
  .tabbar a span:last-child,.tabbar button span:last-child{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tabbar a[aria-current=page],.tabbar button[aria-current=page]{color:#fff;background:color-mix(in srgb,var(--accent) 22%,transparent)}
  .rail{grid-area:nav;display:flex;flex-direction:column;align-items:center;gap:8px;padding:18px 0;background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 88.71%),100%),transparent);border-right:1px solid var(--mp-control-border,rgba(213,234,255,.12));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
  .rail a,.rail button{display:flex;flex-direction:column;align-items:center;gap:4px;width:76px;padding:10px 4px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);font-size:13px;color:var(--t2);text-align:center}
  .rail a[aria-current=page],.rail button[aria-current=page]{color:#fff;background:color-mix(in srgb,var(--accent) 22%,transparent)}
  .rail .logo{margin-bottom:14px}
  .logo{width:46px;height:46px;flex:0 0 auto;display:grid;place-items:center;border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:rgba(255,212,92,.12);border:1px solid rgba(255,225,138,.3);color:#ffe175;font:italic 21px/1 "Bodoni MT",Didot,Georgia,serif;letter-spacing:-.1em;padding-right:.1em}
  .dhead{grid-area:head;display:flex;align-items:center;gap:20px;padding:0 16px;border-radius:calc(var(--mp-radius,22px) * 20 / 22);min-width:0}
  .dhead .brand b{display:block;font:20px/1.1 var(--mp-display-font,Georgia,serif);white-space:nowrap}
  .dhead .brand .lbl{margin-top:3px}
  .dhead nav{display:flex;gap:4px;padding:4px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 48.39%),100%),transparent);margin-left:24px;min-width:0}
  .dhead nav a,.dhead nav button{display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:calc(var(--mp-radius,22px) * 11 / 22);color:#dbe8f5;font-size:14px;border:1px solid transparent;white-space:nowrap}
  .dhead nav a:hover,.dhead nav button:hover{background:rgba(255,255,255,.06)}
  .dhead nav a[aria-current=page],.dhead nav button[aria-current=page]{background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 55%,transparent),color-mix(in srgb,var(--accent) 40%,#0a2338));border-color:color-mix(in srgb,var(--accent) 70%,white)}
  .clock{margin-left:auto;text-align:right;flex:0 0 auto}.clock b{font:24px/1 var(--mp-display-font,Georgia,serif)}.clock small{display:flex;align-items:center;justify-content:flex-end;gap:6px;color:var(--t2);font-size:13px;margin-top:3px}
  .clock i{width:6px;height:6px;border-radius:50%;background:#79e6ae}.clock i.off{background:#ff9d7a}
  @container (max-width:1320px){.dhead nav a,.dhead nav button{padding:9px 11px}.dhead nav{margin-left:8px}}

  /* The plan, floating on the photo. */
  .plan3d{position:relative;flex:1 1 auto;min-height:220px}
  .plan3d mp-spatial-viewer{position:absolute;inset:0;filter:drop-shadow(0 18px 30px rgba(0,10,25,.45))}
  /* The hologram has no frame: the panel of the home page leaves the photo to it, and no filter stands between them. */
  .plan3d mp-spatial-viewer[hologram]{filter:none}
  :host([hologram]) .main:has(>.body>.plan3d.hero){background:none;border-color:transparent;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;text-shadow:0 1px 6px rgba(0,8,18,.75)}
  .plan3d.banner{flex:0 0 auto;height:var(--banner,190px);min-height:0}
  .plan3d .fsb{position:absolute;top:8px;right:8px;z-index:3}
  .plan3d .chipsL{position:absolute;left:0;bottom:8px;z-index:3;display:flex;gap:6px;pointer-events:none}
  .side .plan3d{margin:0 -8px}
  .layers{display:flex;gap:4px;padding:4px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 72.58%),100%),transparent);border:1px solid var(--line)}
  .layers button{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;padding:8px 4px;border-radius:calc(var(--mp-radius,22px) * 10 / 22);font-size:13px;color:var(--t2)}
  .layers button span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  :host([layout=phone]) .layers button{font-size:13px;gap:4px;padding:8px 2px}
  .layers button[aria-pressed=true]{background:color-mix(in srgb,var(--accent) 25%,transparent);color:#fff}
  .houses{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}

  /* Tiles: a device, its state, a touch to switch it. */
  .tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
  :host([layout=phone]) .tgrid{grid-template-columns:1fr 1fr}
  .tl{position:relative;border-radius:calc(var(--mp-radius,22px) * 18 / 22);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent);min-width:0;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
  .tl:hover{border-color:var(--mp-control-border,rgba(213,234,255,.12))}
  .tl .tap{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;height:100%;min-height:92px;padding:12px;border-radius:inherit;text-align:left}
  .tl .ti{width:34px;height:34px;border-radius:calc(var(--mp-radius,22px) * 11 / 22);display:grid;place-items:center;background:rgba(197,220,243,.1);margin-bottom:6px}
  .tl b{font-size:13px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tl small{font-size:13px;color:var(--t2);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tl.on{background:radial-gradient(circle at 15% 10%,rgba(255,210,75,.28),transparent 60%),rgba(40,45,50,.55);border-color:rgba(255,225,138,.45)}
  .tl.on .ti{color:#ffe175;background:rgba(255,216,89,.18);box-shadow:0 0 18px rgba(255,192,45,.3)}
  .tl.on small{color:#ffe7a6}
  .tl.blue{background:radial-gradient(circle at 15% 10%,color-mix(in srgb,var(--accent) 28%,transparent),transparent 60%),color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 72.58%),100%),transparent);border-color:color-mix(in srgb,var(--accent) 45%,transparent)}
  .tl.blue .ti{color:#bfe0ff;background:color-mix(in srgb,var(--accent) 20%,transparent)}
  .tl.off{opacity:.55}
  .tl .more{position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:calc(var(--mp-radius,22px) * 9 / 22);display:grid;place-items:center;color:var(--t2)}
  .tl .more:hover{background:rgba(255,255,255,.08);color:#fff}

  /* Rows and groups of rows. */
  .sg{border-radius:calc(var(--mp-radius,22px) * 18 / 22);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent);padding:0 12px}
  .rw{display:flex;align-items:center;gap:10px;width:100%;padding:9px 0;border-bottom:1px solid var(--mp-control-border,rgba(213,234,255,.12));text-align:left;min-width:0}
  .sg>.rw:last-child,.sg>:last-child .rw{border:0}
  .rw .ib{width:34px;height:34px;border-radius:calc(var(--mp-radius,22px) * 11 / 22)}
  .rw>div{min-width:0}.rw b{font-size:13px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rw small{font-size:13px;color:var(--t2);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rw .end{margin-left:auto;flex:0 0 auto;display:flex;align-items:center;gap:8px;color:var(--t2)}
  a.rw:hover b,button.rw:hover b{color:#fff}
  .live{display:flex;align-items:center;gap:10px;padding:12px;border-radius:calc(var(--mp-radius,22px) * 18 / 22);min-width:0;text-align:left;width:100%}
  .live>div{min-width:0}.live b{font-size:13px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.live small{font-size:13px;color:var(--t2);display:block}
  .art{position:relative;overflow:hidden;width:46px;height:46px;flex:0 0 auto;border-radius:calc(var(--mp-radius,22px) * 12 / 22);background:radial-gradient(circle at 30% 30%,#ffb46b,transparent 45%),radial-gradient(circle at 75% 70%,#d4417a,transparent 50%),linear-gradient(135deg,#3a1c5c,#14284f);background-size:cover;background-position:center}
  .tgl{display:inline-block;width:40px;height:24px;border-radius:99px;background:var(--accent);position:relative;flex:0 0 auto}.tgl::after{content:'';position:absolute;right:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:right .15s,left .15s}
  .tgl.off{background:rgba(255,255,255,.2)}.tgl.off::after{right:auto;left:3px}
  .empty{padding:18px;border-radius:calc(var(--mp-radius,22px) * 18 / 22);border:1px dashed var(--mp-control-border,rgba(213,234,255,.12));color:var(--t2);font-size:13px;text-align:center}

  /* Rooms. */
  .rgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
  :host([layout=phone]) .rgrid{grid-template-columns:1fr 1fr}
  .rm{border-radius:calc(var(--mp-radius,22px) * 20 / 22);padding:12px;min-height:104px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 72.58%),100%),transparent);text-align:left;min-width:0}
  .rm:hover{border-color:var(--mp-control-border,rgba(213,234,255,.12))}
  .rm b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rm .bd{display:flex;gap:4px;flex-wrap:wrap}
  .rm .bd span{font-size:13px;padding:3px 7px;border-radius:99px;background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 96.77%),100%),transparent);border:1px solid var(--mp-control-border,rgba(213,234,255,.12))}
  .rm .bd .w{color:var(--warn);border-color:rgba(255,212,92,.4)}.rm .bd .a{color:#ffb4b4;border-color:rgba(255,180,180,.4)}
  .rm.lit{background:radial-gradient(circle at 80% 0,rgba(255,210,75,.25),transparent 60%),color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 72.58%),100%),transparent)}
  .rh{display:flex;align-items:center;gap:8px;min-width:0}.rh b{font-size:15px}.rh small{color:var(--t2);font-size:13px}.rh .end{margin-left:auto}
  .secg{display:flex;align-items:center;gap:8px}.secg b{font-size:14px}.secg small{color:var(--t2);font-size:13px}
  .acts{display:flex;gap:8px}.acts .btn{flex:1;min-width:0;padding:0 8px}

  /* Multimédia. */
  .player{display:flex;flex-direction:column;gap:12px;align-items:stretch}
  .cover{position:relative;overflow:hidden;width:min(100%,280px,38cqh);aspect-ratio:1;margin:0 auto;border-radius:calc(var(--mp-radius,22px) * 22 / 22);box-shadow:0 20px 50px rgba(0,0,0,.45);background:radial-gradient(circle at 30% 30%,#ffb46b,transparent 45%),radial-gradient(circle at 75% 70%,#d4417a,transparent 50%),linear-gradient(135deg,#3a1c5c,#14284f);background-size:cover;background-position:center}
  .media-image{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.media-image[hidden]{display:none}
  .th{position:relative;display:grid;place-items:center;aspect-ratio:1;overflow:hidden;border:1px solid var(--line);border-radius:calc(var(--mp-radius,22px) * 12 / 22);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 80.65%),100%),transparent);color:var(--t2)}
  .main{container-type:size}
  .bar{height:5px;border-radius:99px;background:rgba(206,226,246,.18);position:relative}
  .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:linear-gradient(90deg,var(--accent),#b9dcff)}
  .ctl{display:flex;justify-content:space-between;align-items:center;padding:0 12px}
  .ctl button{display:grid;place-items:center;width:44px;height:44px;border-radius:50%}
  .ctl button:disabled{opacity:.35}
  .ctl .play{width:64px;height:64px;background:linear-gradient(135deg,#f7fbff,#c9def3);color:#0a2338;box-shadow:0 10px 30px color-mix(in srgb,var(--accent) 35%,transparent)}
  .vol{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px}
  input[type=range]{width:100%;accent-color:var(--accent)}
  select{min-height:38px;padding:0 10px;border-radius:calc(var(--mp-radius,22px) * 12 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 96.77%),100%),transparent);color:inherit;font:inherit;font-size:13px}
  /* The open list is drawn by the system: a solid background in the house's tint, light text, like the rest of the glass. */
  select{color-scheme:dark}
  select option,select optgroup{background:color-mix(in srgb,var(--mp-tint,#12344f) 55%,#0c0c10);color:#f4f1ec}
  select option:checked{background:color-mix(in srgb,var(--mp-accent,#69b7ff) 45%,#0c0c10);color:#fff}
  select option:disabled{color:#f4f1ec80}

  :host([layout=phone]) .mtabs button:not([aria-pressed=true]) span,.side .mtabs button:not([aria-pressed=true]) span{display:none}
  :host([layout=phone]) .mtabs button[aria-pressed=true],.side .mtabs button[aria-pressed=true]{flex:2.2}
  .plan3d.banner{overflow:hidden}
  .cover.spin{animation:breathe 6s ease-in-out infinite}
  @keyframes breathe{50%{transform:scale(1.015);box-shadow:0 26px 60px rgba(0,0,0,.5),0 0 40px color-mix(in srgb,var(--accent) 22%,transparent)}}
  .track{position:relative;text-align:center;min-width:0}.track .serif{font-size:26px;line-height:1.15;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.track .muted{margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .playing-source{align-self:center;display:flex;align-items:center;gap:7px;max-width:100%;color:var(--t2);font-size:13px}.playing-source span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .seek .bar.can{cursor:pointer;height:6px}
  .times{display:flex;justify-content:space-between;margin-top:6px;font-size:13px;color:var(--t2);font-variant-numeric:tabular-nums}
  .ctl .sm{position:relative;width:40px;height:40px;color:var(--t2)}
  .ctl .sm[aria-pressed=true]{color:var(--accent)}
  .ctl .sm .one{position:absolute;right:6px;top:6px;font-size:9px;font-weight:800}
  .vol .ib{width:34px;height:34px;border-radius:calc(var(--mp-radius,22px) * 11 / 22)}
  .vol.mini{grid-template-columns:auto 1fr 40px;gap:8px;padding:0 0 10px 44px}.vol.mini span{font-size:13px;text-align:right}
  .eq{width:6px;height:6px;border-radius:50%;background:#79e6ae;box-shadow:0 0 8px #79e6ae}
  .srcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
  .src{display:flex;align-items:center;gap:8px;padding:8px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent);text-align:left;min-width:0}
  .src b{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.src .ib{width:30px;height:30px;border-radius:calc(var(--mp-radius,22px) * 10 / 22)}
  .source-logo{width:32px;height:30px;flex:0 0 32px;border-radius:calc(var(--mp-radius,22px) * 9 / 22);display:grid;place-items:center;font-size:13px;font-weight:800;letter-spacing:-.04em;background:rgba(255,255,255,.1);color:#fff}
  .source-logo img{display:block;width:72%;height:72%;object-fit:contain;filter:invert(1)}
  .source-logo.netflix{background:#8e1118}.source-logo.spotify{background:#176d46}.source-logo.youtube{background:#aa1717}.source-logo.apple{background:#252a33}.source-logo.plex{background:#8d6816}.source-logo.tidal{background:#111}.source-logo.deezer{background:#433579}.source-logo.airplay{background:#284d74}.source-logo.soundcloud{background:#c35e21}.source-logo.radiofrance{background:#31365f}.source-logo.sonos{background:#252a33}
  .media-assistant{padding:12px;margin:10px 0;border:1px solid var(--line);border-radius:calc(var(--mp-radius,22px) * 16 / 22);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 54.84%),100%),transparent)}.media-assistant p{font-size:13px}.music-connected b{font-size:13px}.music-connected small{font-size:13px;color:var(--t2);margin-top:2px}
  .media-search{display:flex;gap:8px;margin:0}.media-search input{flex:1;min-width:0;padding:10px 12px;border:1px solid var(--line);border-radius:calc(var(--mp-radius,22px) * 12 / 22);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 93.55%),100%),transparent);color:var(--t1);font:inherit}.media-search input:focus-visible{outline:2px solid var(--mp-accent,#69b7ff);outline-offset:2px}
  .favorite-current{min-height:34px}.library-open{display:flex;flex-direction:column;gap:6px;text-align:left;min-width:0;width:100%}.library-open b{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.favorite-add{position:absolute;right:6px;top:6px;width:30px;height:30px;display:grid;place-items:center;border-radius:50%;background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 129.03%),100%),transparent);border:1px solid var(--border)}
  .remote-body{--rk-face:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 84%),100%),transparent);--rk-edge:color-mix(in srgb,var(--mp-control-border,rgba(213,234,255,.14)) 100%,rgba(255,255,255,.06));--rk-glow:color-mix(in srgb,var(--mp-accent,#69b7ff) 34%,transparent);display:flex;flex-direction:column;gap:14px;width:min(100%,348px);margin:0 auto;padding-bottom:6px}
  .remote-body button{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
  .rkey{position:relative;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;color:#e6f0fa;border:1px solid var(--rk-edge);background:linear-gradient(180deg,rgba(255,255,255,.11),rgba(255,255,255,.015)),var(--rk-face);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),inset 0 -2px 6px rgba(0,0,0,.22),0 8px 18px rgba(0,0,0,.28);transition:transform .12s ease,box-shadow .12s ease,background-color .12s ease}
  .rkey b{font-size:20px;font-weight:600;letter-spacing:.01em}
  .rkey:active:not(:disabled){transform:scale(.93);box-shadow:inset 0 2px 8px rgba(0,0,0,.35),0 0 0 4px var(--rk-glow);color:var(--mp-accent,#69b7ff)}
  .rkey:focus-visible{outline:2px solid var(--mp-accent,#69b7ff);outline-offset:3px}.rkey:disabled{opacity:.35;cursor:not-allowed}
  .rkey[aria-pressed=true]{color:var(--mp-accent,#69b7ff);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 0 0 3px var(--rk-glow)}
  .rkey-wrap{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}.rkey-wrap small{max-width:76px;font-size:13px;line-height:1.2;color:var(--t2);text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .rkey-wrap.power .rkey{color:#ff8a80;background:linear-gradient(180deg,rgba(255,120,110,.2),rgba(255,120,110,.04)),var(--rk-face);border-color:rgba(255,138,128,.32)}.rkey-wrap.power.on .rkey{color:#ff6b5e}
  .rkey-wrap.muted .rkey{color:#ffcf6b}

  .remote-tools{display:flex;justify-content:center;gap:0;margin:0 auto;padding:4px;border-radius:99px;border:1px solid var(--rk-edge);background:var(--rk-face)}.remote-tools button{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 18px;border-radius:99px;color:var(--t2);font-weight:600;font-size:13px;transition:background .15s ease,color .15s ease}.remote-tools button[aria-pressed=true]{color:#0a2338;background:linear-gradient(160deg,#fbfdff,#c3d8ee)}
  .remote-keyboard{display:flex;flex-wrap:wrap;gap:8px;padding:12px;border:1px solid var(--rk-edge);border-radius:calc(var(--mp-radius,22px) * 18 / 22);background:var(--rk-face)}.remote-keyboard input{flex:1 1 100%;min-width:0;padding:12px 14px;border:1px solid var(--line);border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:rgba(0,0,0,.18);color:var(--t1);font:inherit;font-size:16px}.remote-keyboard input:focus-visible{outline:2px solid var(--mp-accent,#69b7ff);outline-offset:2px}.remote-keyboard .btn{flex:1 1 auto;justify-content:center}.remote-keyboard .btn:disabled{opacity:.45}.remote-keyboard small{flex:1 1 100%;font-size:13px;color:var(--t2)}
  .remote-digits{display:grid;grid-template-columns:repeat(3,64px);justify-content:center;gap:14px 22px}.remote-digits .rkey{width:64px;height:64px}.remote-digits .zero{grid-column:2}
  .remote-colors{display:flex;justify-content:center;gap:10px}.remote-colors button{display:grid;place-items:center;width:62px;height:34px;border-radius:99px;border:1px solid var(--rk-edge);background:var(--rk-face);transition:transform .12s ease}.remote-colors i{display:block;width:34px;height:8px;border-radius:99px;box-shadow:0 0 12px currentColor}.remote-colors .red{color:#ef5350}.remote-colors .green{color:#43c27a}.remote-colors .yellow{color:#f2cc45}.remote-colors .blue{color:#4b8df0}.remote-colors i{background:currentColor}.remote-colors button:active{transform:scale(.92)}
  .remote-apps{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:10px}.remote-app{display:flex;flex-direction:column;align-items:center;gap:7px;padding:12px 6px 10px;border-radius:calc(var(--mp-radius,22px) * 18 / 22);border:1px solid var(--rk-edge);background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.01)),var(--rk-face);transition:transform .12s ease}.remote-app:active{transform:scale(.95)}.remote-app .source-logo{width:40px;height:40px;border-radius:12px}.remote-app .source-logo.prime{display:grid;place-items:center;background:#0f79af}.remote-app .source-logo.prime b{font-size:13px;color:#fff;letter-spacing:.02em}.remote-app small{font-size:13px;font-weight:600;color:var(--t1)}
  .remote-shortcuts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px 6px;justify-items:center;padding:14px 8px;border-radius:calc(var(--mp-radius,22px) * 20 / 22);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 40%),100%),transparent)}.remote-shortcuts .rkey{width:50px;height:50px}
  /* The remote: the screen is the remote. A surface to slide on (or a classic pad), then volume, four keys, playback and a drawer for the rest. */
  .remote-body{gap:12px;width:min(100%,520px);flex:1 1 auto;min-height:0}
  .rc-head{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px}
  .rc-title{display:flex;align-items:center;gap:8px;min-width:0;min-height:44px;padding:0 4px;color:var(--t1);text-align:left}.rc-title:disabled{cursor:default}
  .rc-title .rt{display:flex;flex-direction:column;min-width:0}.rc-title small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px;color:var(--t2)}.rc-title b{font:600 17px var(--serif,inherit);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-title svg{flex:none;color:var(--accent)}.rc-title[aria-expanded=true] svg{transform:rotate(180deg)}
  .rc-menu{position:absolute;z-index:6;left:0;right:0;top:calc(100% + 6px);display:flex;flex-direction:column;gap:2px;padding:6px;border-radius:calc(var(--mp-radius,22px) * 22 / 22);border:1px solid var(--rk-edge);background:color-mix(in srgb,var(--mp-tint,#12344f) 92%,#000);box-shadow:0 18px 40px rgba(0,0,0,.45)}
  .rc-menu button{display:flex;align-items:center;gap:12px;min-height:50px;padding:0 12px;border-radius:14px;color:var(--t1);text-align:left}.rc-menu button.on{background:color-mix(in srgb,var(--accent) 24%,transparent)}
  .rc-menu .mt{display:flex;flex-direction:column;flex:1;min-width:0}.rc-menu .mt b{font-size:14px;font-weight:600}.rc-menu .mt small{font-size:13px;color:var(--t2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rc-link{flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;font-size:13px;color:var(--t2)}
  .rc-link select{flex:1 1 190px;min-width:0;min-height:36px;padding:0 10px;border-radius:12px;border:1px solid var(--rk-edge);background:var(--rk-face);color:var(--t1);font:inherit}
  .rc-modes{display:inline-flex;padding:3px;border-radius:99px;border:1px solid var(--rk-edge);background:var(--rk-face)}
  .rc-modes button{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border-radius:99px;font-size:13px;font-weight:600;color:var(--t2);transition:background .15s,color .15s}
  .rc-modes button[aria-checked=true]{background:color-mix(in srgb,var(--accent) 28%,transparent);color:#fff}.rc-modes button:disabled{opacity:.4;cursor:not-allowed}
  .rc-nav{position:relative;flex:1 1 220px;min-height:200px;border-radius:calc(var(--mp-radius,22px) * 32 / 22);border:1px solid var(--rk-edge);background:radial-gradient(circle at 50% 46%,color-mix(in srgb,var(--accent) 22%,transparent),transparent 64%),linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.01)),var(--rk-face);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 18px 44px rgba(0,0,0,.34);overflow:hidden}
  .rc-nav .track-surface{position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;display:grid;place-items:center;cursor:grab;color:#dbe8f5}.rc-nav .track-surface:active{cursor:grabbing;background:color-mix(in srgb,var(--accent) 9%,transparent)}.rc-nav .track-surface:focus-visible{outline:2px solid var(--mp-accent,#69b7ff);outline-offset:-4px}
  .rc-nav .hint{display:flex;flex-direction:column;align-items:center;gap:12px;pointer-events:none}.rc-nav .hint b{font-size:13px;font-weight:500;color:var(--t2);text-align:center;max-width:70%}
  .rc-nav .edge{position:absolute;display:grid;place-items:center;color:rgba(223,236,250,.5);pointer-events:none}.rc-nav .edge.u{top:12px;left:0;right:0}.rc-nav .edge.d{bottom:12px;left:0;right:0}.rc-nav .edge.l{left:12px;top:0;bottom:0}.rc-nav .edge.r{right:12px;top:0;bottom:0}
  .rc-ok{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;font-size:17px;font-weight:700;letter-spacing:.04em;color:#0a2338;background:linear-gradient(160deg,#fbfdff,#bcd3ea);box-shadow:0 10px 26px rgba(0,0,0,.35),0 0 0 8px rgba(255,255,255,.07),0 6px 28px color-mix(in srgb,var(--accent) 30%,transparent)}
  .rc-nav button.rc-ok{transition:transform .12s}.rc-nav button.rc-ok:active{transform:scale(.94)}
  .rc-nav .arrow{position:absolute;width:30%;height:30%;display:grid;place-items:center;color:#dbe8f5;transition:color .12s,background .12s}.rc-nav .arrow:active{color:var(--accent);background:radial-gradient(circle,var(--rk-glow),transparent 70%)}.rc-nav .arrow:disabled{opacity:.3}
  .rc-nav .arrow.u{top:6px;left:35%}.rc-nav .arrow.d{bottom:6px;left:35%}.rc-nav .arrow.l{left:6px;top:35%}.rc-nav .arrow.r{right:6px;top:35%}
  .rc-nav.classic{display:grid;place-items:center;background:radial-gradient(circle at 50% 50%,transparent 31%,rgba(255,255,255,.05) 31.5%,transparent 32.5%),linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.01)),var(--rk-face)}
  .rc-nav.classic .ring{position:relative;height:100%;aspect-ratio:1;max-width:100%}
  .rc-vol{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto auto;align-items:center;gap:8px;min-height:58px;padding:0 8px;border-radius:99px;border:1px solid var(--rk-edge);background:var(--rk-face);box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
  .rc-vol button{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#e6f0fa;transition:background .12s,color .12s}.rc-vol button:active:not(:disabled){background:var(--rk-glow);color:var(--accent)}.rc-vol button:disabled{opacity:.35}.rc-vol .mute.on{color:#ffcf6b}
  .rc-vol .lvl{position:relative;height:6px;border-radius:99px;background:rgba(255,255,255,.16)}.rc-vol .lvl i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:linear-gradient(90deg,var(--accent),#b9dcff)}
  .rc-vol small{min-width:26px;text-align:right;font-size:13px;color:var(--t2);font-variant-numeric:tabular-nums}
  .rc-dock{display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));gap:8px;padding:8px;border-radius:calc(var(--mp-radius,22px) * 26 / 22);border:1px solid var(--rk-edge);background:var(--rk-face)}
  .rc-dock button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:60px;padding:4px 2px;border-radius:calc(var(--mp-radius,22px) * 18 / 22);color:#dbe8f5;font-size:13px;font-weight:600;transition:background .12s,color .12s,transform .12s}.rc-dock button span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rc-dock button:active:not(:disabled){transform:scale(.96);background:var(--rk-glow);color:var(--accent)}.rc-dock button:disabled{opacity:.35}.rc-dock .more[aria-expanded=true]{color:var(--accent)}.rc-dock .power{color:#ff8f86}.rc-dock .power.on{color:#ff6b5e}
  .rc-play{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:6px 10px;border-radius:99px;border:1px solid var(--rk-edge);background:rgba(0,0,0,.2);box-shadow:inset 0 2px 6px rgba(0,0,0,.35)}
  .rc-play .skip{justify-self:center;width:54px;height:48px;border-radius:99px;display:grid;place-items:center;color:color-mix(in srgb,var(--accent) 70%,white);transition:background .12s}.rc-play .skip:active:not(:disabled){background:var(--rk-glow)}.rc-play .skip:disabled{opacity:.35}
  .rc-play .go{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;color:#0a2338;background:linear-gradient(160deg,#fbfdff,#c3d8ee);box-shadow:0 8px 22px rgba(0,0,0,.35),0 4px 22px color-mix(in srgb,var(--accent) 30%,transparent);transition:transform .12s}.rc-play .go:active:not(:disabled){transform:scale(.94)}.rc-play .go:disabled{opacity:.4}
  .rc-more{align-self:center;display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:0 16px;border-radius:99px;color:var(--accent);font-size:13px;font-weight:600}.rc-more[aria-expanded=true] svg,.rc-more[aria-expanded=true] span:last-child{transform:rotate(180deg)}
  .rc-sheet{display:flex;flex-direction:column;gap:14px;padding:14px;border-radius:calc(var(--mp-radius,22px) * 24 / 22);border:1px solid var(--rk-edge);background:var(--rk-face)}
  .rc-sheet .remote-tools{margin:0 auto}.rc-sheet .rlab{margin:0}
  .rc-sheet .remote-shortcuts{padding:0;border:0;background:none}
  .rc-sheet .remote-digits{grid-template-columns:repeat(3,58px);gap:10px 18px}.rc-sheet .remote-digits .rkey{width:58px;height:58px}
  @media (prefers-reduced-motion: reduce){.rc-dock button,.rc-play .go,.rc-ok,.remote-app,.remote-colors button,.rkey{transition:none}}
  .remote-brand{margin-right:auto;display:inline-flex;align-items:center;gap:6px;min-width:0;padding:5px 10px;border-radius:99px;border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent);color:var(--t1)}.remote-brand b{font-size:13px;font-weight:650;letter-spacing:.02em}.remote-brand small{font-size:13px;color:var(--t2);white-space:nowrap}
  .remote-brand.samsung b{color:#7fb2ff}.remote-brand.lg b{color:#ff7c9c}.remote-brand.sony b,.remote-brand.apple b{color:#f2f5f8}.remote-brand.panasonic b{color:#7fa8ff}.remote-brand.philips b{color:#6fb6ff}.remote-brand.tcl b{color:#ff6f61}.remote-brand.google b{color:#8ab4f8}.remote-brand.roku b{color:#b88cff}.remote-brand.hisense b{color:#4fd1c5}.remote-brand.xiaomi b{color:#ff9a4d}.remote-brand.nvidia b{color:#9be15d}.remote-brand.amazon b{color:#ffb74d}.remote-brand.kodi b{color:#5fc7f0}
  .acts .btn[aria-pressed=true]{border-color:color-mix(in srgb,var(--accent) 70%,white);background:color-mix(in srgb,var(--accent) 22%,transparent)}
  .src[aria-pressed=true]{border-color:color-mix(in srgb,var(--accent) 70%,white);background:color-mix(in srgb,var(--accent) 22%,transparent)}
  .lib{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:12px}
  .media-art-hint{margin:0;color:var(--t2);font-size:13px;line-height:1.45}
  .music-kinds{padding-bottom:2px}.music-item small{display:flex;align-items:center;gap:4px;min-height:14px;color:var(--t2);font-size:13px;overflow:hidden;white-space:nowrap}.media-item-actions{position:absolute;left:6px;right:6px;top:6px;z-index:3;display:flex;justify-content:space-between;pointer-events:none}.media-item-actions button{width:28px;height:28px;display:grid;place-items:center;border-radius:50%;background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 135.48%),100%),transparent);border:1px solid var(--border);pointer-events:auto}.queue-list{display:grid;gap:6px;max-height:310px;overflow:auto}.queue-row{display:flex;align-items:center;gap:9px;padding:7px;border-radius:calc(var(--mp-radius,22px) * 13 / 22);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 61.29%),100%),transparent)}.queue-row.current{border-color:color-mix(in srgb,var(--accent) 60%,transparent);background:color-mix(in srgb,var(--accent) 12%,color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 61.29%),100%),transparent))}.queue-row .art{width:38px;height:38px;flex:0 0 38px}.queue-title{min-width:0;flex:1;text-align:left}.queue-title b,.queue-title small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.queue-title b{font-size:13px}.queue-title small{font-size:13px;color:var(--t2)}.queue-row .ib{width:30px;height:30px;border-radius:calc(var(--mp-radius,22px) * 10 / 22)}
  :host([layout=phone]) .lib{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
  .li{position:relative;display:flex;flex-direction:column;gap:6px;text-align:left;min-width:0}
  .li b{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .li .th{position:relative;aspect-ratio:1;border-radius:calc(var(--mp-radius,22px) * 14 / 22);display:grid;place-items:center;color:var(--t2);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 80.65%),100%),transparent) center/cover no-repeat}
  .li .pl{position:absolute;z-index:2;right:6px;bottom:6px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#f7fbff;color:#0a2338;box-shadow:0 4px 12px rgba(0,0,0,.4)}
  .li:disabled{opacity:.5;cursor:default}
  /* Multimédia: where to listen, what to play, which rooms play together */
  .zones,.zone-card,.grps,.shelves,.tracks{--mm:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent)}
  .zones{display:flex;gap:8px;flex:0 0 auto;overflow-x:auto;scrollbar-width:none;margin:0 -2px;padding:2px}.zones::-webkit-scrollbar{display:none}
  .zone{display:flex;align-items:center;gap:9px;min-width:0;max-width:250px;flex:0 0 auto;padding:5px 13px 5px 5px;border-radius:99px;border:1px solid var(--line);background:var(--mm);text-align:left;transition:border-color .2s,background .2s}
  .zone:hover{border-color:color-mix(in srgb,var(--accent) 45%,transparent)}
  .zone[aria-pressed=true]{border-color:color-mix(in srgb,var(--accent) 70%,white);background:color-mix(in srgb,var(--accent) 24%,transparent)}
  .zone .za{position:relative;width:36px;height:36px;flex:0 0 36px;border-radius:50%;display:grid;place-items:center;background:rgba(197,220,243,.12);color:#dbe8f5}.zone .za .media-image{border-radius:50%}
  .zone .za i{position:absolute;z-index:1;right:-4px;bottom:-3px;min-width:17px;height:17px;padding:0 4px;border-radius:99px;background:var(--accent);color:var(--mp-on-accent,#061421);font-size:13px;font-weight:800;font-style:normal;line-height:17px;text-align:center;box-shadow:0 0 0 2px rgba(6,20,33,.7)}
  .zone .zt{min-width:0}.zone .zt b,.zone .zt small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.zone .zt b{font-size:13px}.zone .zt small{font-size:13px;color:var(--t2)}
  .player-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.player-actions .pill{min-height:34px;max-width:100%;padding:6px 13px;font-size:13px;margin:0}
  .player-actions .pill.out{color:#fff;border-color:color-mix(in srgb,var(--accent) 50%,transparent)}.player-actions .ol{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .media-search .inp{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 6px 0 14px;border-radius:99px;border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 93.55%),100%),transparent);color:var(--t2)}
  .media-search .inp:focus-within{border-color:color-mix(in srgb,var(--accent) 70%,white)}
  .media-search .inp input{padding:0;border:0;border-radius:0;background:none;font-size:14px;outline:none}.media-search .inp input:focus-visible{outline:none}.media-search input::-webkit-search-cancel-button{display:none}
  :host([layout=phone]) .media-search .inp input{font-size:16px}:host([layout=phone]) .media-search .btn{padding:0 13px}
  .media-search .clr{width:30px;height:30px;flex:0 0 30px;border-radius:50%;display:grid;place-items:center;color:var(--t2)}.media-search .btn{border-radius:99px}
  .media-favorites{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;margin:0;padding-bottom:2px}.media-favorites::-webkit-scrollbar{display:none}
  .media-favorite{position:relative;flex:0 0 108px;display:block;padding:0;border:0;border-radius:0;background:none}
  .favorite-play{display:flex;flex-direction:column;align-items:stretch;gap:6px;min-width:0;width:100%;text-align:left}.favorite-play .th{width:100%;border-radius:calc(var(--mp-radius,22px) * 14 / 22)}.favorite-play b,.favorite-play small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.favorite-play b{display:block;font-size:13px;font-weight:600}.favorite-play small{display:flex;align-items:center;gap:5px;font-size:13px;color:var(--t2)}.favorite-play small .source-logo{width:16px;height:16px;flex:0 0 16px;border-radius:5px}.favorite-play small span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .favorite-play .pl{position:absolute;z-index:2;right:6px;bottom:6px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#f7fbff;color:#0a2338;box-shadow:0 4px 12px rgba(0,0,0,.4)}
  .favorite-remove{position:absolute;z-index:3;right:5px;top:5px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:rgba(6,20,33,.72);border:1px solid var(--border);color:#fff}
  .shelves{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}:host([layout=phone]) .shelves{grid-template-columns:repeat(2,minmax(0,1fr))}
  .shelf-tile{display:flex;align-items:center;gap:10px;min-height:58px;padding:8px 12px 8px 8px;border-radius:calc(var(--mp-radius,22px) * 16 / 22);border:1px solid var(--line);background:var(--mm);text-align:left;color:var(--t2);transition:border-color .2s,transform .12s}
  .shelf-tile:hover{border-color:color-mix(in srgb,var(--accent) 45%,transparent)}.shelf-tile:active{transform:scale(.98)}.shelf-tile b{flex:1;min-width:0;font-size:13px;color:var(--t1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .shelf-tile .si{width:40px;height:40px;flex:0 0 40px;border-radius:calc(var(--mp-radius,22px) * 12 / 22);display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}
  .k-playlists{--c1:#7c6cff;--c2:#3f4bd8}.k-albums{--c1:#ff8a5c;--c2:#d4417a}.k-artists{--c1:#2fc7a3;--c2:#1c7f8f}.k-tracks{--c1:#59a8ff;--c2:#2f6bd0}.k-radio{--c1:#ffc24d;--c2:#f0812d}.k-podcasts{--c1:#c06bff;--c2:#7a34c9}
  .shelf-head{display:flex;align-items:center;gap:10px}.shelf-head b{flex:1;min-width:0;font-size:22px;font-weight:400}.shelf-head small{color:var(--t2);font-size:13px}
  .lib.strip{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.lib.strip::-webkit-scrollbar{display:none}.lib.strip .li{flex:0 0 112px}
  .lib.round .th{border-radius:50%}.lib.round .library-open{align-items:stretch;text-align:center}.lib.round .pl,.lib.round .media-item-actions{display:none}.lib.round small{justify-content:center}
  .music-item small span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .source-logo.tiny{width:14px;height:14px;flex:0 0 14px;border-radius:4px}
  .tracks{display:flex;flex-direction:column;padding:2px 6px;border-radius:calc(var(--mp-radius,22px) * 18 / 22);border:1px solid var(--line);background:var(--mm)}
  .trk{display:flex;align-items:center;gap:4px;border-bottom:1px solid var(--line)}.trk:last-child{border:0}
  .trk-play{flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:7px 4px;text-align:left}.trk-play .th{width:42px;flex:0 0 42px;border-radius:calc(var(--mp-radius,22px) * 10 / 22)}
  .trk .tt{flex:1;min-width:0}.trk .tt b,.trk .tt small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.trk .tt b{display:block;font-size:13px;font-weight:600}.trk .tt small{display:flex;align-items:center;gap:5px;font-size:13px;color:var(--t2)}.trk .tt small span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .trk time{font-size:13px;color:var(--t2);font-variant-numeric:tabular-nums}
  .trk .media-item-actions{position:static;flex:0 0 auto;gap:2px;pointer-events:auto}.trk .media-item-actions button{width:34px;height:34px;background:none;border:0;color:var(--t2)}
  .body .svc-rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}
  .zone-card{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;padding:12px;border-radius:calc(var(--mp-radius,22px) * 20 / 22)}
  .zone-card .art{width:56px;height:56px;display:grid;place-items:center;color:#fff}
  .zone-card .zc{min-width:0}.zone-card .zc b,.zone-card .zc small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.zone-card .zc b{font-size:15px}.zone-card .zc small{font-size:13px;color:var(--t2)}
  .zone-card .zc .lbl{font-size:9.5px;letter-spacing:.16em;color:var(--accent);margin-bottom:3px}
  .zone-card .zone-vol{grid-column:1/-1;grid-template-columns:auto 1fr 40px;padding-top:11px;border-top:1px solid var(--line)}.zone-vol .vl{font-size:13px;color:var(--t2)}.zone-vol .muted{font-size:13px;text-align:right}
  .grps{display:flex;flex-direction:column;gap:8px}
  .grp{border-radius:calc(var(--mp-radius,22px) * 18 / 22);border:1px solid var(--line);background:var(--mm);transition:border-color .2s,background .2s}
  .grp.in{border-color:color-mix(in srgb,var(--accent) 55%,transparent);background:color-mix(in srgb,var(--accent) 14%,var(--mm))}
  .grp-tick{display:flex;align-items:center;gap:12px;width:100%;min-width:0;padding:11px 12px;text-align:left}.grp-tick:disabled{cursor:default}
  .grp .ck{width:30px;height:30px;flex:0 0 30px;border-radius:50%;display:grid;place-items:center;border:1.5px solid rgba(213,234,255,.38);color:var(--t2);transition:background .2s,border-color .2s}
  .grp.in .ck,.grp-tick[aria-checked=true] .ck{background:var(--accent);border-color:var(--accent);color:var(--mp-on-accent,#061421)}
  .grp.other .ck{border-radius:calc(var(--mp-radius,22px) * 11 / 22);border-width:1px;border-color:var(--line);background:rgba(197,220,243,.1);color:#dbe8f5}
  .grp.moving .ck{animation:grp-pulse 1s ease-in-out infinite}@keyframes grp-pulse{50%{opacity:.4}}
  .grp .gt{flex:1;min-width:0}.grp .gt b,.grp .gt small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.grp .gt b{font-size:14px}.grp .gt small{font-size:13px;color:var(--t2)}
  .grp .go{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;color:var(--accent);font-size:13px}
  .grp .vol.mini{padding:0 14px 12px 54px}
  .hint{margin:0;font-size:13px;line-height:1.45;color:var(--t2)}
  @media (prefers-reduced-motion: reduce){.grp.moving .ck{animation:none}}
  :host([layout=phone]) .player .cover{width:min(100%,236px,34cqh)}:host([layout=phone]) .player-actions .favorite-current .lb{display:none}:host([layout=phone]) .player-actions .favorite-current{width:36px;padding:0;justify-content:center}
  .player-actions .favorite-current[aria-pressed=true]{color:var(--accent)}
  .media-search .btn>span:first-child{display:none}:host([layout=phone]) .media-search .btn{width:44px;padding:0}:host([layout=phone]) .media-search .btn .lb{display:none}:host([layout=phone]) .media-search .btn>span:first-child{display:inline-block}
  .lib.strip.round .li{flex-basis:92px}
  /* The remote: one body, like the one on the sofa */
  .sauna-gauge{position:relative;display:grid;place-items:center;margin:4px auto 0;width:190px;height:190px}
  .sauna-read{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
  .sauna-read b{font-size:38px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1}.sauna-read small{font-size:13px;color:var(--t2)}
  .sauna-sub{text-align:center;font-size:13px;color:var(--t2);margin:2px 0 10px}
  .dialrow{display:grid;grid-template-columns:auto minmax(0,260px) auto;justify-content:center;align-items:center;gap:14px}
  .ib.round{width:52px;height:52px;border-radius:50%}
  .cv{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:8px;padding-bottom:10px;border-bottom:1px solid var(--mp-control-border,rgba(213,234,255,.12))}
  .cv .rw{border:0}.cv .end{display:flex;gap:6px}.cv .end .ib{width:34px;height:34px;border-radius:calc(var(--mp-radius,22px) * 11 / 22)}
  .cv mp-glass-bar{grid-column:1/-1;height:40px}
  .sg>.cv:last-child{border:0}
  .secg .more{margin-left:auto;color:var(--accent);font-size:13px}

  /* Who is home, search and voice, alerts. */
  .av{display:inline-grid;place-items:center;flex:0 0 auto;border-radius:50%;color:#fff;font-weight:700;background-size:cover;background-position:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
  .who.stack{display:flex;padding-left:8px}.who.stack .av{margin-left:-8px;border:2px solid #0b1d2e}
  .who.row{display:flex;gap:6px;justify-content:space-around}
  .who .p{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;flex:1}
  .who .p small{font-size:13px;color:var(--t2);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .who .p i.d{position:absolute;left:calc(50% + 12px);top:32px;width:12px;height:12px;border-radius:50%;background:#52d68a;border:2px solid #0b1d2e}
  .who .p.away .av{opacity:.45}.who .p.away i.d{background:#888}
  .bell{position:relative}
  .bell .bdg{position:absolute;right:-5px;top:-5px;min-width:18px;height:18px;padding:0 4px;border-radius:calc(var(--mp-radius,22px) * 9 / 22);background:#e5484d;color:#fff;font-size:13px;font-weight:800;display:grid;place-items:center}
  .pill.night{border-color:rgba(160,140,255,.5);color:#ddd4ff}
  .modal{position:absolute;z-index:12;left:50%;top:9%;transform:translateX(-50%);width:min(560px,calc(100% - 32px));max-height:min(82%,720px);border-radius:calc(var(--mp-radius,22px) * 24 / 22);background:var(--mp-panel-background,#102f49);animation:rise .2s ease-out}
  :host([layout=phone]) .modal{left:0;right:0;top:auto;bottom:0;transform:none;width:auto;max-height:88%;border-radius:28px 28px 0 0;padding-bottom:max(10px,env(safe-area-inset-bottom))}
  .guests .guest{padding:10px 0 12px;border-bottom:1px solid var(--line)}.guests .guest:last-child{border:0}.guest .rw{border:0;padding:0 0 8px}.guest .av{flex:none}.guest.ended{opacity:.62}
  .guest small.st{color:#9fd0ff}.guest small.st.active{color:#79e6ae}.guest small.st.ended{color:rgba(219,232,245,.6)}.pill.danger{border-color:rgba(255,140,140,.4);color:#ffc2c2}
  .invite img.qr{display:block;width:min(240px,70%);aspect-ratio:1;margin:4px auto 0;border-radius:calc(var(--mp-radius,22px) * 18 / 22);background:#fff;padding:10px;box-shadow:0 14px 40px rgba(0,0,0,.35)}.invite .center{text-align:center;margin:0;font-size:13px}.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.02em;user-select:all}
  .srch .inp{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 96.77%),100%),transparent);color:var(--t2)}
  .srch .inp input{flex:1;min-width:0;border:0;background:none;color:#fff;font:inherit;font-size:15px;outline:none}
  .srch .inp:focus-within{border-color:color-mix(in srgb,var(--accent) 70%,white)}
  .micb{width:44px;height:44px;border-radius:50%;background:var(--mp-primary-background,var(--mp-accent,#69b7ff));border:0;color:var(--mp-on-accent,#061421)}
  .micb.on{animation:pulse 1.2s ease-out infinite}.micb:disabled{opacity:.4;background:rgba(197,220,243,.1)}
  @keyframes pulse{0%{box-shadow:0 0 0 0 rgba(112,185,255,.6)}100%{box-shadow:0 0 0 18px rgba(112,185,255,0)}}
  .voice{text-align:center;padding:10px 0}.voice .mic{width:76px;height:76px;border-radius:50%;margin:6px auto 10px;display:grid;place-items:center;background:var(--mp-primary-background,var(--mp-accent,#69b7ff));color:var(--mp-on-accent,#061421);animation:pulse 1.2s ease-out infinite}
  .voice .serif{font-size:22px;margin-top:10px;min-height:28px}
  .live>.end{margin-left:auto}
  .player-card{cursor:pointer;transition:border-color .2s,background .2s}.player-card:hover,.player-card:focus-visible{border-color:color-mix(in srgb,var(--accent) 55%,transparent);outline:none}
  .art.tv,.cover.tv{display:grid;place-items:center;background:radial-gradient(circle at 50% 115%,rgba(110,150,255,.6),transparent 62%),radial-gradient(circle at 20% 15%,rgba(127,208,255,.35),transparent 45%),linear-gradient(160deg,#1c2a52,#0a1024)}
  .tv-glyph{filter:drop-shadow(0 0 8px rgba(110,170,255,.55))}.cover.tv .tv-glyph{width:48%;height:auto}
  .answer b{white-space:normal;font-size:14px;line-height:1.35}
  .answer .touched{margin-top:8px;flex-wrap:wrap}
  .orbb{padding:0}.orbb .orb{width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0,#bfe3ff 18%,var(--mp-accent,#69b7ff) 55%,#3a4bd8 100%);box-shadow:0 0 12px var(--mp-accent,#69b7ff);animation:nx-breathe 3.2s ease-in-out infinite}
  @keyframes nx-breathe{0%,100%{transform:scale(.92);opacity:.85}50%{transform:scale(1.05);opacity:1}}
  .modal.voice{text-align:center}.vtitle{font-size:17px;letter-spacing:.04em}
  .nexus-voice{display:flex;flex-direction:column;align-items:center;gap:12px;padding:44px 20px 28px;overflow-x:hidden}
  .vorb{position:relative;flex:0 0 auto;width:148px;height:148px;margin:0 auto 6px;border:0;padding:0;border-radius:50%;cursor:pointer;background:radial-gradient(circle at 35% 30%,#fff 0,#cfeaff 12%,var(--mp-accent,#69b7ff) 48%,#3946c9 82%,#1b1f6b 100%);box-shadow:0 0 calc(30px + var(--lvl,0) * 60px) color-mix(in srgb,var(--mp-accent,#69b7ff) 70%,transparent);transform:scale(calc(1 + var(--lvl,0) * .14));transition:transform .08s linear,box-shadow .08s linear}
  .vorb i{position:absolute;inset:-10px;border-radius:50%;border:2px solid color-mix(in srgb,var(--mp-accent,#69b7ff) 55%,transparent);opacity:0}
  .vorb.idle{animation:nx-breathe 3.2s ease-in-out infinite}
  .vorb.listening i{animation:nx-ring 1.6s ease-out infinite}.vorb.listening i:nth-child(2){animation-delay:.53s}.vorb.listening i:nth-child(3){animation-delay:1.06s}
  .vorb.thinking{animation:nx-spin 1.4s linear infinite;background:conic-gradient(from 0deg,#3946c9,var(--mp-accent,#69b7ff),#c9b8ff,#3946c9)}
  .vorb.speaking{animation:nx-talk .5s ease-in-out infinite alternate}
  @keyframes nx-ring{0%{transform:scale(.9);opacity:.8}100%{transform:scale(1.5);opacity:0}}
  @keyframes nx-spin{to{rotate:360deg}}
  @keyframes nx-talk{from{transform:scale(.97)}to{transform:scale(1.07)}}
  .nexus-voice .heard{font-size:15px;opacity:.75;max-width:440px}
  .nexus-voice .said{font-size:21px;line-height:1.35;max-width:460px}
  .nexus-voice .touched{justify-content:center;flex-wrap:wrap}.vclose{margin-left:auto}
  .nexus-voice .small{font-size:13px;opacity:.8;max-width:420px;text-align:center}
  .enroll{text-align:center}.enroll p{margin:0;max-width:420px}.enroll .said{font-size:19px}
  .enroll .ename{width:min(320px,100%);box-sizing:border-box;padding:12px 16px;border-radius:14px;border:1px solid var(--mp-control-border,rgba(213,234,255,.18));background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:20px;text-align:center}
  .tchip{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 11px;border-radius:17px;border:1px solid var(--mp-control-border,rgba(213,234,255,.18));background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:13px;font-variant-numeric:tabular-nums;cursor:pointer}.tchip span{min-width:3ch}
  .ringp{text-align:center}.ringbell{width:84px;height:84px;margin:0 auto;border-radius:50%;display:grid;place-items:center;color:#fff;background:radial-gradient(circle at 35% 30%,#fff3,var(--mp-accent,#69b7ff));box-shadow:0 0 0 0 color-mix(in srgb,var(--mp-accent,#69b7ff) 55%,transparent);animation:nx-ring 1.1s ease-out infinite}
  @keyframes nx-ring{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--mp-accent,#69b7ff) 55%,transparent);transform:rotate(-8deg)}25%{transform:rotate(8deg)}50%{transform:rotate(-6deg)}100%{box-shadow:0 0 0 26px transparent;transform:rotate(0)}}
  @media (prefers-reduced-motion:reduce){.ringbell{animation:none}}
  .wmeter{position:relative;display:flex;align-items:center;gap:8px;min-width:120px}.wmeter i{position:relative;flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}.wmeter i::after{content:'';position:absolute;inset:0;transform-origin:left;transform:scaleX(var(--v,0));background:var(--mp-accent,#69b7ff);transition:transform .12s}.wmeter.hit i::after{background:#5ad18a}.wmeter small{min-width:56px;text-align:right;font-variant-numeric:tabular-nums}
  .edots{display:flex;gap:8px;justify-content:center}.edots i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.18)}.edots i.on{background:var(--mp-accent,#69b7ff);box-shadow:0 0 8px var(--mp-accent,#69b7ff)}
  .orbb.armed .orb{box-shadow:0 0 0 2px rgba(255,255,255,.55),0 0 0 5px color-mix(in srgb,var(--mp-accent,#69b7ff) 35%,transparent),0 0 14px var(--mp-accent,#69b7ff)}
  @media (prefers-reduced-motion:reduce){.vorb,.vorb i,.orbb .orb{animation:none!important;transition:none}}
  .rw .txt{text-align:left;min-width:0;flex:1}
  .rw.ask b{white-space:normal}
  .al{display:flex;gap:10px;align-items:center;padding:10px;border-radius:calc(var(--mp-radius,22px) * 16 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent)}
  .al>div{min-width:0;flex:1}.al b{font-size:13px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.al small{font-size:13px;color:var(--t2);display:block}
  .al .ib{width:34px;height:34px;border-radius:calc(var(--mp-radius,22px) * 11 / 22)}
  .al.alarm{border-color:rgba(255,120,120,.6);background:rgba(120,20,30,.3)}.al.alarm .ib{color:#ff9d9d}
  .al.security{border-color:rgba(255,180,180,.4)}.al.security .ib{color:#ffb4b4}
  .al.house{border-color:rgba(255,212,92,.4)}.al.house .ib{color:var(--warn)}
  .al.new b::after{content:'';display:inline-block;width:7px;height:7px;margin-left:6px;border-radius:50%;background:#e5484d;vertical-align:middle}

  /* Comfort mode: bigger text and firmer lines, for reading from afar or with tired eyes. */
  :host([comfort]){--t2:#e2edf8;--border:rgba(230,242,255,.5);--line:rgba(230,242,255,.3)}
  :host([comfort]) .panel>.hd,:host([comfort]) .body>:not(.plan3d),:host([comfort]) .tabbar,:host([comfort]) .rail{zoom:1.14}
  :host([comfort]) .panel.card{background:linear-gradient(145deg,rgba(8,26,42,.92),rgba(4,16,28,.96))}
  :host([comfort][layout=phone]) .main,:host([comfort][layout=portrait]) .main{background:rgba(4,16,28,.72)}

  /* Plus: routines, energy, access, backup, screensaver. */
  .btn.sm{min-height:36px;padding:0 12px;font-size:13px}
  .houses.wrap{flex-wrap:wrap;overflow:visible}
  .inp.wide{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 96.77%),100%),transparent);color:var(--t2)}
  .inp.wide input{flex:1;min-width:0;border:0;background:none;color:#fff;font:inherit;outline:none}
  input[type=time],input[type=datetime-local]{min-height:38px;padding:0 10px;border-radius:calc(var(--mp-radius,22px) * 12 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 96.77%),100%),transparent);color:inherit;font:inherit;color-scheme:dark}
  .summary{border-color:rgba(255,212,92,.4)}.summary b{white-space:normal;font-size:14px;line-height:1.35}
  .note.ok{border-color:rgba(121,230,174,.5);background:rgba(121,230,174,.1)}
  .note.info{border-color:rgba(255,255,255,.16);background:rgba(10,20,40,.55);color:rgba(255,255,255,.82);font-size:13px}
  button.rw[aria-pressed=true] b{color:var(--accent)}
  .meter{display:block;height:4px;margin-top:6px;border-radius:calc(var(--mp-radius,22px) * 9 / 22);background:rgba(206,226,246,.12);overflow:hidden}.meter b{display:block;height:100%;border-radius:calc(var(--mp-radius,22px) * 9 / 22);background:linear-gradient(90deg,var(--accent),#b9dcff)}
  .cams{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
  .cam{display:flex;flex-direction:column;gap:6px;text-align:left}.cam span{aspect-ratio:16/9;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--line);background:#0a1a2a center/cover no-repeat}.cam b{font-size:13px}
  .svoice{position:absolute;z-index:41;left:50%;bottom:max(24px,5%);transform:translateX(-50%);width:min(460px,calc(100% - 32px));max-height:70%;overflow:auto;border-radius:28px;animation:fade .4s ease-out}
  .svoice .nexus-voice{padding:12px 18px 22px;gap:8px}.svoice .vorb{width:92px;height:92px}.svoice .said{font-size:18px}
  .saver{position:absolute;inset:0;z-index:40;background:#02070d;overflow:hidden;cursor:none;animation:fade .6s ease-out}
  .saver .backdrop{z-index:0}
  /* The living house: the page itself, its controls gone; the hour at its side, in bare light. */
  .shome[data-resting]>:not(.stage-plan){opacity:0;visibility:hidden;transition:opacity 1.2s,visibility 1.2s}.shome>:is(.shead,.stools,.sbar){transition:opacity .8s}
  .saver.house{background:none}.saver.house[data-own]{background:#02070d}.saver.house[data-own] .backdrop{z-index:-1}.saver.house>.dplan{position:absolute;inset:0;min-height:0}
  .saver.house::after{content:"";position:absolute;left:0;bottom:0;width:min(900px,90%);height:75%;z-index:1;pointer-events:none;background:radial-gradient(closest-side at 22% 74%,rgba(3,12,22,.62),rgba(3,12,22,.28) 55%,transparent)}
  .saver.house .sl{left:max(34px,env(safe-area-inset-left));top:auto;bottom:max(40px,env(safe-area-inset-bottom));transform:none;gap:6px;transition:translate 20s linear;text-shadow:0 1px 14px rgba(0,8,18,.85);animation:ss-hour 2.4s .5s ease-out both}@keyframes ss-hour{from{opacity:0}}
  .saver.house .sclock{font-size:clamp(76px,9vw,150px)}.saver.house .sdate{color:#fff;margin:4px 0 8px}
  .saver.house .sw{padding:3px 0;border:0;border-radius:0;background:none;backdrop-filter:none;-webkit-backdrop-filter:none}.saver.house .sw small{color:#dbe7f2;font-size:13px}
  :host(:is([layout=phone],[layout=portrait])) .saver.house .sl{top:max(26px,env(safe-area-inset-top),var(--safe-area-inset-top,0px));bottom:auto}
  :host(:is([layout=phone],[layout=portrait])) .saver.house::after{top:0;bottom:auto;height:50%;background:radial-gradient(closest-side at 26% 30%,rgba(3,12,22,.6),rgba(3,12,22,.25) 55%,transparent)}
  .saver.house .shint{animation:ss-hint 6s ease-in both}@keyframes ss-hint{0%,70%{opacity:1}to{opacity:0}}
  .saver .kb{animation:kb 60s ease-in-out infinite alternate}
  @keyframes kb{from{transform:scale(1.04) translate(0,0)}to{transform:scale(1.14) translate(-3%,-2%)}}
  .saver .kb2{animation:kb2 60s ease-in-out infinite alternate}
  @keyframes kb2{from{transform:scale(1.14) translate(-3%,2%)}to{transform:scale(1.04) translate(2%,0)}}
  /* The slideshow: the photo coming in over the one it replaces, with the transition chosen. */
  .saver .pic{position:absolute;inset:0;overflow:hidden;z-index:0}
  .saver .pic.in{z-index:1;animation:1.8s cubic-bezier(.4,0,.2,1) both}
  .saver .pic.fade{animation-name:ss-fade}.saver .pic.slide{animation-name:ss-slide}.saver .pic.zoom{animation-name:ss-zoom}
  .saver .pic.blur{animation-name:ss-blur}.saver .pic.wipe{animation-name:ss-wipe}.saver .pic.circle{animation-name:ss-circle}
  :host(:not([motion])) .saver .pic.in{animation-name:ss-fade}
  @keyframes ss-fade{from{opacity:0}}
  @keyframes ss-slide{from{transform:translateX(100%)}to{transform:none}}
  @keyframes ss-zoom{from{opacity:0;transform:scale(1.35)}to{opacity:1;transform:none}}
  @keyframes ss-blur{from{opacity:0;filter:blur(36px) brightness(1.4)}to{opacity:1;filter:none}}
  @keyframes ss-wipe{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0)}}
  @keyframes ss-circle{from{clip-path:circle(0% at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}}
  .saver.photos::after{z-index:1}
  /* The layer the plan shows, named under it while the layers take turns. */
  .saver .slayer{position:absolute;left:50%;bottom:2%;transform:translateX(-50%);z-index:2;display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 96.77%),100%),transparent);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);font-size:14px;font-weight:600;white-space:nowrap;animation:ss-chip 1s ease-out both}
  @keyframes ss-chip{from{opacity:0;transform:translate(-50%,8px)}}
  .saver.photos::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(2,8,16,.7),transparent 60%)}
  .saver .splan{position:absolute;inset:6% 4% 6% 34%}.saver .splan mp-spatial-viewer{position:absolute;inset:0}
  .saver.clock{background:radial-gradient(ellipse at 30% 40%,#12344f,#02070d 70%)}
  .saver .sl{position:absolute;left:6%;top:50%;transform:translateY(-50%);z-index:2;display:flex;flex-direction:column;gap:14px;max-width:min(440px,88%)}
  .saver.clock .sl{left:50%;transform:translate(-50%,-50%);align-items:center;text-align:center;width:min(360px,88%)}.saver.clock .sw{align-self:stretch}
  .sclock{font:clamp(72px,14vw,168px)/.9 var(--mp-display-font,Georgia,serif);letter-spacing:-.02em;text-shadow:0 10px 40px rgba(0,0,0,.5)}
  .sdate{font-size:clamp(16px,2.2vw,24px);color:#dbe8f5;text-transform:capitalize;margin-bottom:10px}
  .sw{display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:calc(var(--mp-radius,22px) * 18 / 22);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 88.71%),100%),transparent);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);text-align:left}
  .sw b{display:block;font-size:15px}.sw small{color:var(--t2);font-size:13px}.sw.warn{border-color:rgba(255,180,180,.45)}.sw.warn .mp-icon{color:#ffb4b4}
  .sw .ring{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:700;border:3px solid var(--warn)}
  /* The plan beside the clock and widgets, never under them; on a screen held upright, below them. */
  .saver.plan .splan{left:max(34%,calc(6% + min(440px,40vw) + 24px))}
  :host([layout=phone]) .saver.plan .sl,:host([layout=portrait]) .saver.plan .sl{top:6%;right:6%;transform:none;max-width:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  :host([layout=phone]) .saver.plan .sclock,:host([layout=portrait]) .saver.plan .sclock,:host([layout=phone]) .saver.plan .sdate,:host([layout=portrait]) .saver.plan .sdate{grid-column:1/-1}
  :host([layout=phone]) .saver.plan .sw,:host([layout=portrait]) .saver.plan .sw{padding:9px 11px;gap:9px;min-width:0}
  :host([layout=phone]) .saver.plan .sw b{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:host([layout=phone]) .saver.plan .sw>div{min-width:0}
  :host([layout=phone]) .saver.plan .sw .ring{width:40px;height:40px;font-size:13px}
  :host([layout=phone]) .saver.plan .splan,:host([layout=portrait]) .saver.plan .splan{inset:auto 4% 6% 4%;height:38%}
  .shint{position:absolute;left:0;right:0;bottom:22px;text-align:center;font-size:13px;color:rgba(219,232,245,.55);z-index:2}
  .sdim{position:absolute;inset:0;z-index:3;background:#000;opacity:.85;pointer-events:none}

  /* A room opened from the plan: a card beside it, a sheet over a phone, a card over the full-screen plan. */
  .nmusic{position:absolute;inset:0;z-index:11;display:flex;flex-direction:column;overflow:hidden;background:#061523}@keyframes nmusic{from{opacity:0;transform:scale(1.02)}}
  .nback{position:absolute;inset:0;background:radial-gradient(70% 90% at 12% 20%,rgba(122,92,214,.5),transparent 70%),radial-gradient(60% 80% at 92% 88%,rgba(38,118,190,.42),transparent 70%)}.nback .media-image{inset:-12%;width:124%;height:124%;filter:blur(64px) saturate(1.35) brightness(.5)}.nback::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(4,14,26,.25),rgba(4,14,26,.72))}
  .nhead{position:relative;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:calc(22px + env(safe-area-inset-top,0px)) 34px 12px}.nhead h2{margin:0;font-size:36px;font-weight:400;line-height:1.05}.nhead p{margin:5px 0 0;color:#dbe7f2;font-size:15px}
  .nhead{width:min(1360px,100%);box-sizing:border-box;margin:0 auto}.nplay .track .serif{color:#fff}.nplay .player-actions .out{display:none}
  .nshelf{gap:22px}
  .nmusic .shelf-tile,.nmusic .src,.nmusic .pill,.nmusic .live,.nmusic .svc-row,.nmusic .vol .ib{border-color:transparent;background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}.nmusic .src[aria-pressed=true]{text-decoration:underline;text-underline-offset:6px}
  .front{min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:10px}.nmusic .front .sec{margin:0;align-items:center}.nmusic .front .sec b{font:400 22px/1.2 var(--mp-serif,Georgia,serif)}.fgo{display:flex;align-items:center;gap:6px}.fgo button{min-height:44px;padding:0 6px}.fgo .slide{width:40px;padding:0;display:grid;place-items:center;color:#dbe7f2}:host([layout=phone]) .fgo .slide{display:none}
  .lib.covers{gap:18px;scroll-snap-type:x proximity;padding-bottom:4px}.lib.covers .li{flex:0 0 150px;scroll-snap-align:start}.lib.covers.big .li{flex-basis:216px}:host([layout=phone]) .lib.covers .li{flex-basis:128px}:host([layout=phone]) .lib.covers.big .li{flex-basis:176px}
  .nmusic .lib.covers .th{border-radius:14px;box-shadow:0 10px 26px rgba(0,8,18,.4)}.nmusic .lib.covers b{font-size:14px;margin-top:2px}.nmusic .lib.covers.big b{font-size:16px}.nmusic .lib.covers small{font-size:13px;color:#dbe7f2}.nmusic .front .lib.round .li{flex-basis:124px}.nmusic .front .lib.round b{font-size:14px}
  .th.wait{display:block;width:100%;aspect-ratio:1;background:rgba(213,234,255,.09)}
  :host([layout=phone]) .nplay .player{display:grid;grid-template-columns:104px minmax(0,1fr);gap:8px 16px;align-items:center}:host([layout=phone]) .nplay .player>*{grid-column:1/-1}:host([layout=phone]) .nplay .player>.cover{grid-column:1;grid-row:1/span 2;width:104px;margin:0;border-radius:14px}:host([layout=phone]) .nplay .player>.track{grid-column:2;text-align:left;align-self:end}:host([layout=phone]) .nplay .player>.player-actions{grid-column:2;justify-content:flex-start;margin:0 0 0 -10px;align-self:start}:host([layout=phone]) .nplay .track .serif{font-size:22px}
  :host([layout=phone]) .nplay .playing-source,:host([layout=phone]) .nplay .rlab{display:none}:host([layout=phone]) .nplay .player>.live{padding:0}:host([layout=phone]) .nplay .player>.live .art{width:36px;height:36px}
  .nclose{width:48px;height:48px;display:grid;place-items:center;flex:none}
  .nbody{position:relative;flex:1;min-height:0;display:grid;grid-template-columns:minmax(290px,400px) minmax(0,1fr);gap:56px;width:min(1360px,100%);margin:0 auto;padding:0 34px;box-sizing:border-box}
  .nplay,.nshelf{min-height:0;overflow-y:auto;scrollbar-width:none;padding:12px 4px calc(30px + env(safe-area-inset-bottom,0px));box-sizing:border-box}.nplay{container-type:size}.nshelf{display:flex;flex-direction:column}.nshelf>*{flex:none}
  .ntabs{display:flex;gap:28px}.ntabs button{min-height:44px;font-size:17px;color:#b9cbdc}.ntabs button[aria-selected=true]{color:#fff;text-decoration:underline;text-decoration-color:#c3a6ff;text-decoration-thickness:2px;text-underline-offset:9px}
  :host([layout=phone]) .nbody,:host([layout=portrait]) .nbody{display:block;overflow-y:auto;scrollbar-width:none}:host([layout=phone]) :is(.nplay,.nshelf),:host([layout=portrait]) :is(.nplay,.nshelf){overflow:visible;container-type:normal}:host([layout=phone]) .nplay,:host([layout=portrait]) .nplay{padding-bottom:0}
  :host([layout=phone]) .nbody{padding:0 18px}:host([layout=phone]) .nhead{padding-inline:18px}:host([layout=phone]) .nhead h2{font-size:28px}
  @media(prefers-reduced-motion:no-preference){.nmusic{animation:nmusic .4s cubic-bezier(.2,.8,.2,1)}}
  .scrim{position:absolute;inset:0;z-index:9;background:rgba(2,8,16,.45)}
  .sheet{position:absolute;left:0;right:0;bottom:0;z-index:10;max-height:min(70%,520px);border-radius:28px 28px 0 0;padding-bottom:max(12px,env(safe-area-inset-bottom));background:linear-gradient(145deg,rgba(18,52,79,.97),color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 159.68%),100%),transparent));animation:rise .22s ease-out}
  .sheet .grab{width:40px;height:5px;border-radius:calc(var(--mp-radius,22px) * 9 / 22);background:rgba(255,255,255,.3);margin:10px auto 0;flex:0 0 auto}
  .sheet .body{padding-bottom:14px}
  @keyframes rise{from{transform:translateY(24px);opacity:0}}

  /* The plan on the whole screen. */
  .full{position:absolute;inset:0;z-index:20;background:var(--mp-panel-background,#061421);overflow:hidden;animation:fade .2s ease-out}
  .full ~ .scrim{z-index:21}.full ~ .modal{z-index:22}
  .full .backdrop{z-index:0;filter:brightness(.55)}
  .full .fplan{position:absolute;inset:84px 2% 76px}
  .full .fplan mp-spatial-viewer{position:absolute;inset:0}
  .full .ftop{position:absolute;left:20px;right:20px;top:18px;z-index:3;display:flex;align-items:center;gap:16px}
  .full .ftop .ib{margin-left:auto;width:42px;height:42px}
  .full .fbot{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:min(480px,92%);z-index:3}
  .full .replay{padding:12px 16px;display:grid;gap:8px;border-radius:16px}.full .replay small{color:var(--t2)}.full .replay-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}.full .replay-foot .layers{flex:1 1 280px;max-width:440px}.full .replay-foot .pill{margin-left:auto}.full .replay-actions{text-align:center;margin-top:8px;font-size:13px;color:var(--t2)}
  .full .fscenes{display:flex;gap:8px;justify-content:safe center;overflow-x:auto;scrollbar-width:none;margin-bottom:10px;padding:2px}.full .fscenes .pill{flex:none;display:inline-flex;align-items:center;gap:6px}
  .full[data-scenes] .fplan{bottom:150px}
  .full[data-replay] .fbot{width:min(1180px,94%)}
  .full[data-replay] .fplan{bottom:236px}
  .full .fcard{position:absolute;left:20px;bottom:78px;width:min(380px,calc(100% - 40px));max-height:calc(100% - 180px);z-index:4;border-radius:calc(var(--mp-radius,22px) * 22 / 22)}
  :host([layout=phone]) .full .fplan{inset:120px 0 150px}
  :host([layout=phone]) .full[data-scenes] .fplan{bottom:190px}
  :host([layout=phone]) .full[data-replay] .fplan{bottom:290px}
  :host([layout=phone]) .full .fcard{left:12px;right:12px;width:auto;bottom:76px;max-height:48%}
  @keyframes fade{from{opacity:0}}

  /* Info. */
  dl{margin:0}dl>div{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid var(--mp-control-border,rgba(213,234,255,.12));font-size:13px}dl>div:last-child{border:0}dt{color:var(--t2)}dd{margin:0;text-align:right}
  .note{padding:12px 14px;border-radius:calc(var(--mp-radius,22px) * 16 / 22);border:1px solid rgba(255,212,92,.4);background:rgba(255,212,92,.08);font-size:13px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}

  /* The language menu under the flag. */
  .language{position:relative}
  .flag{display:inline-block;width:22px;height:15px;border-radius:3px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.3)}.flag svg{display:block;width:100%;height:100%}
  .menu{position:absolute;right:0;top:calc(100% + 6px);z-index:30;display:grid;gap:2px;min-width:170px;padding:5px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:rgba(6,22,38,.97);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));box-shadow:0 18px 40px rgba(0,8,18,.5)}
  .menu button{display:flex;align-items:center;gap:10px;min-height:40px;padding:0 12px;border-radius:calc(var(--mp-radius,22px) * 10 / 22);text-align:left}
  .menu button:hover,.menu button[aria-checked=true]{background:rgba(255,255,255,.08)}
  .toast{position:absolute;left:50%;bottom:110px;transform:translateX(-50%);z-index:30;padding:10px 16px;border-radius:99px;font-size:13px;white-space:nowrap}

  :host([motion]) .tl,:host([motion]) .rm,:host([motion]) .btn{transition:background .18s,border-color .18s,transform .18s}
  :host([motion]) .tl:active,:host([motion]) .rm:active{transform:scale(.97)}
  :host(:not([motion])) *{animation:none!important;transition:none!important}
  @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  /* Music: the household engine, the services grid and their sign-in */
  .music-hero{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:22px 16px;margin:6px 0 12px;border-radius:calc(var(--mp-radius,22px) * 24 / 22)}
  .music-hero .serif{font-size:24px;line-height:1.15}.music-hero p{font-size:13px;line-height:1.5;margin:0;max-width:340px}
  .btn.big{width:100%;min-height:50px;font-size:15px;border-radius:calc(var(--mp-radius,22px) * 16 / 22)}
  .music-setup,.music-flow{display:flex;flex-direction:column;gap:10px;padding:14px;margin:6px 0 12px;border-radius:calc(var(--mp-radius,22px) * 20 / 22)}
  .music-setup p,.music-flow p{margin:0;font-size:13px;line-height:1.5}
  .stp{display:flex;align-items:center;gap:11px;padding:10px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 61.29%),100%),transparent);border:1px solid var(--mp-control-border,rgba(213,234,255,.12))}
  .stp .o{width:24px;height:24px;flex:0 0 auto;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--mp-control-border,rgba(213,234,255,.12))}
  .stp.ok .o{background:#3ccf7d;border-color:#3ccf7d;color:#062312}.stp.run .o{border-color:var(--accent);border-top-color:transparent;animation:mpspin 1s linear infinite}
  .stp b,.stp small{display:block}.stp b{font-size:13px}.stp small{font-size:13px;color:var(--t2)}
  .bar.busy{overflow:hidden}.bar.busy i{width:35%;animation:mpslide 1.4s ease-in-out infinite}
  @keyframes mpspin{to{transform:rotate(360deg)}}@keyframes mpslide{0%{left:-35%}100%{left:100%}}
  .svc-logo{width:var(--size);height:var(--size);flex:0 0 auto;border-radius:calc(var(--size) * .3);display:grid;place-items:center;font-weight:900;font-size:calc(var(--size) * .42);color:#fff;background:#2b3b52;box-shadow:0 6px 16px rgba(0,0,0,.28)}
  .svc-logo img{width:58%;height:58%;filter:invert(1)}
  .svc-logo.spotify{background:#1ed760}.svc-logo.spotify img{filter:none}.svc-logo.deezer{background:linear-gradient(135deg,#a238ff,#ef5466)}.svc-logo.apple{background:linear-gradient(135deg,#fb5c74,#fa233b)}
  .svc-logo.tidal{background:#000;border:1px solid #444}.svc-logo.youtube{background:#ff0033}.svc-logo.qobuz{background:#0070ef}.svc-logo.soundcloud{background:#ff5500}.svc-logo.plex{background:#e5a00d}.svc-logo.plex img{filter:none}
  .svc-logo.radio{background:linear-gradient(135deg,#ffc540,#ff8a3d);color:#2a1600}
  .svc-hint{font-size:13px;margin:0 0 2px}
  .svc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-bottom:12px}
  .svc-grid button{position:relative;display:flex;flex-direction:column;align-items:center;gap:7px;padding:14px 4px 10px;border-radius:calc(var(--mp-radius,22px) * 18 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent);color:#dbe8f5;font-size:13px;font-weight:600}
  .svc-grid button:hover{background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 88.71%),100%),transparent)}.svc-grid button.on{border-color:color-mix(in srgb,#55d995 45%,var(--line))}
  .svc-badge{position:absolute;top:5px;right:5px;font-style:normal;font-size:9px;font-weight:700;padding:1px 6px;border-radius:calc(var(--mp-radius,22px) * 9 / 22);background:rgba(116,231,160,.16);color:#8ff0b4;border:1px solid rgba(116,231,160,.35)}
  .svc-badge.key{background:rgba(255,212,92,.14);color:#ffd45c;border-color:rgba(255,212,92,.4)}.svc-badge.login{background:rgba(134,199,255,.14);color:#a9d4ff;border-color:rgba(134,199,255,.35)}.svc-badge.free{background:rgba(255,197,64,.16);color:#ffd45c;border-color:rgba(255,197,64,.4)}
  .svc-rows{display:flex;flex-direction:column;gap:8px;margin:4px 0 12px}
  .svc-row{display:flex;align-items:center;gap:11px;padding:9px 10px;border-radius:calc(var(--mp-radius,22px) * 16 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 61.29%),100%),transparent)}
  .svc-row span:not(.svc-logo){min-width:0;flex:1}.svc-row b,.svc-row small{display:block}.svc-row b{font-size:13px}.svc-row small{font-size:13px;color:#8ff0b4}
  .svc-row.lost{border-color:rgba(255,212,92,.45)}.svc-row.lost small{color:#ffd45c}
  .music-target{display:flex;align-items:center;gap:6px;font-size:13px;margin:0 0 8px}
  .flow-head{display:flex;align-items:center;gap:10px}.flow-head b{font-size:16px;flex:1}
  .flow-form{display:flex;flex-direction:column;gap:10px}
  .flow-text{white-space:pre-line}
  .flow-field{display:flex;flex-direction:column;gap:5px;font-size:13px}.flow-field>span{font-weight:700}.flow-field small{color:var(--t2);font-weight:400}.flow-field small.err{color:#ffb4b4}.flow-field a{color:var(--accent);font-size:13px}
  .flow-field input,.flow-field select{min-height:42px;padding:0 12px;border-radius:calc(var(--mp-radius,22px) * 12 / 22);border:1px solid rgba(134,199,255,.35);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 88.71%),100%),transparent);color:#fff;font:inherit;font-size:14px}
  .flow-check{display:flex;gap:10px;align-items:flex-start;font-size:13px}.flow-check input{margin-top:2px;width:18px;height:18px;accent-color:var(--accent)}.flow-check b,.flow-check small{display:block}.flow-check small{color:var(--t2)}
  .flow-guide{margin:0;padding-left:20px;font-size:13px;line-height:1.55;color:#dbe8f5}
  .flow-qr{width:180px;max-width:100%;align-self:center;border-radius:calc(var(--mp-radius,22px) * 12 / 22);background:#fff;padding:6px}
  .flow-done{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:10px 0;color:#8ff0b4}.flow-done .serif{font-size:22px;color:#fff}
  /* Appearance: moods, wallpapers, swatches and sliders */
  .look .rlab{margin-top:6px}
  .amb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(132px,1fr);gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}
  .amb-card{display:flex;flex-direction:column;border-radius:calc(var(--mp-radius,22px) * 14 / 22);overflow:hidden;border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 72.58%),100%),transparent);text-align:left}
  .amb-card[aria-pressed=true]{border-color:var(--amb);box-shadow:0 0 0 2px color-mix(in srgb,var(--amb) 45%,transparent)}
  .amb-img{display:block;aspect-ratio:16/9;background:center/cover no-repeat}
  .amb-name{display:flex;align-items:center;gap:6px;padding:7px 9px;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.amb-name i{width:9px;height:9px;flex:0 0 auto;border-radius:50%;background:var(--amb);box-shadow:0 0 8px var(--amb)}
  .wps{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
  .wp-cell{position:relative;min-width:0}
  .wp{position:relative;display:flex;align-items:flex-end;width:100%;aspect-ratio:16/10;border-radius:calc(var(--mp-radius,22px) * 12 / 22);overflow:hidden;border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 88.71%),100%),transparent) center/cover no-repeat;cursor:pointer}
  .wp[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 55%,transparent)}
  .wp-name{width:100%;padding:12px 7px 5px;font-size:13px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(transparent,rgba(2,10,20,.78))}
  .wp-same{position:absolute;inset:0;display:grid;place-items:center;color:var(--t2)}
  .wp-add{flex-direction:column;align-items:center;justify-content:center;gap:4px;border-style:dashed;color:var(--t2);font-size:13px;text-align:center;padding:4px}.wp-add.busy{opacity:.5;pointer-events:none}
  .wp-del{position:absolute;top:5px;right:5px;min-width:24px;height:24px;padding:0 6px;display:grid;place-items:center;border-radius:99px;background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 135.48%),100%),transparent);border:1px solid var(--border);font-size:13px}
  .wp-del[data-confirm=true]{background:#c2414b;border-color:#ff8a94;color:#fff}
  .sws{display:flex;flex-wrap:wrap;gap:8px}
  .swatch{position:relative;width:34px;height:34px;border-radius:50%;background:var(--sw);border:2px solid rgba(255,255,255,.18);box-shadow:inset 0 1px rgba(255,255,255,.35);display:grid;place-items:center;cursor:pointer}
  .swatch[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 3px color-mix(in srgb,var(--sw) 45%,transparent),0 0 14px var(--sw)}
  .swatch.custom{background:conic-gradient(#ff6b81,#ffd166,#7ee08a,#4fd1c5,#69b7ff,#a78bfa,#ff6b81);color:#fff;overflow:hidden}.swatch.custom .mp-icon{filter:drop-shadow(0 1px 2px #0008)}
  .swatch.custom input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}
  .rng{display:flex;flex-direction:column;gap:4px}.rng span{display:flex;justify-content:space-between;align-items:baseline}.rng b{font-size:13px;font-weight:500}.rng small{font-size:13px;color:var(--t2)}
  input.tint{width:40px;height:28px;padding:0;border:1px solid var(--border);border-radius:calc(var(--mp-radius,22px) * 8 / 22);background:none;cursor:pointer}
  .lnk{color:var(--accent);text-decoration:underline;font-size:13px}
  /* Personnaliser: palettes and colours of the plan, devices set aside */
  .rsub{font-size:13px;font-weight:600;color:var(--t2);margin:2px 0 -4px}
  .hint-text{margin:-2px 0 0;font-size:13px;color:var(--t2)}
  .pals{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
  .pal{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:10px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 72.58%),100%),transparent);font-size:13px;text-align:left}
  .pal[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 45%,transparent)}
  .pal-dots{display:flex}.pal-dots i{width:16px;height:16px;border-radius:50%;margin-right:-4px;border:2px solid rgba(4,16,28,.85)}
  .pcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px}
  .pcl{display:flex;align-items:center;gap:9px;min-width:0;padding:6px 8px;border-radius:calc(var(--mp-radius,22px) * 12 / 22);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent);font-size:13px}
  .pcl>span{flex:1;min-width:0;line-height:1.25;overflow-wrap:anywhere}
  .pc{position:relative;flex:0 0 auto;width:30px;height:30px;border-radius:50%;background:var(--sw);border:2px solid rgba(255,255,255,.22);box-shadow:inset 0 1px rgba(255,255,255,.35),0 0 12px color-mix(in srgb,var(--sw) 60%,transparent);cursor:pointer;overflow:hidden}
  .pc input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
  .hide-group{border-radius:calc(var(--mp-radius,22px) * 18 / 22);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 67.74%),100%),transparent)}
  .hide-group summary{display:flex;align-items:center;gap:10px;padding:9px 12px;cursor:pointer;list-style:none}.hide-group summary::-webkit-details-marker{display:none}
  .hide-group summary small{margin-left:auto;font-size:13px;color:var(--t2)}
  .hide-group summary::after{content:'›';font-size:18px;color:var(--t2);transition:transform .2s}.hide-group[open] summary::after{transform:rotate(90deg)}
  .hide-group .sg{border:0;border-top:1px solid var(--line);border-radius:0;background:none}
  .rw.off b{color:var(--t2);text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--t2) 60%,transparent)}

  /* Everyday use: shortcuts, a light slid along its tile, tiles put in order, rooms that act. */
  .tabbar button,.rail button,.dhead nav button{font-family:inherit;cursor:pointer}
  .short{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}
  .short .tl .tap{min-height:72px;padding:10px}.short .tl .ti{width:28px;height:28px;margin-bottom:3px}
  :host([layout=phone]) .short{display:flex;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:0 16px}:host([layout=phone]) .short::-webkit-scrollbar{display:none}:host([layout=phone]) .short .tl{flex:0 0 132px}
  .pill.addsc{align-self:flex-start;color:var(--accent);border-style:dashed}
  .star{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;color:var(--t2)}.star.on{color:#ffd45c;background:rgba(255,212,92,.14)}.star:disabled{opacity:.35}
  .tl.dimm{overflow:hidden}.tl.dimm .tap{touch-action:pan-y}
  .tl.dimm::after{content:'';position:absolute;left:0;bottom:0;height:3px;width:var(--lvl,0%);background:var(--lamp,#ffe175);opacity:.9;pointer-events:none;transition:width .15s}
  .tl.sliding::before{content:'';position:absolute;inset:0 auto 0 0;width:var(--lvl,0%);background:color-mix(in srgb,var(--lamp,#ffd24b) 30%,transparent);pointer-events:none}
  .tl.sliding::after{transition:none}.tl.sliding small{color:#fff;font-weight:600}
  .tl.on{background:radial-gradient(circle at 15% 10%,color-mix(in srgb,var(--lamp,#ffd24b) 28%,transparent),transparent 60%),rgba(40,45,50,.55);border-color:color-mix(in srgb,var(--lamp,#ffe18a) 45%,transparent)}
  .tl.on .ti{color:var(--lamp,#ffe175);background:color-mix(in srgb,var(--lamp,#ffd859) 18%,transparent);box-shadow:0 0 18px color-mix(in srgb,var(--lamp,#ffc02d) 30%,transparent)}
  .tl.arr,.rm.arr{touch-action:none;cursor:grab;border-style:dashed;user-select:none;-webkit-user-select:none}.tl.arr .tap{pointer-events:none}.tl.arr .more{pointer-events:none}
  .tl.arr.dragging,.rm.arr.dragging{cursor:grabbing;border-color:var(--accent);background:color-mix(in srgb,var(--accent) 24%,transparent);box-shadow:0 10px 28px rgba(0,0,0,.35);transform:scale(1.03)}
  .pill[aria-pressed=true]{border-color:color-mix(in srgb,var(--accent) 70%,white);background:color-mix(in srgb,var(--accent) 24%,transparent);color:#fff}
  div.rm{position:relative;padding:0}
  .rm .tap{display:flex;flex-direction:column;justify-content:space-between;gap:8px;width:100%;height:100%;min-height:inherit;padding:12px;border-radius:inherit;text-align:left;min-width:0}
  .rm .nm{display:flex;align-items:center;gap:8px;min-width:0;padding-right:36px}
  .rm .bd .q{color:var(--t2);border-color:transparent;background:transparent;padding-left:0}
  .rm .pw{position:absolute;top:8px;right:8px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;color:var(--t2);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:rgba(6,22,37,.35)}
  .rm .pw.on{color:#2b2204;background:linear-gradient(135deg,#ffe481,#ffc540);border-color:#ffea9d;box-shadow:0 0 18px rgba(255,192,45,.35)}
  :host([layout=desk]) .rgrid,:host([layout=rail]) .rgrid{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}
  :host([layout=desk]) .rm,:host([layout=rail]) .rm{min-height:132px}:host([layout=desk]) .rm b,:host([layout=rail]) .rm b{font-size:17px}
  .quick .btn{flex:1 1 150px}.quick .btn.lit{color:#0a2338;background:linear-gradient(135deg,#ffe481,#ffc540);border-color:#ffea9d}
  .sugg{display:flex;flex-direction:column;gap:8px}.sug{border-style:dashed;gap:6px}.sug small{color:var(--t2);font-weight:400;font-size:13px}.sug .plus{color:var(--accent);font-size:16px;line-height:1}
  .alarm{align-items:flex-start}.alarm>div{flex:1}.alarm .houses{margin-top:8px}.alarm.armed .ib{color:#79e6ae}
  /* On a phone the name of the house may take two lines, and its figures wrap rather than run off the screen. */
  :host([layout=phone]) .hd .title{font-size:21px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  :host([layout=phone]) .stat{flex-wrap:wrap;overflow:visible;-webkit-mask:none}
  /* The plan of the home page keeps its place whatever stands above it; the page scrolls instead. */
  .plan3d.hero{min-height:380px;flex-shrink:0}:host([layout=phone]) .plan3d.hero{min-height:320px}
  .short .tl b{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.2;padding-right:22px}
`;
