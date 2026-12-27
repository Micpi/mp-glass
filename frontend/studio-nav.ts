import { html, nothing } from 'lit';
import { tr } from './i18n';
import { mpIcon } from './icons';
import type { MessageKey } from './locales';

export type StudioSection = 'overview' | 'spatial' | 'interface' | 'identity' | 'material' | 'background' | 'hologram' | 'layout' | 'content' | 'navigation' | 'devices' | 'presence' | 'proposals';
export type StudioDomain = 'home' | 'plan' | 'look' | 'screens' | 'people';
/** Width the Studio really has, Home Assistant's sidebar deducted: a media query would count the sidebar in. */
export type StudioSize = 'phone' | 'tablet' | 'desktop';
export const studioSize = (width: number): StudioSize => width <= 760 ? 'phone' : width <= 1180 ? 'tablet' : 'desktop';

interface Domain { id: StudioDomain; label: MessageKey; sections: StudioSection[] }
/** One place per question: what the house is, its plan, how it looks, what each screen shows, who lives in it. */
export const DOMAINS: Domain[] = [
  { id: 'home', label: 'Maison', sections: ['overview', 'identity', 'devices', 'proposals'] },
  { id: 'plan', label: 'Plan 3D', sections: ['spatial'] },
  { id: 'look', label: 'Apparence', sections: ['material', 'background', 'hologram', 'layout'] },
  { id: 'screens', label: 'Écrans', sections: ['interface', 'navigation', 'content'] },
  { id: 'people', label: 'Personnes', sections: ['presence'] },
];
/** The name of a section where it is found, and the word that opens it inside its domain. */
export const SECTIONS: Record<StudioSection, { label: MessageKey; short: MessageKey }> = {
  overview: { label: 'Vue d’ensemble', short: 'Résumé' }, proposals: { label: 'Propositions', short: 'Propositions' }, identity: { label: 'Identité', short: 'Identité' }, devices: { label: 'Équipements', short: 'Équipements' }, spatial: { label: 'Plan 3D', short: 'Plan 3D' },
  presence: { label: 'Présence et localisation', short: 'Personnes' }, interface: { label: 'Interface', short: 'Interface' }, material: { label: 'Style et matière', short: 'Style' },
  background: { label: 'Arrière-plan', short: 'Photo' }, hologram: { label: 'Maison 3D', short: 'Maison 3D' }, layout: { label: 'Disposition', short: 'Pages' }, navigation: { label: 'Navigation', short: 'Menu' }, content: { label: 'Contenu de l’accueil', short: 'Accueil' },
};
export const isSection = (value: string | null): value is StudioSection => !!value && Object.hasOwn(SECTIONS, value);
export const domainOf = (section: StudioSection) => DOMAINS.find(d => d.sections.includes(section))!;

