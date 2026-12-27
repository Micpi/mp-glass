import { css } from 'lit';

/** The controls of the Studio, for each element that shows some: commands as words, straight bars, lines instead of boxes. */
export const studioControls = css`
:host{color-scheme:dark;accent-color:#4aa3ea;color:var(--t1);font:400 15px/1.45 var(--face);--face:Inter,-apple-system,"SF Pro Display","Segoe UI Variable Display","Segoe UI",Roboto,system-ui,sans-serif;--mp-display-font:var(--face)!important;--t1:#f4f9ff;--t2:#c9dbeb;--ice:#9fd2ff;--line:rgba(191,225,255,.15);--watch:#ffa3a0;--gold:#ffd08a;--mint:#8ff0c8;--mp-text-primary:var(--t1);--mp-text-secondary:var(--t2)}
:is(h1,h2,h3,p,ul,ol){margin:0}h1{font:600 20px/1.2 var(--face)}h2{font:600 28px/1.2 var(--face);letter-spacing:-.01em}h3{font:600 17px/1.3 var(--face);margin-top:14px}
p,small{color:var(--t2)}small{font-size:13px;line-height:1.4}a{color:var(--ice)}
:is(.rail,.subs,.words) button:not(.icon-button):not(.power-button){position:relative;min-height:44px;padding:0 1px;border:0;border-radius:0;background:none;color:var(--t2);font-size:15px;white-space:nowrap}
:is(.rail,.subs) button.active:not(.icon-button):not(.power-button),.words button[aria-pressed=true]:not(.icon-button):not(.power-button){color:#fff;font-weight:600;background:linear-gradient(#7cc4ff,#7cc4ff) 0 calc(100% - 5px)/100% 2px no-repeat}
button,a.word{display:inline-flex;align-items:center;gap:8px;min-height:44px;transition:color .18s,background .18s}button:hover,button:active{transform:none}
button:not(.icon-button):not(.power-button){padding:0 2px;border:0;border-radius:8px;background:none;color:var(--ice);font:400 15px/1.25 var(--face);text-align:left}a.word{text-decoration:none;font-size:15px;white-space:nowrap}
button.primary:not(.icon-button):not(.power-button){justify-content:center;padding:0 18px;border-radius:12px;color:#fff;font-weight:600;background:rgba(112,185,255,.26);box-shadow:inset 0 0 0 1px rgba(159,210,255,.5);white-space:nowrap}
button.quiet:not(.icon-button):not(.power-button){background:none;box-shadow:none;padding:0 2px}
button.square:not(.icon-button):not(.power-button),.more summary{display:grid;place-items:center;width:44px;height:44px;padding:0;color:var(--t1);font-size:22px;border-radius:50%}
:is(button,input,select,a,summary):focus-visible{outline:2px solid #8fd0ff;outline-offset:3px;border-radius:8px}
input:not([type=range]):not([type=checkbox]):not([type=color]),select{min-height:44px;padding:8px 13px;border:0;border-radius:12px;background:rgba(150,196,236,.11);box-shadow:inset 0 0 0 1px rgba(191,225,255,.22);color:#fff;font:400 15px/1.3 var(--face);text-overflow:ellipsis}::placeholder{color:#a9c0d5}
.range-head{display:flex;justify-content:space-between;gap:12px;color:var(--t1);font-size:15px}.range-head strong{font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:30px;margin:0;border-radius:10px;overflow:hidden;background:linear-gradient(90deg,rgba(112,185,255,.42),rgba(112,185,255,.86)) 0 0/calc(var(--v,0)*(100% - 3px)) 100% no-repeat,rgba(150,196,236,.13);box-shadow:inset 0 0 0 1px rgba(191,225,255,.24);cursor:pointer;touch-action:pan-y}
input[type=range]::-webkit-slider-runnable-track{height:30px;background:none}input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:3px;height:30px;margin:0;border:0;border-radius:0;background:#fff;box-shadow:none}input[type=range]::-moz-range-thumb{width:3px;height:30px;border:0;border-radius:0;background:#fff}
.switch{display:flex;align-items:center;justify-content:space-between;gap:18px;min-height:44px}.switch small{display:block;margin-top:2px}
:is(.switch,.hs-tv) input[type=checkbox]{-webkit-appearance:none;appearance:none;flex:none;position:relative;width:46px;height:28px;min-height:28px;margin:0;border-radius:99px;background:rgba(150,196,236,.2);box-shadow:inset 0 0 0 1px rgba(191,225,255,.24);cursor:pointer;transition:background .2s}
:is(.switch,.hs-tv) input[type=checkbox]::after{content:"";position:absolute;left:4px;top:4px;width:20px;height:20px;border-radius:50%;background:#dbe8f5;transition:translate .2s}:is(.switch,.hs-tv) input[type=checkbox]:checked{background:#4aa3ea}:is(.switch,.hs-tv) input[type=checkbox]:checked::after{translate:18px;background:#fff}
.pick-words>span{display:block}.words{display:flex;flex-wrap:wrap;gap:0 20px}.hint{font-size:13px;line-height:1.5}
.line{display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%;min-height:44px;font-size:15px}.lines{display:grid}.lines .line{border-bottom:1px solid var(--line)}button.line:not(.icon-button):not(.power-button){color:var(--t1);border-bottom:1px solid var(--line);border-radius:0;padding:0}.line button:not(.icon-button):not(.power-button),.words button:not(.icon-button):not(.power-button),.subs button:not(.icon-button):not(.power-button){padding:0}.line b{font-weight:600;color:#fff;font-variant-numeric:tabular-nums}.line em{font-style:normal;color:var(--ice);white-space:nowrap}
summary{color:var(--ice);font-size:15px;min-height:44px;display:flex;align-items:center}details{margin:0}
`;

