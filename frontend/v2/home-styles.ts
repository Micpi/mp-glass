import { css } from 'lit';

/** Spatial focus on a TV. Respect native input navigation and open dialogs. */
export function moveTVFocus(root: Element | DocumentFragment, event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
  const target = event.composedPath()[0];
  if (!(target instanceof HTMLElement) || target.closest('input,select,textarea,dialog,[contenteditable],[role=slider]')) return;
  const container = root.querySelector('.full, .sheet') ?? root.querySelector('.app');
  if (!container || !container.getClientRects().length) return;
  if (target !== document.body && !event.composedPath().includes(container)) return;
  const viewer = container.querySelector('mp-spatial-viewer')?.shadowRoot;
  if (viewer?.querySelector('dialog[open]')) return;
  const eligible = 'button:not(:disabled),a[href],[tabindex="0"]:not(canvas)';
  const items = [...container.querySelectorAll<HTMLElement>(eligible), ...viewer?.querySelectorAll<HTMLElement>(eligible) ?? []]
    .filter(el => el.offsetWidth && el.offsetHeight && getComputedStyle(el).visibility === 'visible' && !el.closest('[inert]'));
  const box = target.getBoundingClientRect();
  const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
  const sign = event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1;
  let next: HTMLElement | undefined, score = Infinity;
  const inside = items.includes(target);
  for (const el of items) {
    if (!inside) { next = el; break; }
    const rect = el.getBoundingClientRect();
    const x = rect.left - box.left + (rect.width - box.width) / 2;
    const y = rect.top - box.top + (rect.height - box.height) / 2;
    const distance = (vertical ? y : x) * sign;
    const cost = distance + Math.abs(vertical ? x : y) * 2.4;
    if (distance > 4 && cost < score) { next = el; score = cost; }
  }
  if (next) { event.preventDefault(); next.focus(); }
}

export const homeStyles = css`
  .app :is(.tgrid,.home-favorites){gap:var(--studio-gap,10px)}
  :host([custom-columns]:not([layout=phone])) .main .tgrid{grid-template-columns:repeat(auto-fill,minmax(min(100%,max(140px,calc((100% + var(--studio-gap)) / var(--studio-columns) - var(--studio-gap)))),1fr))}
  :host([density=compact]) .app .body{gap:8px}
  :host([density=compact]) .app .rw{min-height:44px}
  :host([card-style=compact]) .tl .tap{min-height:78px;padding:8px}
  :host([card-style=spacious]) .tl .tap{min-height:114px;padding:16px}
  :host([icon-style=orb]) .app :is(.tl .ti,.rw .ib){border-radius:50%}
  :host([icon-style=minimal]) .app :is(.tl .ti,.rw .ib){background:none;border-color:transparent;box-shadow:none}
  .room-strip{display:flex;gap:6px;max-width:100%;overflow:auto;scrollbar-width:thin;padding:3px 1px 5px}
  .room-strip .pill{min-height:40px}
  .inline-room{display:flex;flex-direction:column;gap:10px;border:1px solid var(--border);background:var(--mp-control-background);border-radius:var(--mp-radius);padding:12px}
  :host([layout=phone]) .inline-room>.hd,:host([layout=phone]) .inline-room>.body{padding:0;overflow:visible}
  .app[data-home=immersion] .plan3d.hero{min-height:340px}
  .app[data-home=immersion] .side .tgrid{grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr))}
  .home-favorites{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(156px,100%),1fr));gap:10px}
  .home-favorites .tl{min-width:0}
  .home-shelf{grid-area:fav;display:grid;gap:10px;min-width:0;padding:0 20px 16px}
  .home-shelf .home-favorites{display:flex;overflow:auto;scrollbar-width:thin;padding-bottom:3px}
  .home-shelf .tl{flex:1 0 max(155px,calc((100% - 30px) / 4))}
  .app[data-home=maison] .side{align-self:center;max-height:92%;margin-right:16px}
  :host([layout=desk]) .app[data-home=maison]{grid-template:"head head" 64px "main side" minmax(0,1fr) "fav fav" auto / minmax(0,2.25fr) minmax(350px,1fr)}
  :host([layout=rail]) .app[data-home=maison]{grid-template:"nav main side" minmax(0,1fr) "nav fav fav" auto / 92px minmax(0,1.9fr) minmax(325px,1fr)}
  :host(:is([layout=rail],[layout=desk])) .app[data-home=maison]::before{content:"";grid-area:main-start/main-start/fav-end/fav-end;border-radius:var(--mp-radius);background:linear-gradient(145deg,var(--mp-control-background),#0415275c);backdrop-filter:blur(6px);border:1px solid var(--border);pointer-events:none}
  :host(:is([layout=rail],[layout=desk])) .app[data-home=maison] .main{background:none;border:0;box-shadow:none;backdrop-filter:none}
  .home-shelf{position:relative}
  .app[data-home=maison] .plan3d.hero{min-height:300px}
  .app[data-home=maison][data-panel] .side{align-self:stretch;max-height:100%;margin-right:0}
  :host([layout=portrait]) .app[data-home=maison] .side{max-height:100%;margin:0;align-self:stretch}
  .app[data-home=activite]>.side>.body{padding-top:18px}
  .activity-player{min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
  .activity-player select{min-width:0;max-width:100%;background:#102e47;color:white;font:inherit;border:1px solid var(--border);border-radius:12px;padding:10px}
  .activity-player .player{display:grid;grid-template-columns:minmax(80px,36%) minmax(0,1fr);align-items:center}
  :host([layout=portrait]) .activity-player .player{grid-template-columns:minmax(80px,min(32%,124px)) minmax(0,1fr)}
  .activity-player .player>.cover{width:100%;grid-row:1;grid-column:1}
  .activity-player .player>.track{text-align:left;overflow-wrap:anywhere;grid-column:2;grid-row:1;min-width:0}
  .activity-player .player>:not(.cover,.track){grid-column:1/-1}
  .activity-player .track .serif{font-size:clamp(18px,2vw,26px)}
  .activity-player .player .vol,.activity-player .vol input{min-width:0}
  .activity-player .player-actions:empty{display:none}
  .app[data-home=activite][data-wide] .main{grid-column-end:-1}
  :host([layout=portrait]) .app[data-home=activite][data-wide] .main{grid-row-end:3}
  :host([layout=phone]) .activity-player{border-radius:var(--mp-radius);background:var(--mp-panel-background);padding:14px}
  :host([layout=phone]) .app[data-home=immersion] .plan3d.hero{min-height:278px}
  :host([layout=phone]) .app[data-home=maison] .home-favorites{grid-template-columns:repeat(2,minmax(0,1fr))}
  :host([layout=phone]) .app[data-home] .layers button{flex-direction:column;min-width:0;padding:5px 1px;min-height:46px}
  :host([layout=phone]) .app[data-home] .layers button span:last-child{max-width:100%;text-overflow:ellipsis;overflow:hidden}
  :host([tv-display]) .app[data-home] :is(button,a,[tabindex]):focus-visible{outline:3px solid #ffdc8c;outline-offset:-3px}
  :host([tv-display][layout=desk]) .app[data-home]{max-width:none;padding:2vh 2vw;gap:18px}
  @media(min-width:1500px){
    :host([tv-display][layout=desk]) .app[data-home] :is(.hd,.live,.rw,.layers,.stat,.room-strip,.sec,.tgrid,.home-favorites,.dhead nav){zoom:1.2}
    :host([tv-display][layout=desk]) .app[data-home] .hd .title{font-size:28px}
    :host([tv-display][layout=desk]) .app[data-home] .plan3d.hero{min-height:410px}
  }
`;