/** What the search finds, under the exact words each section shows. The first word group of a section is always drawn. */
export const SETTINGS: Partial<Record<StudioSection, MessageKey[]>> = {
  identity: ['Nom de la maison', 'Monogramme du logo'],
  devices: ['Analyser l’installation', 'Sans pièce'],
  presence: ['Afficher la présence Bluetooth sur le plan', 'Animer les déplacements', 'Noms sur les marqueurs', 'Photos des personnes', 'Regroupement', 'Appareil qui situe la personne en priorité', 'Distance estimée du récepteur', 'Attente avant un changement de pièce', 'Taille des marqueurs', 'Opacité des marqueurs', 'Types d’appareils', 'Confidentialité', 'Mode invité : tout anonymiser', 'Afficher les identités', 'Comptes qui voient la présence'],
  interface: ['MP Nexus v2 (aperçu)', 'MP Nexus v1'],
  material: ['Ambiances', 'Accent principal', 'Assortir au fond', 'Transparence du verre', 'Flou du verre', 'Arrondis', 'Force des bordures', 'Profondeur des ombres', 'Teinte du verre', 'Accent chaleureux', 'Effets animés'],
  background: ['Bibliothèque MP Nexus', 'Photos importées', 'Importer une photo', 'Ou un chemin Home Assistant', 'Position', 'Assombrissement', 'Flou photographique', 'Saturation'],
  hologram: ['Maison en hologramme', 'Intensité des halos', 'Couleurs du plan 3D', 'Calques du plan', 'Climat', 'Ouvrants', 'Audio-vidéo', 'Buanderie'],
  layout: ['Densité', 'Style des cartes', 'Style des icônes', 'Colonnes sur grand écran', 'Espacement', 'Largeur maximale', 'Détails des cartes', 'Curseurs de luminosité'],
  navigation: ['Afficher les libellés', 'Accueil', 'Lumières', 'Pièces'],
  content: ['Horloge', 'Signature en bas de page', 'Bouton Info', 'Accroche courte', 'Sous-titre', 'Citation', 'Titre de la section', 'Description de la section'],
};
/** Settings that exist with one interface only. */
const V2_SETTINGS: Partial<Record<StudioSection, MessageKey[]>> = { interface: ['Style de l’accueil', 'Profils des écrans'], content: ['Résumé de la maison', 'Scènes', 'Textes d’accueil'], background: ['Moment de la journée'] };
const V1_SETTINGS: Partial<Record<StudioSection, MessageKey[]>> = { material: ['Typographie'], layout: ['Hauteur du bandeau'], content: ['Grand bandeau d’accueil'] };

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().replaceAll('’', '\'').trim();
export interface SettingMatch { section: StudioSection; label?: string }
/** Sections and settings whose words hold every word typed, accents and case aside, in the language shown. */
export function findSettings(query: string, v2: boolean): SettingMatch[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const holds = (text: string) => words.every(word => plain(text).includes(word));
  return DOMAINS.flatMap(d => d.sections).filter(s => s !== 'overview').flatMap(section => {
    const settings = [...(SETTINGS[section] ?? []), ...((v2 ? V2_SETTINGS : V1_SETTINGS)[section] ?? [])].map(label => tr(label));
    return [...(holds(tr(SECTIONS[section].label)) ? [{ section }] : []), ...settings.filter(holds).map(label => ({ section, label }))];
  });
}

/** Brings the setting a search named into view and gives it the focus. */
export function revealSetting(panel: Element, label: string) {
  const named = [...panel.querySelectorAll<HTMLElement>('label,h3,button,strong,.range-head,.pick-words>span,.stats p')]
    .find(e => e.textContent!.trim().startsWith(label) || e.querySelector(':scope>input')?.getAttribute('aria-label') === label);
  if (!named) return false;
  const control = named.matches('button') ? named : named.matches('label') ? named.querySelector<HTMLElement>('input,select') : null;
  named.scrollIntoView({ block: 'center' });
  if (control) control.focus({ preventScroll: true }); else { named.tabIndex = -1; named.focus({ preventScroll: true }); }
  named.classList.add('found');
  setTimeout(() => named.classList.remove('found'), 2200);
  return true;
}

interface NavOptions { query: string; v2: boolean; search: (query: string) => void; go: (section: StudioSection, setting?: string) => void }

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

/** The domains, always at hand; a dot on the house while something there waits to be put in its place. */
export function studioRail(active: StudioSection, waiting: number, go: (section: StudioSection) => void) {
  const current = domainOf(active);
  return html`<nav class="rail" aria-label=${tr('Réglages du Studio')}>${DOMAINS.map(d => html`<button class=${d === current ? 'active' : ''} aria-current=${d === current ? 'true' : nothing} @click=${() => go(d.sections[0]!)}>${tr(d.label)}${d.id === 'home' && waiting ? html`<i class="dot"></i>` : nothing}</button>`)}</nav>`;
}
/** The sections of the domain open, at the head of the settings. */
export function studioSubs(active: StudioSection, go: (section: StudioSection) => void) {
  const { sections } = domainOf(active);
  return sections.length < 2 ? nothing : html`<div class="subs">${sections.map(id => html`<button class=${active === id ? 'active' : ''} aria-current=${active === id ? 'page' : nothing} @click=${() => go(id)}>${tr(SECTIONS[id].short)}</button>`)}</div>`;
}
