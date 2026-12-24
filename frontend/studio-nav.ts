import { css, html, nothing } from 'lit';
import { tr } from './i18n';
import { mpIcon, type MPIconName } from './icons';
import type { MessageKey } from './locales';

export type StudioSection = 'overview' | 'spatial' | 'interface' | 'identity' | 'material' | 'background' | 'layout' | 'content' | 'navigation' | 'devices' | 'presence';
export type StudioDomain = 'overview' | 'home' | 'people' | 'screens' | 'look' | 'features';
/** Width the Studio really has, Home Assistant's sidebar deducted: a media query would count the sidebar in. */
export type StudioSize = 'phone' | 'tablet' | 'desktop';
export const studioSize = (width: number): StudioSize => width <= 760 ? 'phone' : width <= 1180 ? 'tablet' : 'desktop';

interface Domain { id: StudioDomain; label: MessageKey; short: MessageKey; hint: MessageKey; icon: MPIconName; sections: StudioSection[] }
/** One place per question: what the house is, who lives in it, where it shows, how it looks, what it offers. */
export const DOMAINS: Domain[] = [
  { id: 'overview', label: 'Vue d’ensemble', short: 'Résumé', hint: 'L’état de votre maison et l’accès à tous les réglages', icon: 'sparkle', sections: ['overview'] },
  { id: 'home', label: 'Maison', short: 'Maison', hint: 'Nom, pièces, équipements et plan', icon: 'home', sections: ['identity', 'devices', 'spatial'] },
  { id: 'people', label: 'Occupants', short: 'Occupants', hint: 'Personnes, appareils suivis et confidentialité', icon: 'user', sections: ['presence'] },
  { id: 'screens', label: 'Écrans', short: 'Écrans', hint: 'Version du dashboard et profil de chaque écran', icon: 'laptop', sections: ['interface'] },
  { id: 'look', label: 'Apparence', short: 'Apparence', hint: 'Couleurs, verre, fond et disposition', icon: 'palette', sections: ['material', 'background', 'layout'] },
  { id: 'features', label: 'Fonctionnalités', short: 'Fonctions', hint: 'Destinations, textes et éléments affichés', icon: 'grid', sections: ['navigation', 'content'] },
];
export const SECTIONS: Record<StudioSection, { label: MessageKey; icon: MPIconName }> = {
  overview: { label: 'Vue d’ensemble', icon: 'sparkle' }, identity: { label: 'Identité', icon: 'home' }, devices: { label: 'Équipements', icon: 'bulb' }, spatial: { label: 'Plan 3D', icon: 'plan' },
  presence: { label: 'Présence et localisation', icon: 'radar' }, interface: { label: 'Interface', icon: 'laptop' }, material: { label: 'Style & matière', icon: 'palette' },
  background: { label: 'Arrière-plan', icon: 'layers' }, layout: { label: 'Disposition', icon: 'tune' }, navigation: { label: 'Navigation', icon: 'rooms' }, content: { label: 'Contenu', icon: 'info' },
};
export const isSection = (value: string | null): value is StudioSection => !!value && Object.hasOwn(SECTIONS, value);
export const domainOf = (section: StudioSection) => DOMAINS.find(d => d.sections.includes(section))!;

