import { css } from 'lit';

/** One hand for the whole of MP Nexus, laid over the styles of its pages: one typeface, 13 px at least, one colour for one meaning, words instead of boxes, one left margin. */
export const nexusHarmony = css`
/* The pages behind the menu: one dark glass without a frame, lines instead of boxes, the same letters and colours as the home page. */
.shade:not(.light){opacity:1!important;background:linear-gradient(180deg,rgba(3,11,21,calc(.56 + .2*var(--noon,0))),rgba(3,11,21,calc(.66 + .1*var(--noon,0))))}:host(:is([layout=phone],[layout=portrait])) .shade:not(.light){background:linear-gradient(180deg,rgba(6,22,38,.88),rgba(4,15,27,.94))}
.panel.card.glass{border:0;box-shadow:none;background:var(--nx-panel)}
:host(:is([layout=phone],[layout=portrait])) .main.panel.card.glass{background:none}
.sside .panel.card.glass{background:var(--nx-glass);border:1px solid var(--nx-edge)}
.hd .title{font-size:26px}.hd .lbl{margin-bottom:2px}
.dhead.glass{border:0;box-shadow:none;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0 12px 0 8px}
.dhead .brand b{font:600 17px/1.25 var(--face)}.dhead .brand .lbl{font-weight:400}
.logo{width:40px;height:40px;border-radius:50%;border:1px solid rgba(191,225,255,.55);background:rgba(8,30,52,.6);color:#fff;font:600 14px/1 var(--face);letter-spacing:.02em;padding:0}
.dhead nav{border:0;background:none;padding:0;gap:6px}.dhead nav :is(a,button){position:relative;border:0;font-size:15px;color:var(--t2);padding:10px 13px}.dhead nav :is(a,button):hover{background:none;color:#fff}
.dhead nav :is(a,button)[aria-current=page]{background:none;color:#fff;font-weight:600}
.dhead nav :is(a,button)[aria-current=page]::after{content:"";position:absolute;left:13px;right:13px;bottom:0;height:2px;border-radius:2px;background:#7cc4ff}
.clock b{font:350 28px/1 var(--face);letter-spacing:-.02em;font-variant-numeric:tabular-nums lining-nums}.clock small{font-size:13px}
.bell .bdg{right:1px;top:1px;background:var(--watch);color:#2b0d12;font:700 13px/1 var(--face)}
:is(.tabbar,.rail) :is(a,button){font-size:13px;color:var(--t2)}:is(.tabbar,.rail) :is(a,button)[aria-current=page]{background:none;color:#fff;font-weight:600}:is(.tabbar,.rail) :is(a,button)[aria-current=page] svg{color:#7cc4ff}
.tabbar :is(a,button){padding-inline:0;flex:1 1 auto}.tabbar.glass{border:0;background:var(--nx-glass);box-shadow:0 12px 40px rgba(0,6,14,.5)}
/* An action is a word, a sign or both. */
.ib{border:0;background:none;color:#dcebf8}.ib:hover{background:rgba(150,196,236,.12)}
.btn{border:0;background:none;color:#9fd2ff;font-size:15px;padding:0 6px}.btn:hover{background:rgba(150,196,236,.1)}
.btn.sm{min-height:44px;font-size:15px}.hd .btn.primary{padding:0 6px!important;background:none!important;box-shadow:none!important;color:#9fd2ff}
.note{border:0;background:none!important;padding:0;color:var(--t2);font-size:13px}.note[role=alert]{color:var(--watch);font-size:15px}
.btn.primary,.btn.gold{padding:0 18px;border-radius:12px;color:#fff;background:rgba(112,185,255,.24);box-shadow:inset 0 0 0 1px rgba(159,210,255,.5)}.btn.gold{color:#ffe7c2;background:rgba(255,208,128,.2);box-shadow:inset 0 0 0 1px rgba(255,208,128,.45)}
.pill{border:0;background:none;font-size:15px;padding:8px 6px;color:#9fd2ff}button.pill:hover{background:rgba(150,196,236,.1)}.hd span.pill{color:var(--t2)}
.pill[aria-pressed]{color:var(--t2);padding:8px 2px;margin-right:14px;border-radius:0}.pill[aria-pressed=true]{color:#fff;font-weight:600;background:linear-gradient(#7cc4ff,#7cc4ff) 0 100%/100% 2px no-repeat;box-shadow:none}
.sec b,.rh b,.secg b{font-size:17px;font-weight:600}.sec :is(a,button){font-size:15px;color:#9fd2ff}.rh small,.secg small{font-size:13px}
/* A choice among a few: words, the one in force underlined. */
.layers{border:0;background:none;padding:0;gap:22px;justify-content:flex-start}.layers button,:host([layout=phone]) .layers button{flex:0 1 auto;font-size:15px;padding:11px 1px;border-radius:0;gap:8px;color:var(--t2)}.layers button[aria-pressed=true]{background:linear-gradient(#7cc4ff,#7cc4ff) 0 100%/100% 2px no-repeat;color:#fff;font-weight:600;box-shadow:none}
:host([layout=phone]) .layers{justify-content:space-between;gap:8px}:host([layout=phone]) .layers.mtabs{justify-content:flex-start;gap:24px}:is(.layers,.side .layers,:host([layout=phone]) .layers).mtabs button:is([aria-pressed=true],:not([aria-pressed=true])){flex:0 1 auto}.layers.mtabs button:not([aria-pressed=true]) span{display:inline-block!important}
/* Tiles: a quiet pane, gold when its lamp is lit. */
.tl{border:0;border-radius:16px;background:rgba(150,196,236,.085)}.tl .tap{padding:14px}.tl .ti{width:24px;height:24px;margin-bottom:10px;background:none;border-radius:0}.tl b{font-size:15px;font-weight:600}.tl small{font-size:13px}
.tl.on{background:linear-gradient(150deg,rgba(255,208,128,.25),rgba(255,208,128,.09))}.tl.on .ti{color:#ffd080;background:none;box-shadow:none}.tl.on small{color:#ffe2b0}
.tl.blue{background:linear-gradient(150deg,rgba(124,196,255,.2),rgba(124,196,255,.08))}.tl.blue .ti{color:#9fd2ff;background:none}
.rm{border:0;border-radius:16px;background:rgba(150,196,236,.085)}.rm b,:host(:is([layout=desk],[layout=rail])) .rm b{font-size:17px;font-weight:600}.rm .tap{padding:14px}.rm .nm b{white-space:normal;line-height:1.2;overflow-wrap:anywhere}
.rm.lit{background:linear-gradient(150deg,rgba(255,208,128,.07),rgba(255,208,128,.24))}
.rm .bd{gap:2px 12px}.rm .bd span{border:0;background:none;padding:0;font-size:13px;color:var(--t2)}.rm .bd .w{color:#ffd080}.rm .bd .a{color:var(--watch)}
.rm .pw{border:0;background:none;width:44px;height:44px;top:2px;right:2px}.rm .pw.on{color:#ffd080;background:none;box-shadow:none;filter:drop-shadow(0 0 7px rgba(255,208,128,.75))}
/* Lists: one line under every row, whatever its group. */
.sg{border:0;border-radius:0;background:none;padding:0}.sg+.sg{margin-top:-10px;border-top:1px solid rgba(191,225,255,.13)}.rw{gap:14px;padding:12px 0;border-bottom-color:rgba(191,225,255,.13)}.rw .ib{width:24px;height:24px;border-radius:0}.rw b{font-size:15px;font-weight:600}.rw small{font-size:13px;line-height:1.4}
.live.glass{border:0;border-radius:0;border-top:1px solid rgba(191,225,255,.13);background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:12px 0;gap:14px}.live b{font-size:15px;font-weight:600}.live small{font-size:13px;line-height:1.4}.live>.ib:first-child{width:24px;height:24px}
.full[data-replay]{background:#061523}.full .backdrop{filter:brightness(.36) saturate(.85)}
/* The plan alone stands before the photo of the hour; the page it came from steps aside. The lighter the photo, the deeper the shade. */
.full:not([data-replay]){background:linear-gradient(270deg,rgba(4,14,28,.5),rgba(4,14,28,.3) 70px,transparent 150px),linear-gradient(rgba(4,14,28,calc(.5 + .16*var(--noon,0))),rgba(4,14,28,calc(.3 + .16*var(--noon,0))) 34%,rgba(4,14,28,.36) 70%,rgba(4,14,28,.62))}:is(.app,.shome):has(~.full:not([data-replay])){opacity:0;pointer-events:none}.shade:has(~.full:not([data-replay])){background:none!important}
.empty{border:0;background:none;font-size:15px}
.cv mp-glass-bar{height:30px;margin-top:20px;--tone:#8fd0ff}
/* Music: violet, large signs without a disc, a volume like every other setting. */
.player .bar i,.seek .bar i{background:linear-gradient(90deg,#9a7cec,#c3a6ff)}.times{font-size:13px}.playing-source{font-size:15px}.player-actions .pill{font-size:15px;min-height:44px}
.eq{background:var(--violet);box-shadow:none}.cover{width:min(100%,280px,29cqh)}.nmusic .cover{width:min(100%,280px)}:host([layout=phone]) .main .player .cover{width:min(100%,204px,30cqh)}
.ctl .play{background:none;color:#fff;box-shadow:none}.ctl .play svg{width:36px;height:36px}.ctl .sm[aria-pressed=true]{color:var(--violet)}
.track .serif{font-size:28px}.track .muted{font-size:17px}
input[type=range]{-webkit-appearance:none;appearance:none;height:30px;margin:7px 0;border-radius:10px;overflow:hidden;--c:112,185,255;background:linear-gradient(90deg,rgba(var(--c),.42),rgba(var(--c),.86)) 0 0/calc(var(--v,0)*(100% - 3px)) 100% no-repeat,rgba(150,196,236,.13);box-shadow:inset 0 0 0 1px rgba(191,225,255,.24);cursor:pointer}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:3px;height:30px;border-radius:0;border:0;background:#fff;box-shadow:none}
input[type=range]::-moz-range-thumb{width:3px;height:30px;border:0;border-radius:0;background:#fff;box-shadow:none}
.vol input[type=range]{--c:195,166,255}.vol>span,.vol.mini span{font-size:15px!important;color:#fff;font-variant-numeric:tabular-nums}
.srcs{grid-template-columns:repeat(auto-fill,minmax(165px,1fr))}.src{border:0;background:none}.src b{font-size:15px;font-weight:600}.library-open b{font-size:15px}.source-logo{font-size:13px}
.nback{background:none}.nback .media-image{filter:blur(64px) saturate(.8) brightness(.3)}.nback::after{background:radial-gradient(70% 90% at 14% 24%,rgba(122,92,214,.2),transparent 70%),linear-gradient(160deg,rgba(12,35,55,.93),rgba(5,19,33,.96))}
.nhead h2{font-size:28px}.ntabs button{font-size:17px;color:var(--t2)}
.media-search .inp{border-radius:12px;border-color:rgba(191,225,255,.24);background:rgba(150,196,236,.1)}.media-search .inp input{font-size:15px}.media-search .btn{border-radius:12px}.nmusic .nhead{padding-left:38px;padding-right:38px}
.zone-card .zc .lbl{font-size:13px;letter-spacing:0;color:var(--t2)}
/* The players: names, the one in hand underlined in violet like everything that plays. */
.zones{gap:26px;margin:0;padding:0}.zone{gap:12px;max-width:280px;padding:4px 0 8px;border:0;border-radius:0;background:none!important;box-shadow:none}.zone .za{width:28px;height:28px;flex-basis:28px;border-radius:8px;background:none;color:var(--t2)}.zone .za .media-image{border-radius:8px}
.zone .zt b{font-size:15px;font-weight:400;color:var(--t2)}.zone .zt small{font-size:13px}.zone[aria-pressed=true]{box-shadow:none;background:linear-gradient(var(--violet),var(--violet)) 0 100%/100% 2px no-repeat!important}.zone[aria-pressed=true] .zt b{font-weight:600;color:#fff}
/* A lamp that is on is gold, wherever it is switched from. */
.rh[data-room] .tgl:not(.off){background:#f2bf69}
/* A person looks the same in a list and above the roof: white letter, dark disc, ring of ice. */
.av:not([style*="url("]){background:rgba(8,30,52,.82)!important;box-shadow:inset 0 0 0 1.5px rgba(191,225,255,.75);font-weight:600}.who .away .av:not([style*="url("]){box-shadow:inset 0 0 0 1.5px rgba(191,225,255,.3);color:#c9dbeb}.who .p.away .av{opacity:.8}.who small{font-size:13px}
.hd .lbl::first-letter{text-transform:uppercase}
.sheet.panel{background:var(--nx-glass)}.sside{left:var(--edge-page)}:is(.sside,.sheet) .btn.primary{padding:0 6px;background:none;box-shadow:none;color:#9fd2ff}
/* On a tablet the panel of the home page stops above the menu; the player keeps its two small gestures as signs. */
@media(max-width:1300px) and (min-height:620px){:host(:not([layout=phone])) .sside{bottom:calc(var(--foot) + var(--dock) + 132px)}}
@container(max-width:640px){.player-actions:not(.nplay *) .favorite-current .lb{display:none}.player-actions:not(.nplay *) .favorite-current{width:44px;padding:0;justify-content:center}}
/* Upright tablet: the cover beside its title, so that every command is seen above the plan. */
:host([layout=portrait]) .main .player{display:grid;grid-template-columns:132px minmax(0,1fr);gap:4px 20px;align-items:center}
:host([layout=portrait]) .main .player>*{grid-column:1/-1}
:host([layout=portrait]) .main .player>.cover{grid-column:1;grid-row:1/span 3;width:132px;margin:0 0 10px;border-radius:16px}
/* On an upright tablet the page ends in the air above its plan: its last line fades instead of being cut. */
:host([layout=portrait]) .main .body{padding-bottom:34px;-webkit-mask-image:linear-gradient(#000 calc(100% - 34px),transparent);mask-image:linear-gradient(#000 calc(100% - 34px),transparent)}
:host([layout=portrait]) .main .player>:is(.track,.playing-source,.player-actions){grid-column:2;justify-self:start;justify-content:flex-start;text-align:left;margin:0}
:host([layout=portrait]) .main .player>.player-actions{margin-left:-13px}
/* What puts a room out is a word, in gold as its lamps; the scenes of the room stand on the same line. */
.main .btn:is(.gold,.lit){padding:0 6px;border:0;background:none;box-shadow:none;color:#ffd08a}.quick{gap:2px 22px}.quick .btn{flex:0 0 auto;padding:0 2px}
/* Music, rooms and groups: rows under one another, violet for the rooms that play. */
.zone-card.glass{border:0;background:none;box-shadow:none;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;padding:6px 0 10px}.grps{gap:0}.grp,.grp.in{border:0;border-radius:0;background:none}.grp+.grp{border-top:1px solid rgba(191,225,255,.14)}.grp-tick{padding:12px 0}.grp .gt b{font-size:15px;font-weight:600}.grp .gt small{font-size:13px}.grp .go{font-size:15px}.grp .vol.mini{padding:0 0 14px 42px}
.grp .ck{border:1px solid rgba(191,225,255,.45)}.grp.in .ck,.grp-tick[aria-checked=true] .ck{border-color:transparent;background:var(--violet);color:#1d1240}.grp.other .ck{border:0;background:none;color:#9fd2ff}
.zones{padding-right:44px!important;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 44px),transparent)}
/* On a phone the tabs of the music are words alone, all four in full. */
:host([layout=phone]) .layers.mtabs{gap:20px}:host([layout=phone]) .layers.mtabs .mp-icon{display:none!important}
/* The remote control: one pane to slide on, its keys without boxes, the sound in violet as everywhere. */
.remote-body{--rk-face:rgba(150,196,236,.085);--rk-edge:rgba(191,225,255,.16)}.rc-title{padding:0}
.rc-modes{border:0;background:none;padding:0;gap:18px}.rc-modes button{min-height:44px;padding:0 1px;border-radius:0;font-size:15px;font-weight:400}.rc-modes button[aria-checked=true]{background:linear-gradient(#7cc4ff,#7cc4ff) 0 100%/100% 2px no-repeat;font-weight:600;box-shadow:none}
.rc-nav,.rc-nav.classic{border-radius:22px;background:var(--rk-face);box-shadow:none}.rc-nav .hint b{color:var(--t2)}.rc-ok{color:#fff;background:rgba(8,30,52,.82);box-shadow:inset 0 0 0 1.5px #bfe1ff}
.rc-vol,.rc-dock,.rc-play{padding:0;border:0;background:none;box-shadow:none}.rc-vol .lvl{height:30px;border-radius:10px;overflow:hidden;background:rgba(150,196,236,.13);box-shadow:inset 0 0 0 1px rgba(191,225,255,.24)}.rc-vol .lvl i{border-radius:0;border-right:3px solid #fff;background:linear-gradient(90deg,rgba(195,166,255,.5),rgba(195,166,255,.75))}.rc-vol small{min-width:42px;font-size:15px;font-weight:600;color:#fff}.rc-vol small::after{content:"\\00a0%"}
.rc-dock button{font-weight:400}.rc-dock .power,.rc-dock .power.on{color:#dbe8f5}.rc-play .go{color:#fff;background:none;box-shadow:none}.rc-sheet{padding:4px 0;border:0;background:none}
.rkey,.rkey-wrap.power .rkey,.rkey-wrap.power.on .rkey{color:#e9f4ff;border-color:rgba(191,225,255,.24);background:var(--rk-face);box-shadow:none}
/* The player that is chosen comes first, so that a phone always shows its whole name. */
:host([layout=phone]) .zone[aria-pressed=true]{order:-1}
/* Rain and snow belong to the house: nothing falls behind the lines of a page, and they grow faint behind the summary. */
.shade:not(.light)~mp-nexus-sky{display:none}.shade.light~mp-nexus-sky{--fall:linear-gradient(90deg,rgba(0,0,0,.3) 300px,#000 480px),linear-gradient(#000 calc(100% - 200px),rgba(0,0,0,.35) calc(100% - 130px));-webkit-mask-image:var(--fall);-webkit-mask-composite:source-in;mask-image:var(--fall);mask-composite:intersect}
:host([layout=phone]) .shade.light~mp-nexus-sky{--fall:linear-gradient(rgba(0,0,0,.3) 230px,#000 330px,#000 calc(100% - 270px),rgba(0,0,0,.25) calc(100% - 200px))}
/* Commands begin where the text begins: beside one another on a wide page, spread on a phone. */
.main .body>.btn.gold{justify-content:flex-start;align-self:flex-start;justify-self:start}
:host(:not([layout=phone])) :is(.main,.side) .acts{display:flex;justify-content:flex-start;gap:4px 30px}:host(:not([layout=phone])) :is(.main,.side) .acts .btn{flex:0 0 auto;padding:0 2px}
/* On an upright tablet the remote control takes the page: nobody looks at the plan while zapping. */
:host([layout=portrait]) .app:has(.remote-body){grid-template:"main" minmax(0,1fr) "nav" auto / minmax(0,1fr)}:host([layout=portrait]) .app:has(.remote-body)>.side{display:none}
/* The plan alone on a phone keeps the margin of the pages, and a row longer than the screen fades instead of being cut. */
.full .ftop{left:24px;right:24px}.full .fplan{left:24px;right:24px;--tabs:0px}.full .replay{grid-template-columns:minmax(0,1fr)}.full .replay-actions .pill{text-shadow:var(--ink)}.full[data-replay] .fplan{--tools:none}:host([layout=phone]) .full .fplan{left:0;right:0;top:92px}:host([layout=phone]) .full .replay>small{display:none}:host([layout=phone]) .full[data-replay] .fplan{bottom:262px}:host([layout=phone]) .full .replay .layers .mp-icon{display:none!important}:host([layout=phone]) .full .ftop{left:16px;right:8px}:host([layout=phone]) .full .fbot{width:calc(100% - 32px)}
:host([layout=phone]) .full .fscenes{justify-content:flex-start;margin-right:-16px;padding:2px 44px 2px 0;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 44px),transparent)}
/* A title shows its letters whole, down to the tail of a g; the first line of a page has no rule above it. */
.hd .title{line-height:1.3;margin-top:0;padding-bottom:1px}:host([layout=phone]) :is(.main,.side) .body{padding-inline:16px}:host([layout=portrait]) .side .hd{padding-inline:20px}.main .body>.live.glass:first-child{border-top:0;padding-top:2px}
/* One hand for the whole page: one letter, five sizes (56, 28, 17, 15, 13), one colour for one meaning, one margin. */
:host{--face:Inter,-apple-system,"SF Pro Display","Segoe UI Variable Display","Segoe UI",Roboto,system-ui,sans-serif;--mp-display-font:var(--face)!important;--mp-serif:var(--face);--mp-body-font:var(--face)!important;--t1:#f4f9ff;--t2:#c9dbeb;--watch:#ffa3a0;--warn:#ffa3a0;--violet:#c3a6ff;--edge-page:calc(24px + max(0px,(100vw - 2200px) * .4));--ink:0 1px 10px rgba(0,8,18,.9),0 0 2px rgba(0,8,18,.75);font-family:var(--face);font-variant-numeric:lining-nums}
.serif{font-weight:600;letter-spacing:-.01em}
/* The shade behind the words: one slope from each side, without a visible edge. */
.shade.light{background:linear-gradient(180deg,rgba(4,12,22,.5),rgba(4,12,22,.16) 24%,transparent 42%,transparent 62%,rgba(4,12,22,.7)),linear-gradient(90deg,rgba(4,14,28,.66),rgba(4,14,28,.44) 16%,rgba(4,14,28,.14) 30%,transparent 42%)}
.shead::before,.stools::before{display:none}
/* Under the house and the names, a soft corner of night: almost nothing in the evening, all of it at noon, when the photo is light. */
.shome{--veil:calc(.25 + .75*var(--noon,0));background:radial-gradient(farthest-side at 0 0,rgba(4,14,28,calc(.72*var(--veil))),rgba(4,14,28,calc(.58*var(--veil))) 45%,rgba(4,14,28,calc(.2*var(--veil))) 74%,transparent) 0 0/900px 500px no-repeat}
.shead{z-index:2;left:var(--edge-page);gap:12px;text-shadow:var(--ink)}
.hclock{font-size:56px;font-weight:350;letter-spacing:-.03em;font-variant-numeric:tabular-nums lining-nums;margin-left:-3px}
.spulse{font-size:17px;line-height:1.4}.spulse b{display:inline-block;font-weight:600}.spulse small{margin-top:4px;font-size:15px;line-height:1.45;color:var(--t2)}
.spulse button{color:var(--watch);text-decoration:none;display:inline-flex;align-items:center;gap:9px;min-height:28px}.spulse button::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor;flex:none}.spulse small button::before{display:none}
.spulse button::after{content:"";width:6px;height:6px;border:solid currentColor;border-width:1.6px 1.6px 0 0;rotate:45deg;opacity:.8;margin-left:-2px}
.stools{right:calc(20px + max(0px,(100vw - 2200px) * .4))}
.stool .bdg{top:2px;right:1px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--watch);color:#2b0d12;font:700 13px/18px var(--face);display:block;text-align:center}
.stool .txt{font-size:15px}
/* The buttons around the sphere. */
.smode{font-size:15px;color:var(--t2)}.smode[aria-pressed=true]{color:#fff;font-weight:600}
.sring .tick{display:none}.sring path{opacity:.42}
.smode::after{opacity:.6}
/* The sphere at work: the photo steps back behind the scenes and the words. */
.shome::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .35s;background:radial-gradient(ellipse 62% 74% at 50% 100%,rgba(3,11,22,.8),rgba(3,11,22,.62) 46%,rgba(3,11,22,.24) 74%,transparent),rgba(3,11,22,.5)}
.shome:is([data-sphere=scenes],[data-sphere=voice])::before{opacity:1}.shome[data-peek]::before{opacity:.6}
.sscenes>button,.sscenes .tip,.sreply small,.stalk small,.stalk .note,.stalk button,.sreply button{font-size:15px}.sscenes .tip{color:var(--t2)}
.sreply b{font-weight:300;letter-spacing:-.02em}.sreply button{text-decoration:none;color:#9fd2ff;font-weight:600}
.stalk p{font-size:28px;font-weight:400}.stalk .said{font-size:22px;font-weight:400}
/* Inside a room, only what concerns it. */
.shome[data-inside=sides] .spulse{display:none}
.shome::after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .5s;background:linear-gradient(90deg,rgba(3,12,22,.74),rgba(3,12,22,.56) 15%,rgba(3,12,22,.2) 31%,transparent 44%),linear-gradient(270deg,rgba(3,12,22,.74),rgba(3,12,22,.56) 15%,rgba(3,12,22,.2) 31%,transparent 44%)}.shome[data-inside=sides]::after{opacity:1}
/* Panels: the same glass everywhere, lines instead of boxes, words in plain letters. */
.hd .title,.nhead h2{font-weight:600}
.lbl,.rlab{font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--t2)}.rlab{margin:10px 0 0}
:is(.modal,.smenu,.sday).glass,.modal{background:var(--nx-glass);border:1px solid var(--nx-edge);box-shadow:0 24px 70px rgba(0,6,14,.55)}
.modal :is(.hd,.al,.live,.rw) .ib{background:none;border:0}.modal .hd .ib{width:44px;height:44px;margin-right:-10px}
.modal .body{gap:0;padding-top:2px}.modal .rlab{margin:16px 0 2px}.modal .rlab:first-child{margin-top:2px}
.modal .al:not(.alarm){padding:11px 0;border:0;border-radius:0;background:none}.modal .al:not(.alarm)+.al{border-top:1px solid rgba(191,225,255,.13)}
.al{gap:14px}.al b{font-size:15px;font-weight:600}.al small{font-size:13px;line-height:1.4}.al .ib{width:24px;height:24px;color:#9fd2ff}.al:is(.security,.house) .ib{color:var(--watch)}.al.alarm{margin:6px 0;border-radius:14px}
.al.new b::after{background:#7cc4ff}
.modal :is(.al,.rw,.houses) .pill{border:0;background:none;min-height:44px;padding:0 2px;font-size:15px;font-weight:600;color:#9fd2ff;text-decoration:none}
.modal .live{margin-top:14px;padding:16px 0 4px;border:0;border-top:1px solid rgba(191,225,255,.13);border-radius:0;background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;gap:14px}.modal .live b{font-size:15px;font-weight:600}.modal .live small{font-size:13px}.modal .live .ib{width:24px;height:24px;color:#9fd2ff!important}
.modal .btn{justify-content:flex-start;min-height:48px;padding:0;border:0;background:none;font-size:15px;color:#9fd2ff}
.modal .muted{font-size:15px}.modal .houses:not(.touched){display:grid;gap:0;justify-items:start;margin-top:4px}.modal .houses:not(.touched) .pill{font-weight:400}
.srch .inp{min-height:46px;border-radius:12px;border-color:rgba(191,225,255,.24);background:rgba(150,196,236,.1)}.srch .micb{background:none;color:#9fd2ff}
.smenu :is(a,button){font-size:15px}
/* A phone, a tablet. */
:host([layout=phone]) .shead{left:16px}:host([layout=phone]) .shome{background:linear-gradient(rgba(4,14,28,calc(.52*var(--veil))),rgba(4,14,28,calc(.52*var(--veil))) 72%,transparent) 0 0/100% 345px no-repeat}:host([layout=phone]) .hclock{font-size:44px;margin-left:-2px}:host([layout=phone]) .spulse{font-size:17px}
:host([layout=phone]) .stools{right:12px}:host([layout=phone]) .stool:not([data-show],[aria-expanded=true]) .txt{display:none}
:host([layout=phone]) .sbar .smode{font-size:13px}:host([layout=phone]) .sscenes>button:not(.first),:host([layout=phone]) .sscenes .tip{font-size:13px}
:host([layout=phone]) .stalk p{font-size:22px}:host([layout=phone]) .stalk .said{font-size:19px}
:host(:not([layout=desk])) .shade.light{background:linear-gradient(180deg,rgba(4,12,22,.72),rgba(4,12,22,.5) 22%,rgba(4,12,22,.12) 42%,transparent 60%,rgba(4,12,22,.72))}
/* At rest: the same hour, larger. */
.sclock{font-weight:300;letter-spacing:-.04em;font-variant-numeric:tabular-nums lining-nums}.sdate{text-transform:none}.sdate::first-letter{text-transform:uppercase}
.saver.house .sl{left:var(--edge-page);gap:4px;text-shadow:var(--ink)}.saver.house .sdate{font-size:clamp(17px,1.6vw,28px);margin:10px 0 12px}.saver.house .sw{gap:12px}.saver.house .sw b{font-size:15px;font-weight:600}.saver.house .sw small{font-size:13px;color:var(--t2)}
:host([layout=phone]) .saver.house .sl{left:16px}
/* A room with its settings open leaves the top of a phone to the signs alone. */
:host([layout=phone]) .shome:has(mp-nexus-room[unfolded]) .stool .txt{display:none}
/* On the resting screen the weather and the music share one margin for their words. */
.saver.house .sw>.mp-icon{margin:0 12px;flex:none}
/* A suggestion of the house: words under the summary, no line, no box; on a phone its two lines are enough, and a lying phone leaves it to the alerts. */
.shead{user-select:none;-webkit-user-select:none}.shead .live.glass{border:0;margin:0;padding:0;gap:12px;align-items:start}.shead .live .houses{margin-top:2px}.shead .live .pill{padding:8px 18px 8px 0}
:host([layout=phone]) .shead .live :is(b,.ib){display:none}
@media(max-height:619px){.shead .live.glass{display:none}}
/* On a lying phone the long sentence would cross the house: the hour and what to watch are enough. */
@media(max-height:480px) and (orientation:landscape){.spulse small:not(:has(button)){display:none}}
`;
