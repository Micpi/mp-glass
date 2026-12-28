import { html, nothing, type TemplateResult } from 'lit';
import type { AppearanceConfig, Preset } from '../shared/models';
import { accentPalette, DEFAULT_PALETTE, PLAN_COLOR_KEYS, PLAN_PALETTES, planPalette, type PlanColor } from '../shared/spatial-state';
import type { Hass } from './ha/client';
import { tr, trDefault } from './i18n';
import { mpIcon } from './icons';
import type { MessageKey } from './locales';
import { ACCENTS, AMBIANCES, ambianceOf, ARRIVALS, cssImage, DEFAULT_WALLPAPER, importedSource, libraryWallpaper, WALLPAPERS, type ImportedWallpaper } from './wallpapers';

export type Look = Partial<AppearanceConfig>;
/** What the pages of the look need from the Studio: the look as it is now, and one way to change it. A value left undefined is taken out. */
export interface LookPage {
  a: AppearanceConfig; v2: boolean; hass?: Hass;
  set: (change: Look, key?: string) => void;
}
export interface PhotoPage extends LookPage {
  night: boolean; slot: (night: boolean) => void;
  imported: ImportedWallpaper[]; busy: boolean; note?: string;
  pick: (id: string | undefined) => void; upload: (e: Event) => void; remove: (id: string) => void; path: (value: string) => void; ready: () => void;
}

const input = (e: Event) => (e.target as HTMLInputElement).value;
export const range = (label: string, min: number, max: number, value: number, unit: string, change: (v: number) => void, step = 1) => html`<label class="rng"><span class="range-head"><span>${label}</span><strong>${value}${unit}</strong></span>
  <input aria-label=${label} type="range" min=${min} max=${max} step=${step} .value=${String(value)} @input=${(e: Event) => change(Number(input(e)))}></label>`;
export const toggle = (label: string, on: boolean, change: (on: boolean) => void, hint?: string) => html`<label class="switch"><span>${label}${hint ? html`<small>${hint}</small>` : nothing}</span><input type="checkbox" aria-label=${label} .checked=${on} @change=${(e: Event) => change((e.target as HTMLInputElement).checked)}></label>`;
/** A choice among a few: words, the one in force underlined. */
export const words = <T,>(label: string, options: readonly (readonly [T, string])[], value: T, change: (v: T) => void) => html`<div class="pick-words"><span>${label}</span><div class="words" role="group" aria-label=${label}>${options.map(([v, text]) => html`<button aria-pressed=${v === value} @click=${() => change(v)}>${text}</button>`)}</div></div>`;
const colour = (label: string, value: string, change: (v: string) => void) => html`<label class="hue"><input type="color" aria-label=${label} .value=${value} style=${`--sw:${value}`} @input=${(e: Event) => change(input(e))}><span>${label}</span></label>`;
const text = (label: string, max: number, value: string, change: (v: string) => void) => html`<label>${label}<input maxlength=${max} .value=${value} @input=${(e: Event) => change(input(e))}></label>`;
const percent = (v: number) => Math.round(v * 100);

const PRESETS: [Preset, string, string][] = [['glass-blue', 'Glass Blue', '#68b8ff'], ['glass-warm', 'Glass Warm', '#eab98d'], ['glass-dark', 'Glass Dark', '#8da1b7'], ['glass-light', 'Glass Light', '#e8f0fa'], ['glass-oled', 'Glass OLED', '#07090d'], ['glass-neutral', 'Glass Neutral', '#80868e']];
export const lookName = (a: AppearanceConfig, v2: boolean) => {
  if (!v2) return PRESETS.find(([id]) => id === a.preset)?.[1] ?? a.preset;
  const known = ambianceOf(a);
  return known ? tr(known.name) : tr('Personnalisée');
};

