import { html, nothing, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { HOME_STYLES, type HomeLayout, type InterfaceConfig, type InterfaceVersion, type ScreenProfiles } from '../shared/models';
import type { PresenceMode, ScreenPresence } from '../shared/presence';
import type { SpatialPlan } from '../shared/spatial';
import { resolveLayout, type HomeScreen } from './home-layout';
import { layoutNote, layoutName, layoutOptions } from './home-picker';
import { tr } from './i18n';
import { range, toggle, valueOf } from './studio-controls';

/** The line of this browser among the named screens. */
export const HERE = 'here';
const MAX_SCREENS = 100;

interface Page {
  version: InterfaceVersion; screens: ScreenProfiles; screen: HomeScreen; plan?: SpatialPlan;
  /** The size of the markers in the house, that a screen starts from. */
  houseSize: number;
  open: string; show: (id: string) => void;
  change: (next: Partial<InterfaceConfig>, key?: string) => void;
  choose: (version: InterfaceVersion) => void;
}

/** What the preview shows: the screen that is open, else this one. */
export const shownLayout = (open: string, screen: HomeScreen, screens: ScreenProfiles): HomeLayout => screens[open] ?? resolveLayout(screen.choice, screens);

/** The screens of the house, one line each; the one that is open stands beside in the real Nexus. */
export function screensPage(page: Page): TemplateResult {
  const { version, screens, screen, plan, open, show } = page, v2 = version === 2, linked = screen.choice.profile;
  const here = resolveLayout(screen.choice, screens), local = (v: HomeLayout) => screen.set({ style: v.style, roomId: v.roomId, tv: v.tv });
  const update = (next: ScreenProfiles, key?: string) => page.change({ screens: Object.keys(next).length ? next : undefined }, key);
  const styles = (layout: HomeLayout, set: (v: HomeLayout) => void) => html`<div class="pick-words"><div class="words" role="group" aria-label=${tr('Style de l’accueil')}>${HOME_STYLES.map(style => html`<button data-style=${style} aria-pressed=${layout.style === style} @click=${() => set({ ...layout, style })}>${layoutName(style)}</button>`)}</div><small>${layoutNote(layout.style)}</small></div>
    ${layoutOptions(layout, plan, set)}`;
  const fold = (id: string, name: string, note: string, layout: HomeLayout, body: () => TemplateResult) => html`<details class="fold" data-profile=${id} .open=${open === id} @toggle=${(e: Event) => { const now = (e.currentTarget as HTMLDetailsElement).open; if (now !== (open === id)) show(now ? id : ''); }}>
    <summary><span>${name}${note ? html`<small>${note}</small>` : nothing}</span><b>${layoutName(layout.style)}</b></summary>${open === id ? html`<div class="controls">${body()}</div>` : nothing}</details>`;
  const room = (l: HomeLayout) => l.style === 'immersion' ? plan?.floors.flatMap(f => f.rooms).find(r => r.id === l.roomId)?.name ?? '' : '';
  const add = (e: Event) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement, name = String(new FormData(form).get('name') ?? '').trim();
    if (!name) return;
    const id = 'screen_' + Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('_');
    update({ ...screens, [id]: { name, style: 'original' } }); show(id); form.reset();
  };
  const profile = (id: string) => {
    const p = screens[id]!, { presence: own = {}, ...rest } = p, set = (next: HomeLayout) => update({ ...screens, [id]: { ...next, name: p.name } });
    const presence = (patch: Partial<ScreenPresence>, key?: string) => {
      const next = Object.fromEntries(Object.entries({ ...own, ...patch }).filter(([, v]) => v !== undefined)) as ScreenPresence;
      update({ ...screens, [id]: Object.keys(next).length ? { ...rest, presence: next } : rest }, key && `presence:${id}:${key}`);
    };
    const { name } = p, mode = own.mode ?? '';
    return html`<label>${tr('Nom de l’écran')}<input maxlength="80" .value=${name} @change=${(e: Event) => { const field = e.target as HTMLInputElement, next = field.value.trim(); field.value = next || name; if (next && next !== name) update({ ...screens, [id]: { ...p, name: next } }, id); }}></label>
      ${styles(p, set)}
      <h3>${tr('Personnes')}</h3>
      ${toggle(tr('Présence sur {name}', { name }), own.show !== false, on => presence({ show: on ? undefined : false }), tr('Montrer les personnes'))}
      ${own.show === false ? nothing : html`${toggle(tr('Identités sur {name}', { name }), own.identities !== false, on => presence({ identities: on ? undefined : false }), tr('Afficher les identités'))}
        <label>${tr('Regroupement')}<select aria-label=${tr('Regroupement sur {name}', { name })} @change=${(e: Event) => presence({ mode: (valueOf(e) || undefined) as PresenceMode | undefined })}>${([['', tr('Comme la maison')], ['devices', tr('Par appareil')], ['people', tr('Par personne')]] as const).map(([v, text]) => html`<option value=${v} .selected=${v === mode}>${text}</option>`)}</select></label>
        ${range(tr('Taille des marqueurs'), 80, 160, Math.round((own.size ?? page.houseSize) * 100), ' %', v => presence({ size: v / 100 }, 'size'), tr('Taille sur {name}', { name }))}
        ${own.size === undefined ? nothing : html`<button @click=${() => presence({ size: undefined })}>${tr('Taille de la maison')}</button>`}`}
      <p class="hint">${tr('Un écran peut masquer davantage que la maison, jamais révéler ce qu’elle masque.')}</p>
      <div class="words">${linked === id ? html`<span class="mark">${tr('C’est l’écran que vous regardez')}</span>` : html`<button @click=${() => { screen.set({ style: 'original', profile: id }); }}>${tr('Utiliser sur cet écran')}</button>`}
        <button class="drop" @click=${() => { const next = { ...screens }; delete next[id]; update(next); show(''); }}>${tr('Retirer cet écran')}</button></div>`;
  };
  const choice = (v: InterfaceVersion, title: string, text: string) => html`<button class=${`iface-choice ${version === v ? 'selected' : ''}`} aria-pressed=${version === v} @click=${() => page.choose(v)}><strong>${title}</strong><span>${text}</span></button>`;
  return html`<div class="panel-head"><h2>${tr('Écrans')}</h2><p>${tr('Chaque écran a son accueil. Touchez-en un pour le voir et le régler.')}</p></div>
    ${v2 ? html`<div class="folds">
      ${fold(HERE, tr('Cet écran'), linked && screens[linked] ? screens[linked].name : room(here), here, () => html`
        ${Object.keys(screens).length || linked ? html`<label>${tr('Profil de cet écran')}<select @change=${(e: Event) => { const id = valueOf(e); if (id) screen.set({ profile: id, style: 'original' }); else local(here); }}>
          <option value="" .selected=${!linked}>${tr('Réglage local')}</option>
          ${linked && !screens[linked] ? html`<option disabled selected>${tr('Profil supprimé. Original est utilisé.')}</option>` : nothing}
          ${Object.entries(screens).map(([id, p]) => html`<option value=${id} .selected=${linked === id}>${p.name}</option>`)}</select></label>` : nothing}
        ${linked && screens[linked] ? html`<button @click=${() => show(linked)}>${tr('Régler {name}', { name: screens[linked].name })}</button>` : html`${styles(here, local)}<p class="hint">${tr('Sur ce navigateur uniquement. Le choix reste le même après rotation.')}</p>`}
        ${screen.temporary ? html`<small role="alert">${tr('Choix temporaire. Stockage local indisponible.')}</small>` : nothing}`)}
      ${repeat(Object.entries(screens), ([id]) => id, ([id, p]) => fold(id, p.name, [linked === id ? tr('Cet écran') : '', room(p), p.tv ? 'TV' : ''].filter(Boolean).join(' · '), p, () => profile(id)))}</div>
      ${Object.keys(screens).length < MAX_SCREENS ? html`<form class="add" @submit=${add}><input required maxlength="80" name="name" aria-label=${tr('Nom de l’écran')} placeholder=${tr('Tablette du salon, télé…')}><button type="submit">${tr('Ajouter un écran')}</button></form>` : nothing}
      <p class="hint">${tr('Enregistrez, puis ouvrez cette page sur l’appareil et touchez « Utiliser sur cet écran ». Ensuite, tout changement fait ici lui arrive aussitôt.')}</p>` : nothing}
    <h3>${tr('Interface')}</h3><div class="iface-choices">${choice(2, tr('Nouveau Nexus'), tr('Le plan 3D au centre et cinq onglets, pensés pour l’iPhone, la tablette et l’ordinateur.'))}${choice(1, tr('Première interface'), tr('L’interface d’origine : en-tête, bandeau et cartes.'))}</div>
    <p class="hint">${tr('La nouvelle interface s’affiche dès l’enregistrement. Vos réglages, votre plan et vos équipements sont communs aux deux versions.')}</p>`;
}