/**
 * The Studio in the hand of MP Nexus: the real house fills the page, its settings stand beside it as words and bars.
 * Sizes follow the `size` attribute, measured on the element: Home Assistant's sidebar takes its part of the window.
 */
export const studioStyles = css`
:host{--edge:44px;--panel:436px;--bar:68px;
  position:relative;isolation:isolate;display:block;box-sizing:border-box;width:100%;height:100dvh;overflow:hidden;background:#061523}
main{height:100%;display:grid;grid-template:"bar bar" auto "house panel" minmax(0,1fr)/minmax(0,1fr) var(--panel)}
.night{position:absolute;inset:-60px;z-index:-1;background-size:cover;filter:blur(44px) brightness(.34) saturate(.9)}

/* The bar: the domains are words, like the pages of Nexus. */
.topbar{grid-area:bar;position:relative;z-index:20;display:flex;align-items:center;gap:8px 28px;min-width:0;padding:14px var(--edge) 10px}.topbar::before{content:"";position:absolute;inset:0 0 -36px;z-index:-1;background:linear-gradient(#04101ce0,#04101c80 55%,transparent);pointer-events:none}
.rail{display:flex;gap:4px 26px;min-width:0}
.dot{position:absolute;top:9px;right:-9px;width:7px;height:7px;border-radius:50%;background:var(--watch)}
.top-actions{display:flex;align-items:center;gap:4px 18px;margin-left:auto}.states{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:0 14px;min-width:0;font-size:13px;line-height:1.35;margin-left:auto}.states+.top-actions{margin-left:0}.dirty{color:var(--gold)}.dirty.deployed{color:var(--mint)}

/* Commands are words; one alone is filled: what saves. */
.more{position:relative;margin:0}.more summary{list-style:none;min-height:44px}.more summary::-webkit-details-marker{display:none}
.more-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:40;display:grid;width:max-content;min-width:230px;max-width:min(320px,calc(100vw - 32px));padding:10px 20px;border-radius:18px;background:#0a2036f7;box-shadow:0 24px 60px #000a}.more-menu>*{width:100%;margin:0}
.file{position:relative;display:flex;align-items:center;min-height:44px;color:var(--ice);cursor:pointer}.file input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;min-height:0!important}

/* The house. */
.preview{grid-column:1;grid-row:1/3;position:relative;min-width:0;overflow:hidden;--safe-area-inset-top:calc(var(--bar) + 6px);-webkit-mask:linear-gradient(90deg,#000 calc(100% - 130px),transparent);mask:linear-gradient(90deg,#000 calc(100% - 130px),transparent)}
.nexus{position:absolute;inset:0}.preview.sketch{-webkit-mask:none;mask:none;display:grid;align-content:center;padding:calc(var(--bar) + 10px) 20px 40px var(--edge)}
.preview .preview-card{border:0;border-radius:var(--preview-radius,22px);background:var(--nx-panel)}.preview .hs-preview{width:min(100%,900px);margin:auto}
.photo{position:absolute;inset:0;z-index:-1;background-size:cover;filter:brightness(.7);-webkit-mask:linear-gradient(90deg,#000 calc(100% - 130px),transparent);mask:linear-gradient(90deg,#000 calc(100% - 130px),transparent)}.classic{display:grid;gap:18px}.classic h2{font-size:34px}.preview-grid{display:grid;grid-template-columns:repeat(var(--preview-columns,2),1fr);gap:var(--preview-gap,12px)}.classic .preview-card{padding:17px;min-height:116px}.classic .preview-card strong{display:block;margin-top:10px}

/* The plan: its house fills the page under the bar, the editor holds its own settings. */
.plan-page{grid-column:1/-1;grid-row:1/3;position:relative;min-width:0;min-height:0}.plan-page mp-spatial-editor{height:100%}.plan-page .photo{right:var(--panel)}.plan-page [slot]{display:grid;gap:10px}.plan-page [slot]:empty{display:none}

/* The settings. */
.form-panel{grid-area:panel;display:flex;flex-direction:column;gap:16px;min-width:0;padding:10px var(--edge) 48px 26px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(191,225,255,.3) transparent}
.form-panel>*{flex:none;min-width:0}.form-panel.wide{grid-column:1/-1;grid-row:2;padding-left:var(--edge)}.form-panel.wide>*{width:100%;max-width:1040px}
.subs{display:flex;gap:4px 20px;margin-top:-6px;overflow-x:auto;scrollbar-width:none}.panel-head{display:grid;gap:6px}
.controls{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}.controls>*{min-width:0}label{margin:0;gap:6px;font-size:15px}
.found{outline:2px solid #8fd0ff;outline-offset:6px;border-radius:8px}
.notice{color:var(--t1);font-size:13px;line-height:1.5}.update{display:flex;flex-wrap:wrap;align-items:center;gap:4px 18px;color:var(--gold)}.error{color:var(--watch);font-size:15px}
.save-note{position:absolute;left:50%;bottom:26px;translate:-50%;z-index:30;padding:12px 20px;border-radius:99px;background:#0d3a30f2;color:var(--mint);font-size:15px;white-space:nowrap}

/* Lines instead of boxes. */
.find{display:grid;gap:6px}.find label{position:relative}.find label>.mp-icon{position:absolute;left:13px;top:50%;translate:0 -50%;color:var(--t2);pointer-events:none}.find input[type=search]{padding-left:40px!important}
.found-list button:not(.icon-button):not(.power-button){display:grid;gap:1px;width:100%;padding:9px 0;color:#fff;border-bottom:1px solid var(--line);border-radius:0}
.device{padding:14px 0;border-bottom:1px solid var(--line)}.device>p{font-size:13px;overflow-wrap:anywhere}.device .row{margin-top:10px;flex-wrap:nowrap;align-items:end}.device .row>label{flex:1;min-width:0}.device .row>.switch{flex:0 0 auto;gap:12px}
.pick{display:flex;align-items:center;gap:12px}.pick input{width:20px;height:20px;min-height:20px;margin:0}.toolbar,.bulk{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:12px 20px;align-items:end}.toolbar{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.stats{display:flex;gap:34px}.stats .surface{padding:0;border:0;border-radius:0;background:none;box-shadow:none;backdrop-filter:none;overflow:visible}.stats .surface::before{display:none}.stats strong{font:350 34px/1.1 var(--face);letter-spacing:-.02em}
.why{margin:8px 0 10px;padding-left:18px;font-size:13px;line-height:1.55;color:var(--t2)}
.nav-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;border-bottom:1px solid var(--line)}.mini-actions{display:flex}.mini-actions button{width:40px;justify-content:center;font-size:19px}

.iface-choices{display:grid}.iface-choice:not(.icon-button):not(.power-button){display:grid;gap:2px;width:100%;padding:11px 26px 11px 0;border-bottom:1px solid var(--line);border-radius:0;color:var(--t2);position:relative}.iface-choice strong{color:var(--t1);font-weight:600}.iface-choice span{font-size:13px;line-height:1.4}.iface-choice.selected::after{content:"";position:absolute;right:4px;top:15px;width:6px;height:11px;border:solid #8fd0ff;border-width:0 2px 2px 0;rotate:45deg}
/* Pictures and colours. */
.amb,.wps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 12px}.amb button:not(.icon-button):not(.power-button){display:grid;gap:7px;color:var(--t2);font-size:13px;min-height:0}.amb i{display:block;aspect-ratio:16/10;border-radius:10px;background:#0b1a2a center/cover}.amb.dots{grid-template-columns:repeat(2,minmax(0,1fr))}.amb.dots button:not(.icon-button):not(.power-button){display:flex;font-size:15px;min-height:44px}.amb.dots i{width:28px;aspect-ratio:1;border-radius:50%}
.amb button[aria-pressed=true] i,.wp[aria-pressed=true]{outline:2px solid #8fd0ff;outline-offset:3px}.amb button[aria-pressed=true] span{color:#fff;font-weight:600}
.wp-cell{position:relative}.wp:not(.icon-button):not(.power-button){position:relative;display:flex;align-items:flex-end;width:100%;aspect-ratio:16/10;min-height:0;padding:0;border-radius:10px;overflow:hidden;background:rgba(150,196,236,.11) center/cover no-repeat;cursor:pointer}.wp span{width:100%;padding:16px 8px 5px;color:#fff;font-size:13px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(transparent,#020a14d9)}
.wp-add:not(.icon-button):not(.power-button){flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--ice)}.wp-add span{padding:0 4px;text-align:center;white-space:normal;color:inherit;background:none}.wp-add.busy{opacity:.5;pointer-events:none}.wp-del:not(.icon-button):not(.power-button){position:absolute;top:0;right:0;width:36px;min-height:36px;justify-content:center;color:#fff;filter:drop-shadow(0 1px 3px #000)}
.sws{display:flex;flex-wrap:wrap;gap:6px}.sw:not(.icon-button):not(.power-button){position:relative;display:block;width:44px;height:44px;min-height:44px;padding:0;border-radius:50%;background:radial-gradient(circle,var(--sw) 0 13px,transparent 13.6px);cursor:pointer}.sw[aria-pressed=true]:not(.icon-button):not(.power-button){background:radial-gradient(circle,var(--sw) 0 13px,transparent 13.6px 16.4px,#fff 17px 18.6px,transparent 19.2px)}.sw.custom:not(.icon-button):not(.power-button)::before{content:"";position:absolute;inset:9px;border-radius:50%;background:conic-gradient(#ff8f8f,#ffd98a,#8ff0c8,#8fd0ff,#c3a6ff,#ff8fd0,#ff8f8f)}.sw.custom input{position:absolute;inset:0;width:100%;height:100%;min-height:0;opacity:0;cursor:pointer}
.hues{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 16px}.hue{display:flex;align-items:center;gap:11px;min-height:44px;font-size:13px;line-height:1.25;cursor:pointer}input[type=color]{-webkit-appearance:none;appearance:none;flex:none;width:28px!important;height:28px;min-height:28px!important;padding:0!important;border:0!important;border-radius:50%!important;background:none!important;cursor:pointer;overflow:hidden}input[type=color]::-webkit-color-swatch-wrapper{padding:0}input[type=color]::-webkit-color-swatch{border:0;border-radius:50%}input[type=color]::-moz-color-swatch{border:0;border-radius:50%}
.pals{display:grid}.pals button:not(.icon-button):not(.power-button){gap:16px;color:var(--t2)}.pals span{display:flex}.pals i{width:22px;height:22px;margin-right:-5px;border-radius:50%}.pals button[aria-pressed=true]{color:#fff!important;font-weight:600!important}.pals button[aria-pressed=true]::after{content:"";width:6px;height:11px;margin-left:auto;border:solid #8fd0ff;border-width:0 2px 2px 0;rotate:45deg}

/* Screens, people, guests: one line each, opened one at a time. */
.folds{display:grid}.fold{border-bottom:1px solid var(--line)}.fold summary{list-style:none;gap:12px;min-height:52px;padding:7px 0;color:var(--t1);cursor:pointer}.fold summary::-webkit-details-marker{display:none}
.fold summary>span{flex:1;min-width:0;overflow-wrap:anywhere}.fold summary small{display:block;margin-top:1px}.fold summary b{flex:none;max-width:46%;font-weight:400;color:var(--t2);text-align:right}.fold[open] summary>span{font-weight:600}.fold[open] summary small{font-weight:400}.fold[open]{padding-bottom:18px}.fold.off summary>*{opacity:.62}
.controls h3{margin:4px 0 0}.fold .words{gap:0 22px}.fold .part{border:0;border-top:1px solid var(--line);padding:12px 0 0;display:grid;gap:10px}.fold .part>small{margin-top:-10px}
.pick-words small{display:block}.mark{display:flex;align-items:center;min-height:44px;color:var(--mint)}.drop:not(.icon-button):not(.power-button){color:var(--watch)}.fit:not(.icon-button):not(.power-button){width:max-content;max-width:100%}
.add{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 16px;align-items:center;margin:0}.add input{min-width:0}.add.fact input{grid-column:1/-1}.hs-tv{display:flex;flex-direction:row-reverse;align-items:center;justify-content:space-between;gap:18px;min-height:44px}
.qr{width:min(100%,240px);border-radius:14px}.topic>small{color:var(--ice)}.topic .line button:not(.icon-button):not(.power-button){flex:none}

/* What an assistant proposes: the house before and after, and the answer always at hand. */
.proposals span,.line>span{min-width:0}.line small{display:block;margin-top:2px}.lines .line:has(small){padding:8px 0}.said{color:var(--t1);line-height:1.5}
.form-panel>button.back:not(.icon-button):not(.power-button){width:max-content;margin-top:-6px}
.parts{display:grid}.part{padding:10px 0 12px;border-bottom:1px solid var(--line)}.part.off ul{opacity:.45}.part-head{display:flex;align-items:center;justify-content:space-between;gap:14px}.part .see:not(.icon-button):not(.power-button){color:var(--t1);font-weight:600;font-size:17px}.part .see[aria-pressed=true]:not(.icon-button):not(.power-button){background:linear-gradient(#7cc4ff,#7cc4ff) 0 calc(100% - 7px)/100% 2px no-repeat;border-radius:0}
.part ul{list-style:none;padding:0;display:grid;gap:5px;color:var(--t2);font-size:15px;line-height:1.4;overflow-wrap:anywhere}.part details ul{padding-top:4px}.clash{margin-top:8px;color:var(--gold);font-size:13px}
.tint{display:inline-block;width:18px;height:18px;border-radius:50%;background:var(--sw);vertical-align:-4px;box-shadow:inset 0 0 0 1px #fff4}
.decide{position:sticky;bottom:-48px;margin:auto 0 -48px;padding:16px 0 28px;display:grid;gap:12px;isolation:isolate}.decide:before{content:'';position:absolute;z-index:-1;inset:0 calc(-1*var(--edge)) 0 -26px;background:#06101ab8;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);mask:linear-gradient(transparent,#000 20px),linear-gradient(90deg,transparent,#000 26px);mask-composite:intersect}.answers{display:flex;align-items:center;gap:8px 26px;flex-wrap:wrap}
.hp-empty{display:grid;align-content:center;justify-items:center;gap:10px;height:100%}
.hp-level{position:relative;height:calc(100dvh - var(--bar) - 70px)}:host([size=phone]) .hp-level{height:100%}@media(orientation:portrait){:host([size=tablet]) .hp-level{height:100%}}

/* Tablet: beside each other lying down, one above the other upright. */
:host([size=tablet]){--edge:28px;--panel:380px;--bar:112px}:host([size=tablet]) h2{font-size:24px}:host([size=tablet]) .states{flex:1 1 0}@media(min-width:2200px){:host([size=desktop]){--panel:500px}}:host([size=tablet]) .topbar{flex-wrap:wrap}:host([size=tablet]) .rail{order:3;width:100%;gap:4px 30px;margin-top:-6px}
@media(orientation:portrait){:host([size=tablet]) main{grid-template:"bar" auto "house" 42dvh "panel" minmax(0,1fr)/minmax(0,1fr)}:host([size=tablet]) .form-panel{padding:18px var(--edge) 40px}:host([size=tablet]) main:has(.wide,.plan-page){grid-template:"bar" auto "panel" minmax(0,1fr)/minmax(0,1fr)}
  :host([size=tablet]) .plan-page{grid-area:panel;--bar:0px}:host([size=tablet]) .plan-page .photo{right:0;bottom:55%;-webkit-mask:linear-gradient(#000 calc(100% - 90px),transparent);mask:linear-gradient(#000 calc(100% - 90px),transparent)}
  :host([size=tablet]) .preview{grid-area:house;--safe-area-inset-top:0px}:host([size=tablet]) .preview:not(.sketch){-webkit-mask:linear-gradient(transparent,#000 30px,#000 calc(100% - 60px),transparent);mask:linear-gradient(transparent,#000 30px,#000 calc(100% - 60px),transparent)}:host([size=tablet]) .nexus.whole{inset:auto 0 auto 0;top:-29dvh;height:100dvh}:host([size=tablet]) .preview.sketch{padding:0 28px}:host([size=tablet]) .hp-presence{height:calc(42dvh - 90px)}}

/* Phone: the house at the top, the settings under it, the domains under the thumb. */
:host([size=phone]){--edge:20px}:host([size=phone]) main{grid-template:"bar" auto "house" 36dvh "panel" minmax(0,1fr) "rail" auto/minmax(0,1fr)}:host([size=phone]) main:has(.wide,.plan-page){grid-template:"bar" auto "panel" minmax(0,1fr) "rail" auto/minmax(0,1fr)}
:host([size=phone]) .topbar{flex-wrap:wrap;gap:0 12px;padding:8px 20px 4px}:host([size=phone]) .more{position:static}:host([size=phone]) .more-menu{right:20px;top:58px}:host([size=phone]) .top-actions{gap:4px;flex-wrap:nowrap}:host([size=phone]) .top-actions{margin-left:auto}:host([size=phone]) .states{order:3;width:100%;margin-left:0;justify-content:flex-start;gap:0 14px}:host([size=phone]) button.primary:not(.icon-button):not(.power-button){padding:0 13px}
:host([size=phone]) .rail{grid-area:rail;justify-content:space-between;gap:4px;padding:2px 20px calc(4px + env(safe-area-inset-bottom));background:#06131fe6;z-index:15;position:relative}:host([size=phone]) .rail button:not(.icon-button):not(.power-button){font-size:13px;min-height:48px;justify-content:center}
:host([size=phone]) .others{position:static}:host([size=phone]) .others summary{display:flex;position:relative;width:auto;height:48px;padding:0 1px;font-size:13px;color:var(--t2);border-radius:0}:host([size=phone]) .others summary.active{color:#fff;font-weight:600;background:linear-gradient(#7cc4ff,#7cc4ff) 0 calc(100% - 5px)/100% 2px no-repeat}:host([size=phone]) .others .more-menu{top:auto;bottom:calc(100% + 6px);right:16px;min-width:190px}:host([size=phone]) .rail .others .more-menu button:not(.icon-button):not(.power-button){font-size:15px;justify-content:flex-start}:host([size=phone]) .others .dot{top:11px}
:host([size=phone]) .preview{grid-area:house;--safe-area-inset-top:0px}:host([size=phone]) .preview:not(.sketch){-webkit-mask:linear-gradient(transparent 6px,#000 44px,#000 calc(100% - 40px),transparent);mask:linear-gradient(transparent 6px,#000 44px,#000 calc(100% - 40px),transparent)}:host([size=phone]) .nexus.whole{inset:auto 0;top:-38dvh;height:100dvh}:host([size=phone]) .preview.sketch{padding:0 20px}
:host([size=phone]) .form-panel{padding:4px 20px 26px;gap:14px}:host([size=phone]) h2{font-size:22px}:host([size=phone]) .subs{gap:4px 18px}:host([size=phone]) .panel-head p{font-size:13px}
:host([size=phone]) .bulk{grid-template-columns:minmax(0,1fr)}
:host([size=phone]) .plan-page{grid-area:panel;--bar:0px}:host([size=phone]) .plan-page .photo{right:0;bottom:55%;-webkit-mask:linear-gradient(#000 calc(100% - 90px),transparent);mask:linear-gradient(#000 calc(100% - 90px),transparent)}
:host([size=phone]) .classic h2{font-size:22px}:host([size=phone]) .classic{gap:10px}:host([size=phone]) .save-note{bottom:74px}
@media(max-height:560px){:host([size=phone]) main,:host([size=phone]) main:has(.wide,.plan-page){grid-template:"bar" auto "panel" minmax(0,1fr) "rail" auto/minmax(0,1fr)}:host([size=phone]) .preview{display:none}}
`;