export function stylePage({ a, v2, set }: LookPage, match: () => void): TemplateResult {
  const accent = (a.accent ?? '#69b7ff').toLowerCase(), ambiance = ambianceOf(a);
  return html`${v2 ? html`<h3>${tr('Ambiances')}</h3>
      <div class="amb">${AMBIANCES.map(x => html`<button aria-pressed=${ambiance === x} @click=${() => set(x.look, 'ambiance')}><i style=${`background-image:${cssImage(libraryWallpaper(x.look.wallpaper)!.thumb)}`}></i><span>${tr(x.name)}</span></button>`)}</div>`
    : html`<h3>${tr('Ambiances')}</h3><div class="amb dots">${PRESETS.map(([value, label, dot]) => html`<button aria-pressed=${a.preset === value} @click=${() => set({ preset: value }, 'preset')}><i style=${`background:${dot}`}></i><span>${label}</span></button>`)}</div>`}
    <h3>${tr('Accent principal')}</h3>
    <div class="sws">${ACCENTS.map(([value, name]) => html`<button class="sw" style=${`--sw:${value}`} aria-pressed=${accent === value} aria-label=${tr(name)} title=${tr(name)} @click=${() => set({ accent: value }, 'accent')}></button>`)}
      <label class="sw custom" aria-pressed=${!ACCENTS.some(([value]) => value === accent)} title=${tr('Autre couleur')}><input type="color" aria-label=${tr('Autre couleur')} .value=${accent} @input=${(e: Event) => set({ accent: input(e) }, 'accent')}></label></div>
    <button class="word" @click=${match}>${tr('Assortir au fond')}</button>
    <h3>${tr('Verre')}</h3>
    <div class="controls">
      ${range(tr('Transparence du verre'), 25, 90, percent(a.glassOpacity ?? .62), ' %', v => set({ glassOpacity: v / 100 }, 'glassOpacity'))}
      ${range(tr('Flou du verre'), 0, 40, a.glassBlur ?? 22, ' px', v => set({ glassBlur: v }, 'glassBlur'))}
      ${range(tr('Arrondis'), 10, 38, a.radius ?? 22, ' px', v => set({ radius: v }, 'radius'))}
      ${range(tr('Force des bordures'), 5, 60, percent(a.borderStrength ?? .2), ' %', v => set({ borderStrength: v / 100 }, 'borderStrength'))}
      ${range(tr('Profondeur des ombres'), 0, 80, percent(a.shadowStrength ?? .35), ' %', v => set({ shadowStrength: v / 100 }, 'shadowStrength'))}
      <div class="hues">${colour(tr('Teinte du verre'), a.glassTint ?? '#12344f', v => set({ glassTint: v }, 'glassTint'))}${colour(tr('Accent chaleureux'), a.secondaryAccent ?? '#efbd8b', v => set({ secondaryAccent: v }, 'secondaryAccent'))}</div>
      ${v2 ? nothing : words(tr('Typographie'), [['elegant', tr('Élégante')], ['modern', tr('Moderne')], ['soft', tr('Douce')]] as const, a.fontStyle ?? 'elegant', v => set({ fontStyle: v }, 'fontStyle'))}
      ${toggle(tr('Effets animés'), a.motion !== false, on => set({ motion: on }), tr('Transitions et mouvements doux'))}
    </div>`;
}

export function photoPage({ a, v2, hass, set, night, slot, imported, busy, note, pick, upload, remove, path, ready }: PhotoPage): TemplateResult {
  const current = night ? a.nightWallpaper : a.wallpaper ?? (a.backgroundUrl ? undefined : DEFAULT_WALLPAPER);
  const tile = (id: string | undefined, image: string | undefined, label: string, removable = false) => html`<div class="wp-cell"><button class="wp" aria-pressed=${current === id} title=${label} aria-label=${label} style=${image ? `background-image:${cssImage(image)}` : ''} @click=${() => pick(id)}><span>${label}</span></button>
    ${removable ? html`<button class="wp-del" title=${tr('Supprimer')} aria-label=${tr('Supprimer')} @click=${() => remove(id!)}>${mpIcon('close', 13)}</button>` : nothing}</div>`;
  return html`${v2 ? html`${words(tr('Moment de la journée'), [[false, tr('Jour')], [true, tr('Nuit')]] as const, night, slot)}${night ? html`<p class="hint">${tr('Ce fond remplace celui du jour du coucher au lever du soleil.')}</p>` : nothing}` : nothing}
    <h3>${tr('Bibliothèque MP Nexus')}</h3>
    <div class="wps">${night ? tile(undefined, undefined, tr('Comme le jour')) : nothing}${WALLPAPERS.map(w => tile(w.id, w.thumb, tr(w.name)))}</div>
    <h3>${tr('Photos importées')}</h3>
    <div class="wps">${imported.map(w => tile(w.id, importedSource(hass, w.id, ready), tr('Votre photo'), true))}
      <label class=${`wp wp-add ${busy ? 'busy' : ''}`}>${mpIcon('up', 18)}<span>${tr('Importer une photo')}</span><input type="file" accept="image/*" hidden ?disabled=${busy} @change=${upload}></label></div>
    ${note ? html`<p class="hint" role="status">${note}</p>` : nothing}
    <h3>${tr('Réglage de la photo')}</h3>
    <div class="controls">
      ${v2 && a.planStyle === 'hologram' ? toggle(tr('Lumière et météo sur la photo'), a.photoWeather !== false, on => set({ photoWeather: on ? undefined : false }), tr('La photo suit le soleil de chez vous, les nuages, la pluie, la neige et le vent')) : nothing}
      ${words(tr('Position'), [['left', tr('Gauche')], ['center', tr('Centre')], ['right', tr('Droite')]] as const, a.backgroundPosition ?? 'right', v => set({ backgroundPosition: v }))}
      ${range(tr('Assombrissement'), 0, 80, percent(a.backgroundDim ?? .44), ' %', v => set({ backgroundDim: v / 100 }, 'backgroundDim'))}
      ${range(tr('Flou photographique'), 0, 20, a.backgroundBlur ?? 0, ' px', v => set({ backgroundBlur: v }, 'backgroundBlur'))}
      ${range(tr('Saturation'), 50, 150, percent(a.backgroundSaturation ?? 1), ' %', v => set({ backgroundSaturation: v / 100 }, 'backgroundSaturation'))}
      <label>${tr('Ou un chemin Home Assistant')}<input placeholder=${tr('/local/mon-fond.webp')} .value=${a.backgroundUrl ?? ''} @change=${(e: Event) => path(input(e).trim())}></label>
    </div>`;
}

