import { css, html, nothing } from 'lit';
import { HOME_STYLES, type HomeLayout, type HomeStyle, type ScreenProfiles } from '../shared/models';
import type { SpatialPlan } from '../shared/spatial';
import { tr } from './i18n';
import { mpIcon } from './icons';
import { resolveLayout, type HomeScreen } from './home-layout';

const labels = {
  original: ['Original', 'Par défaut · Plan et aperçu du moment', 'home'],
  maison: ['Maison', 'Grand plan et favoris', 'layers'],
  immersion: ['Immersion', 'Une pièce et ses commandes', 'sofa'],
  activite: ['Activité', 'Plan et lecteur repliable', 'music'],
} as const;

export const layoutName = (style: HomeStyle) => tr(labels[style][0]);
export const layoutNote = (style: HomeStyle) => tr(labels[style][1]);

/** What a style leaves to choose: the room it opens on, and the use with a remote control. */
export function layoutOptions(layout: HomeLayout, plan: SpatialPlan | undefined, change: (next: HomeLayout) => void) {
  const floors = plan?.enabled ? plan.floors : [];
  const exists = floors.some(f => f.rooms.some(r => r.id === layout.roomId));
  return html`${layout.style === 'immersion' && floors.length ? html`<label>${tr('Pièce au démarrage')}
    <select @change=${(e: Event) => change({ ...layout, roomId: (e.target as HTMLSelectElement).value || undefined })}>
      <option value="" .selected=${!exists}>${tr('Pièce de cet écran ou première pièce équipée')}</option>
      ${floors.map(f => html`<optgroup label=${f.name}>${f.rooms.map(r => html`<option value=${r.id} .selected=${layout.roomId === r.id}>${r.name}</option>`)}</optgroup>`)}
    </select></label>` : nothing}
    <label class="hs-tv switch"><input type="checkbox" .checked=${!!layout.tv} @change=${(e: Event) => change({ ...layout, tv: (e.target as HTMLInputElement).checked })}><span>${tr('Affichage TV et navigation par flèches')}</span></label>`;
}

/** Selecting a local style detaches this browser, never edits the shared profile. */
export function screenPicker(screen: HomeScreen, profiles: ScreenProfiles, plan?: SpatialPlan) {
  const layout = resolveLayout(screen.choice, profiles), linked = screen.choice.profile;
  const local = (value: HomeLayout) => screen.set({ style: value.style, roomId: value.roomId, tv: value.tv });
  return html`<section class="hs-picker">
    <strong>${tr('Style de l’accueil')}</strong>
    <small>${tr('Sur ce navigateur uniquement. Le choix reste le même après rotation.')}</small>
    ${Object.keys(profiles).length || linked ? html`<label>${tr('Profil de cet écran')}
      <select @change=${(e: Event) => { const id = (e.target as HTMLSelectElement).value; if (id) screen.set({ profile: id, style: 'original' }); else local(layout); }}>
        <option value="" .selected=${!linked}>${tr('Réglage local')}</option>
        ${linked && !profiles[linked] ? html`<option disabled selected>${tr('Profil supprimé. Original est utilisé.')}</option>` : nothing}
        ${Object.entries(profiles).map(([id, p]) => html`<option value=${id} .selected=${linked === id}>${p.name} · ${layoutName(p.style)}</option>`)}
      </select>
    </label>` : nothing}
    <div class="hs-grid" role="group" aria-label=${tr('Style de l’accueil')}>
      ${HOME_STYLES.map(style => html`<button type="button" data-style=${style} aria-label=${layoutName(style)} aria-pressed=${layout.style === style}
        ?disabled=${!!linked && !!profiles[linked]} @click=${() => local({ ...layout, style })}>
        <span>${mpIcon(labels[style][2], 19)}${layoutName(style)}${layout.style === style ? mpIcon('check', 16) : nothing}</span>
        <small>${tr(labels[style][1])}</small></button>`)}
    </div>
    ${linked && profiles[linked] ? nothing : layoutOptions(layout, plan, local)}
    ${screen.temporary ? html`<small role="alert">${tr('Choix temporaire. Stockage local indisponible.')}</small>` : nothing}
  </section>`;
}

export const pickerStyles = css`
  .hs-picker,.hs-picker label{display:grid;min-width:0;gap:10px}
  .hs-picker{margin:16px 0;flex:none;color:inherit;text-align:left}
  .hs-picker small{display:block;color:var(--t2,#bccfe2);font-size:13px;line-height:1.45;white-space:normal}
  .hs-picker input:not([type=checkbox]),.hs-picker select{box-sizing:border-box;width:100%;max-width:100%;min-width:0;padding:9px 10px;min-height:42px;border-radius:12px;border:1px solid #93b7d951;background:#10293f;color:white;font:inherit;text-overflow:ellipsis}
  .hs-picker label{font-size:13px;gap:6px;grid-template-columns:minmax(0,1fr)}
  .hs-picker label.hs-tv{display:flex;align-items:center;gap:9px;min-height:42px}
  .hs-picker input[type=checkbox]{width:19px;height:19px;margin:0;accent-color:var(--mp-accent)}
  .hs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,142px),1fr));gap:8px}
  .hs-picker button{color:inherit;background:#183c5b88;border:1px solid #a6cfff40;min-height:42px;border-radius:14px;cursor:pointer;font:inherit}
  .hs-picker .hs-grid button{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;white-space:normal;gap:7px;text-align:left;padding:12px 10px}
  .hs-grid button>span{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:650;flex-wrap:wrap}
  .hs-picker .hs-grid button[aria-pressed=true]{border-color:var(--mp-accent);background:color-mix(in srgb,var(--mp-accent) 24%,transparent)}
  .hs-picker .hs-grid button:disabled{opacity:.82;cursor:default}
  .hs-picker button:focus-visible{outline:2px solid var(--mp-accent);outline-offset:1px}
`;