/** What the search finds, under the exact words each section shows. The first word group of a section is always drawn. */
export const SETTINGS: Partial<Record<StudioSection, MessageKey[]>> = {
  identity: ['Nom de la maison', 'Monogramme du logo', 'Accroche courte'],
  devices: ['Analyser l’installation', 'Sans pièce'],
  presence: ['Afficher la présence Bluetooth sur le plan', 'Animer les déplacements', 'Noms sur les marqueurs', 'Photos des personnes', 'Regroupement', 'Appareil qui situe la personne en priorité', 'Distance estimée du récepteur', 'Attente avant un changement de pièce', 'Taille des marqueurs', 'Opacité des marqueurs', 'Types d’appareils', 'Confidentialité', 'Mode invité : tout anonymiser', 'Afficher les identités', 'Comptes qui voient la présence'],
  interface: ['MP Nexus v2 (aperçu)', 'MP Nexus v1'],
  material: ['Accent principal', 'Accent chaleureux', 'Teinte du verre', 'Typographie', 'Transparence du verre', 'Flou du verre', 'Force des bordures', 'Profondeur des ombres', 'Arrondis'],
  background: ['Bibliothèque MP Nexus', 'Photos importées', 'Importer une photo', 'Ou un chemin Home Assistant', 'Position', 'Assombrissement', 'Flou photographique', 'Saturation'],
  layout: ['Densité', 'Style des cartes', 'Style des icônes', 'Colonnes sur grand écran', 'Espacement', 'Largeur maximale', 'Hauteur du bandeau', 'Détails des cartes', 'Curseurs de luminosité'],
  navigation: ['Afficher les libellés', 'Accueil', 'Lumières', 'Pièces'],
  content: ['Sous-titre', 'Citation', 'Titre de la section', 'Description de la section', 'Grand bandeau d’accueil', 'Horloge', 'Signature en bas de page', 'Bouton Info', 'Effets animés'],
};
/** Settings that exist only with MP Nexus v2. */
const V2_SETTINGS: MessageKey[] = ['Style de l’accueil', 'Profils des écrans'];

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().replaceAll('’', '\'').trim();
export interface SettingMatch { section: StudioSection; label?: string }
/** Sections and settings whose words hold every word typed, accents and case aside, in the language shown. */
export function findSettings(query: string, v2: boolean): SettingMatch[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const holds = (text: string) => words.every(word => plain(text).includes(word));
  return DOMAINS.flatMap(d => d.sections).filter(s => s !== 'overview').flatMap(section => {
    const settings = [...(SETTINGS[section] ?? []), ...(section === 'interface' && v2 ? V2_SETTINGS : [])].map(label => tr(label));
    return [...(holds(tr(SECTIONS[section].label)) ? [{ section }] : []), ...settings.filter(holds).map(label => ({ section, label }))];
  });
}

/** Brings the setting a search named into view and gives it the focus. */
export function revealSetting(panel: Element, label: string) {
  const named = [...panel.querySelectorAll<HTMLElement>('label,h3,button,strong,.range-head,.stats p')]
    .find(e => e.textContent!.trim().startsWith(label) || e.querySelector(':scope>input')?.getAttribute('aria-label') === label);
  if (!named) return false;
  const control = named.matches('button') ? named : named.matches('label') ? named.querySelector<HTMLElement>('input,select') : null;
  named.scrollIntoView({ block: 'center' });
  if (control) control.focus({ preventScroll: true }); else { named.tabIndex = -1; named.focus({ preventScroll: true }); }
  named.classList.add('found');
  setTimeout(() => named.classList.remove('found'), 2200);
  return true;
}

interface NavOptions { active: StudioSection; query: string; v2: boolean; size: StudioSize; badge: number; search: (query: string) => void; go: (section: StudioSection, setting?: string) => void }

const badge = (section: StudioSection, count: number) => section === 'devices' && count ? html`<span class="badge">${count}</span>` : nothing;

export function settingSearch({ query, v2, search, go }: NavOptions) {
  const found = findSettings(query, v2);
  return html`<div class="find" role="search">
    <label>${mpIcon('search', 16)}<input type="search" aria-label=${tr('Rechercher un réglage')} placeholder=${tr('Rechercher un réglage')} .value=${query}
      @input=${(e: Event) => search((e.target as HTMLInputElement).value)}
      @keydown=${(e: KeyboardEvent) => { if (e.key === 'Escape') search(''); else if (e.key === 'Enter' && found[0]) go(found[0].section, found[0].label); }}></label>
    ${query.trim() ? html`<div class="found-list" role="group" aria-label=${tr('Réglages trouvés')}>${found.map(({ section, label }) => html`<button @click=${() => go(section, label)}><span>${label ?? tr(SECTIONS[section].label)}</span><small>${tr(domainOf(section).label)} · ${tr(SECTIONS[section].label)}</small></button>`)}
      ${found.length ? nothing : html`<p role="status">${tr('Aucun réglage ne correspond.')}</p>`}</div>` : nothing}
  </div>`;
}