const LAYERS = [['climate', 'Climat', 'Températures pièce par pièce'], ['openings', 'Ouvrants', 'Portes, fenêtres et volets'], ['media', 'Audio-vidéo', 'Télévisions et enceintes'], ['laundry', 'Buanderie', 'Lave-linge et sèche-linge']] as const;
export function housePage({ a, set }: LookPage): TemplateResult {
  const palette = planPalette(a.planColors, a.planGlow), chosen = a.planColors ?? {}, hologram = a.planStyle === 'hologram', arrival = ARRIVALS.find(([id]) => id === a.houseArrival) ?? ARRIVALS[0];
  // Only the colours that differ from those of MP Nexus are kept: a later change of the defaults still reaches the others.
  const colours = (next: Partial<Record<PlanColor, string>>, key?: string) => {
    const kept = Object.fromEntries(PLAN_COLOR_KEYS.map(k => [k, next[k]?.toLowerCase()]).filter(([k, v]) => v && v !== DEFAULT_PALETTE[k as PlanColor]));
    set({ planColors: Object.keys(kept).length ? kept : undefined }, key);
  };
  const hue = (key: PlanColor, label: string) => colour(label, palette[key], v => colours({ ...chosen, [key]: v }, `plan-${key}`));
  const palettes = PLAN_PALETTES.map(p => ({ name: p.name, colors: p.name === 'Accent' ? accentPalette(a.accent ?? '#69b7ff') : p.colors }));
  const current = palettes.find(p => PLAN_COLOR_KEYS.every(k => (p.colors[k] ?? DEFAULT_PALETTE[k]).toLowerCase() === palette[k].toLowerCase()));
  return html`<div class="controls">
      ${toggle(tr('Maison en hologramme'), hologram, on => set({ planStyle: on ? 'hologram' : undefined }), tr('La maison flotte sur la photo, sans cadre'))}
      ${hologram ? toggle(tr('La maison se dessine à l’ouverture'), a.houseDrawing !== false, on => set({ houseDrawing: on ? undefined : false }), tr('Une constellation qui prend forme, chaque fois que vous ouvrez Nexus')) : nothing}
      ${hologram ? html`${words(tr('Apparition de la maison'), ARRIVALS.map(([id, label]) => [id, tr(label)] as const), arrival[0], id => set({ houseArrival: id === ARRIVALS[0][0] ? undefined : id }))}<p class="hint">${tr(arrival[2])}</p>` : nothing}
      ${hologram ? toggle(tr('Régler en touchant la pièce'), a.roomTouch === true, on => set({ roomTouch: on ? true : undefined }), tr('Dans une pièce, touchez une lampe, un volet ou la télévision pour les régler')) : nothing}
      ${range(tr('Intensité des halos'), 30, 180, percent(palette.glow), ' %', v => set({ planGlow: v === 100 ? undefined : v / 100 }, 'planGlow'), 5)}
    </div>
    <h3>${tr('Couleurs du plan 3D')}</h3>
    <div class="pals">${palettes.map(p => html`<button aria-pressed=${current === p} @click=${() => colours(p.colors)}><span>${(['lights', 'selected', 'open', 'media', 'hot'] as const).map(k => html`<i style=${`background:${p.colors[k] ?? DEFAULT_PALETTE[k]}`}></i>`)}</span>${tr(p.name)}</button>`)}</div>
    <div class="hues">${hue('lights', tr('Lumière allumée'))}${hue('selected', tr('Pièce choisie'))}${hue('room', tr('Pièces au repos'))}${hue('house', tr('Halo sous la maison'))}${hue('open', tr('Porte ou fenêtre ouverte'))}${hue('daylight', tr('Volets ouverts'))}${hue('media', tr('Média en lecture'))}${hue('laundry', tr('Machine en cours'))}${hue('cold', '< 18 °C')}${hue('cool', '18 – 21 °C')}${hue('mild', '21 – 24 °C')}${hue('hot', '≥ 24 °C')}</div>
    ${a.planColors || a.planGlow !== undefined ? html`<button class="word" @click=${() => set({ planColors: undefined, planGlow: undefined })}>${tr('Couleurs d’origine')}</button>` : nothing}
    <h3>${tr('Calques du plan')}</h3>
    <div class="controls">${LAYERS.map(([mode, label, hint]) => toggle(tr(label), !a.hiddenLayers?.includes(mode), on => {
      const next = on ? (a.hiddenLayers ?? []).filter(x => x !== mode) : [...(a.hiddenLayers ?? []), mode];
      set({ hiddenLayers: next.length ? next : undefined });
    }, tr(hint)))}</div>
    ${hologram ? html`<h3>${tr('Soleil')}</h3><div class="controls">
      ${words<number | undefined>(tr('Nord du plan'), [[undefined, tr('Non réglé')], [0, tr('En haut')], [90, tr('À droite')], [180, tr('En bas')], [270, tr('À gauche')]], a.planNorth, v => set({ planNorth: v }))}
      ${a.planNorth === undefined ? nothing : range(tr('Angle du nord'), 0, 355, Math.round(a.planNorth), '°', v => set({ planNorth: v }, 'planNorth'), 5)}
      <p class="hint">${tr('Indiquez où est le nord quand le plan est vu de dessus : le soleil entre alors par les bonnes fenêtres.')}</p></div>` : nothing}`;
}