/** Desktop: every section under its domain. Tablet and phone: the domains, then the sections of the one open. */
export function studioRail(options: NavOptions) {
  const { active, size, query, go } = options, current = domainOf(active), desktop = size === 'desktop';
  const section = (id: StudioSection) => html`<button class=${active === id ? 'active' : ''} aria-current=${active === id ? 'page' : nothing} @click=${() => go(id)}>${mpIcon(SECTIONS[id].icon, 18)}<span>${tr(SECTIONS[id].label)}</span>${badge(id, options.badge)}</button>`;
  if (desktop) return html`<nav class="rail" aria-label=${tr('Réglages du Studio')}>${settingSearch(options)}
    ${query.trim() ? nothing : DOMAINS.map(d => html`<div class="domain" data-domain=${d.id}>${d.id === 'overview' ? nothing : html`<small>${tr(d.label)}</small>`}${d.sections.map(section)}</div>`)}</nav>`;
  return html`<nav class="rail" aria-label=${tr('Réglages du Studio')}>
    ${current.sections.length > 1 ? html`<div class="subs">${current.sections.map(section)}</div>` : nothing}
    <div class="domains">${DOMAINS.map(d => html`<button class=${d === current ? 'active' : ''} aria-label=${tr(d.label)} aria-current=${d === current ? 'true' : nothing} @click=${() => go(d.sections[0]!)}>
      ${mpIcon(d.icon, 20)}<span>${tr(size === 'phone' ? d.short : d.label)}</span>${d.sections.includes('devices') && options.badge ? html`<i class="dot"></i>` : nothing}</button>`)}</div></nav>`;
}

/** The five domains, each with its state in one line. */
export function domainCards(states: Partial<Record<StudioDomain, { text: string; todo?: StudioSection }>>, go: (section: StudioSection) => void) {
  return html`<div class="domain-cards">${DOMAINS.filter(d => d.id !== 'overview').map(d => {
    const state = states[d.id];
    return html`<button class="domain-card" data-domain=${d.id} @click=${() => go(state?.todo ?? d.sections[0]!)}><span class="panel-icon">${mpIcon(d.icon, 21)}</span>
      <span class="copy"><strong>${tr(d.label)}</strong><small>${tr(d.hint)}</small>${state ? html`<em class=${state.todo ? 'todo' : ''}>${state.text}</em>` : nothing}</span></button>`;
  })}</div>`;
}