export function layoutPage({ a, v2, set }: LookPage): TemplateResult {
  return html`<div class="controls">
    ${words(tr('Densité'), [['comfortable', tr('Confortable')], ['compact', tr('Compacte')]] as const, a.density ?? 'comfortable', v => set({ density: v }))}
    ${words(tr('Style des cartes'), [['compact', tr('Compact')], ['standard', tr('Standard')], ['spacious', tr('Spacieux')]] as const, a.cardStyle ?? 'standard', v => set({ cardStyle: v }))}
    ${words(tr('Style des icônes'), [['tile', tr('Tuile')], ['orb', tr('Cercle')], ['minimal', tr('Minimal')]] as const, a.iconStyle ?? 'tile', v => set({ iconStyle: v }))}
    ${range(tr('Colonnes sur grand écran'), 2, 6, a.cardColumns ?? 4, '', v => set({ cardColumns: v }, 'cardColumns'))}
    ${range(tr('Espacement'), 6, 32, a.cardGap ?? 12, ' px', v => set({ cardGap: v }, 'cardGap'))}
    ${range(tr('Largeur maximale'), 960, 1920, a.maxWidth ?? 1560, ' px', v => set({ maxWidth: v }, 'maxWidth'))}
    ${v2 ? nothing : range(tr('Hauteur du bandeau'), 220, 620, a.heroHeight ?? 455, ' px', v => set({ heroHeight: v }, 'heroHeight'))}
    ${toggle(tr('Détails des cartes'), a.showCardDetails !== false, on => set({ showCardDetails: on }))}
    ${toggle(tr('Curseurs de luminosité'), a.showBrightness !== false, on => set({ showBrightness: on }))}</div>`;
}

export function contentPage({ a, v2, set }: LookPage): TemplateResult {
  const shown: [keyof AppearanceConfig, MessageKey][] = [...(v2 ? [['showStats', 'Résumé de la maison'], ['showScenes', 'Scènes']] as [keyof AppearanceConfig, MessageKey][] : []), ['showClock', 'Horloge'], ['showHero', v2 ? 'Textes d’accueil' : 'Grand bandeau d’accueil'], ['showFooter', 'Signature en bas de page'], ['showSettingsShortcut', 'Bouton Info']];
  return html`<div class="controls">${shown.map(([key, label]) => toggle(tr(label), a[key] !== false, on => set({ [key]: on })))}</div>
    <h3>${tr('Textes')}</h3><div class="controls">
    ${text(tr('Accroche courte'), 100, trDefault(a.eyebrow, 'Une maison plus simple à vivre'), v => set({ eyebrow: v }, 'eyebrow'))}
    ${text(tr('Sous-titre'), 160, trDefault(a.subtitle, 'Vos équipements sont prêts, pièce par pièce.'), v => set({ subtitle: v }, 'subtitle'))}
    ${text(tr('Citation'), 180, trDefault(a.quote, 'Les plus beaux moments commencent à la maison.'), v => set({ quote: v }, 'quote'))}
    ${text(tr('Titre de la section'), 80, trDefault(a.sectionTitle, 'Lumières'), v => set({ sectionTitle: v }, 'sectionTitle'))}
    ${text(tr('Description de la section'), 160, trDefault(a.sectionSubtitle, 'Contrôle rapide de tous les éclairages détectés'), v => set({ sectionSubtitle: v }, 'sectionSubtitle'))}</div>`;
}