/** Sizes follow the `size` attribute of the Studio, measured on the element. */
export const studioNavStyles = css`
  .rail{display:grid;gap:4px}.rail .domain{display:grid;gap:2px}.rail small{padding:10px 10px 4px}
  .find{display:grid;gap:8px;min-width:0}.find label{position:relative;display:block;margin:0}.find label>.mp-icon{position:absolute;left:13px;top:50%;transform:translateY(-50%);pointer-events:none;color:var(--mp-text-secondary)}
  .find input[type=search]{padding-left:38px;min-height:44px;font-size:14px}.found-list{display:grid;gap:4px}
  .found-list button,.rail .found-list button{display:grid;gap:2px;justify-items:start;text-align:left;padding:9px 12px!important;height:auto}.found-list button small,.rail .found-list button small{display:block;padding:0;font-size:11px;letter-spacing:0;text-transform:none;color:var(--mp-text-secondary)}
  .found-list p{padding:10px 12px;font-size:13px}
  .found{outline:2px solid var(--mp-accent);outline-offset:5px;border-radius:8px}
  .domain-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px;margin-top:18px}
  .domain-card{display:flex;align-items:flex-start;gap:13px;padding:16px!important;text-align:left;white-space:normal}
  .domain-card .panel-icon{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:color-mix(in srgb,var(--mp-accent) 15%,transparent);color:var(--mp-accent)}
  .domain-card .copy{display:grid;gap:5px;min-width:0}.domain-card strong{font:20px/1.15 Georgia,serif;font-weight:400}.domain-card small{font-size:12px;line-height:1.45}
  .domain-card em{font-style:normal;font-size:12px;font-weight:650;color:var(--mp-accent);overflow-wrap:anywhere}.domain-card em.todo{color:var(--mp-warning)}
  .everything{margin-top:26px}.everything>strong{font:20px Georgia,serif;font-weight:400}.everything .domain-cards{margin-top:12px;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))}
  .everything .domain-card{align-items:center;padding:10px 12px!important}.everything .domain-card :is(small,em){display:none}.everything .domain-card strong{font:inherit}.everything .panel-icon{width:34px;height:34px}

  .topbar{min-width:0}.topbrand{min-width:0;flex:1 1 auto}.topbrand>div{min-width:0}.top-actions{flex:none}
  .states{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:6px}.topbrand .states p{margin:0}.states .dirty{min-height:24px;padding:0 9px;font-size:11px;border-radius:99px;white-space:nowrap}
  .top-actions .square{width:44px;padding:0;justify-content:center}
  .more{position:relative;margin:0}.more summary{display:grid;place-items:center;width:44px;height:44px;min-height:44px;list-style:none;border:1px solid var(--mp-glass-border);border-radius:calc(var(--mp-radius,22px) * 13 / 22)}.more summary::-webkit-details-marker{display:none}.more summary:focus-visible{outline:3px solid var(--mp-accent);outline-offset:3px}
  .more-menu{position:absolute;right:0;top:calc(100% + 10px);z-index:40;display:grid;gap:8px;width:max-content;min-width:230px;max-width:min(320px,calc(100vw - 40px));padding:12px;border-radius:calc(var(--mp-radius,22px) * 18 / 22);background:#0b2034;border:1px solid var(--mp-glass-border);box-shadow:0 24px 60px #000a;color:#eaf6ff}
  .more-menu>*,.top-actions .more-menu :is(a,button){width:100%;justify-content:flex-start}.more-menu .iface{justify-content:space-between}.top-actions .more-menu .iface button{width:auto;min-height:36px}
  .peek{display:none}

  .studio{grid-template-columns:236px minmax(340px,.82fr) minmax(400px,1.18fr)}.studio.wide{grid-template-columns:236px minmax(0,1fr)}
  .rail,.preview{top:calc(var(--studio-bar,92px) + 14px)}:host([size=desktop]) .rail{max-height:calc(100dvh - var(--studio-bar,92px) - 28px);overflow-y:auto;scrollbar-width:thin}
  .rail button{min-height:42px!important;font-size:14px}

  :host(:is([size=tablet],[size=phone])) .studio{grid-template-columns:minmax(0,1fr)}
  :host(:is([size=tablet],[size=phone])) .topbar{flex-direction:row;align-items:center}
  :host(:is([size=tablet],[size=phone])) .rail{padding:8px;z-index:15;gap:8px;background:color-mix(in srgb,#081a2b 90%,transparent)}
  :host(:is([size=tablet],[size=phone])) :is(.domains,.subs){display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}
  :host(:is([size=tablet],[size=phone])) .rail button{position:relative;min-width:0;justify-content:center;padding:0 8px!important;font-size:13px}
  :host(:is([size=tablet],[size=phone])) .rail button span:not(.badge){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  :host(:is([size=tablet],[size=phone])) .rail .badge{margin-left:0}
  .rail .dot{position:absolute;top:7px;right:9px;width:8px;height:8px;border-radius:50%;background:var(--mp-warning)}
  :host(:is([size=tablet],[size=phone])) .peek{display:flex;align-items:center;justify-content:center;gap:9px;width:100%}
  :host(:is([size=tablet],[size=phone])) .preview{grid-column:auto;position:sticky;top:calc(var(--studio-bar,92px) + 10px);z-index:12;min-height:0;height:min(42dvh,440px)}
  :host(:is([size=tablet],[size=phone])) :is(.hp-plan,.hp-panels[data-preview=maison] .hp-plan,.hp-presence){height:calc(min(42dvh,440px) - 92px)}:host(:is([size=tablet],[size=phone])) .hp-shelf{display:none}
  @media(max-height:560px){:host(:is([size=tablet],[size=phone])) .preview{position:relative;top:0;height:300px}}
  :host([size=tablet]) .rail{position:relative;top:0}:host([size=tablet]) .domains{order:-1}:host([size=tablet]) .domains button{flex-direction:column;gap:5px;min-height:62px!important;font-size:12px}
  :host([size=tablet]) .label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}:host([size=tablet]) .top-actions .labelled{width:44px;padding:0;justify-content:center}
  :host([size=tablet]) .more-menu .label{position:static;width:auto;height:auto;clip-path:none}

  :host([size=phone]){padding:10px 10px 0}
  :host([size=phone]) .topbar{position:sticky;top:0;display:flex;flex-wrap:wrap;gap:8px 10px;padding:10px 12px;margin-bottom:10px}
  :host([size=phone]) :is(.topbrand,.topbrand>div){display:contents}:host([size=phone]) .topbrand h1{flex:1 1 auto}:host([size=phone]) .top-actions{order:1}:host([size=phone]) .topbrand .states{order:2;flex:1 0 100%}:host([size=phone]) .deploy{display:flex;align-items:center;gap:7px;min-height:40px;margin-left:auto;padding:0 12px;font-size:13px}:host([size=phone]) .topbrand .logo,:host([size=phone]) .topbrand h1 span,:host([size=phone]) .topbrand p{display:none}:host([size=phone]) .topbrand h1{font-size:22px}
  :host([size=phone]) .topbrand .states{margin-top:0}:host([size=phone]) .states .dirty{min-height:20px;padding:0 7px;font-size:10px}
  :host([size=phone]) .more{position:static}:host([size=phone]) .more-menu{right:12px;top:calc(100% + 6px)}:host([size=phone]) .top-actions{margin:0;gap:6px;flex-wrap:nowrap}:host([size=phone]) .top-actions .primary{padding:0 10px;font-size:14px}
  :host([size=phone]) .studio{gap:10px;min-height:calc(100dvh - var(--studio-bar,92px) - 20px);grid-template-rows:auto auto 1fr auto}
  :host([size=phone]) .studio.guide{padding-bottom:10px;grid-template-rows:none}
  :host([size=phone]) .rail{order:9;grid-row:4;position:sticky;top:auto;bottom:0;padding:6px 6px calc(6px + env(safe-area-inset-bottom));border-radius:20px 20px 0 0;display:grid;overflow:visible;gap:6px}
  :host([size=phone]) .rail button{min-width:0}
  :host([size=phone]) .domains{gap:0}:host([size=phone]) .domains button{flex-direction:column;gap:3px;min-height:52px!important;padding:0 2px!important;font-size:10px}:host([size=phone]) .domains button span{max-width:100%}
  :host([size=phone]) .subs button{font-size:12px;gap:6px;min-height:40px!important}:host([size=phone]) .subs .mp-icon,:host([size=phone]) .subs .badge{display:none!important}
  :host([size=phone]) .form-panel{min-height:0;scroll-margin-top:var(--studio-bar,92px);grid-row:3}:host([size=phone]) .studio.guide .form-panel{grid-row:auto}
  :host([size=phone]) .steps{grid-template-columns:repeat(3,minmax(0,1fr))}:host([size=phone]) .steps button{padding:0 8px!important;gap:6px;justify-content:center;font-size:13px}:host([size=phone]) .steps button>.mp-icon{display:none!important}
  :host([size=phone]) .save-note{left:12px;right:12px;bottom:130px}
`;
