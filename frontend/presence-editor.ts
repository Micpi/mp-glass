import { css, html, nothing } from 'lit';
import type { HAState, ScreenProfiles } from '../shared/models';
import { NEARBY_KINDS, nearbyDevices, placeNearby, trackedDevices, type NearbyKind } from '../shared/nearby';
import type { PresenceAudience, PresenceConfig, PresenceMode, PresencePriority, ScreenPresence } from '../shared/presence';
import type { SpatialPlan } from '../shared/spatial';
import { tr } from './i18n';

const KIND_LABELS = { tel: 'Téléphones', montre: 'Montres', pc: 'Ordinateurs', cle: 'Clés', chat: 'Animaux', sac: 'Sacs', balise: 'Autres balises' } as const satisfies Record<NearbyKind, string>;
const checked = (e: Event) => (e.target as HTMLInputElement).checked;
const value = (e: Event) => (e.target as HTMLInputElement | HTMLSelectElement).value;

interface Options {
  presence: PresenceConfig; screens: ScreenProfiles; states: Record<string, HAState>; plan?: SpatialPlan;
  /** False in v1, which has no screen profile. */
  profiles: boolean;
  change: (next: PresenceConfig, key?: string) => void;
  changeScreens: (next: ScreenProfiles, key?: string) => void;
}
/** `next` without its unset fields, so a project back to the defaults is saved as it was. */
function clean<T extends object>(next: T): T {
  return Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined)) as T;
}
function entry<T extends object>(all: Record<string, T> | undefined, id: string, patch: Partial<T>): Record<string, T> | undefined {
  const own = clean({ ...all?.[id], ...patch } as T), next = { ...all };
  if (Object.keys(own).length) next[id] = own; else delete next[id];
  return Object.keys(next).length ? next : undefined;
}

/** « Présence et localisation »: saved with the project, so it follows the normal save, undo, conflict and live update of the Studio. */
export function presenceEditor({ presence: p, screens, states, plan, profiles, change, changeScreens }: Options) {
  const set = (patch: Partial<PresenceConfig>, key?: string) => change(clean({ ...p, ...patch }), key && `presence:${key}`);
  const toggle = (label: string, on: boolean, update: (on: boolean) => void) => html`<label class="switch"><span>${label}</span><input type="checkbox" aria-label=${label} .checked=${on} @change=${(e: Event) => update(checked(e))}></label>`;
  const choice = <T extends string>(label: string, current: T, options: readonly (readonly [T, string])[], update: (v: T) => void) => html`<label>${label}<select aria-label=${label} @change=${(e: Event) => update(value(e) as T)}>${options.map(([id, text]) => html`<option value=${id} .selected=${id === current}>${text}</option>`)}</select></label>`;
  const range = (label: string, min: number, max: number, now: number, unit: string, update: (v: number) => void) => html`<label><span class="range-head"><span>${label}</span><strong>${now}${unit}</strong></span><input type="range" aria-label=${label} min=${min} max=${max} .value=${String(now)} @input=${(e: Event) => update(Number(value(e)))}></label>`;
  const colour = (label: string, now: string | undefined, fallback: string, update: (v?: string) => void) => html`<label class="pe-colour">${label}<span><input type="color" aria-label=${label} .value=${now ?? fallback} @input=${(e: Event) => update(value(e))}>${now ? html`<button type="button" @click=${() => update()}>${tr('Couleur automatique')}</button>` : nothing}</span></label>`;

  const devices = trackedDevices(states), heard = nearbyDevices(states), floors = plan?.enabled ? plan.floors : [];
  const people = Object.values(states).filter(s => s.entity_id.startsWith('person.')).sort((a, b) => a.entity_id < b.entity_id ? -1 : 1);
  const personName = (id: string) => String(states[id]?.attributes.friendly_name ?? id.slice(7));
  const zones = [...new Set([...heard.map(d => d.zone), ...Object.keys(p.receivers ?? {})])].sort((a, b) => a.localeCompare(b));
  const automatic = (zone: string) => { const device = heard.find(d => d.zone === zone); return device && placeNearby(floors, [device])[0]?.room.name; };
  const kinds = new Set(p.hiddenKinds);
  const modes = [['devices', tr('Par appareil')], ['people', tr('Par personne')]] as const satisfies readonly (readonly [PresenceMode, string])[];
  const screenSet = (id: string, patch: Partial<ScreenPresence>, key?: string) => {
    const { presence, ...profile } = screens[id]!, next = clean({ ...presence, ...patch });
    changeScreens({ ...screens, [id]: Object.keys(next).length ? { ...profile, presence: next } : profile }, key && `presence:${id}:${key}`);
  };

  return html`<div class="pe">
    ${devices.length ? nothing : html`<p class="hint" role="status">${tr('Aucun appareil suivi. Installez l’intégration « À proximité » (0.3.0 ou plus récente) et ajoutez-y vos appareils : ces réglages s’appliqueront dès leur arrivée.')}</p>`}
    <p class="hint">${tr('Le plan montre la pièce du récepteur qui capte le mieux un appareil. C’est une estimation, pas une position exacte, et un téléphone présent ne prouve pas que son propriétaire l’est.')}</p>
    <section><h3>${tr('Affichage')}</h3><div class="controls">
      ${toggle(tr('Afficher la présence Bluetooth sur le plan'), p.enabled !== false, on => set({ enabled: on ? undefined : false }))}
      ${toggle(tr('Animer les déplacements'), p.motion !== false, on => set({ motion: on ? undefined : false }))}
      ${toggle(tr('Noms sur les marqueurs'), p.showNames !== false, on => set({ showNames: on ? undefined : false }))}
      ${toggle(tr('Photos des personnes'), p.showPhotos !== false, on => set({ showPhotos: on ? undefined : false }))}
      ${choice(tr('Regroupement'), p.mode ?? 'devices', modes, mode => set({ mode: mode === 'devices' ? undefined : mode }))}
      ${choice<PresencePriority>(tr('Appareil qui situe la personne en priorité'), p.priority ?? 'montre', [['montre', tr('Montre')], ['tel', tr('Téléphone')], ['balise', tr('Balise')]], v => set({ priority: v === 'montre' ? undefined : v }))}
      ${choice<NonNullable<PresenceConfig['distance']>>(tr('Distance estimée du récepteur'), p.distance ?? 'detail', [['detail', tr('Dans la description')], ['marker', tr('Sur le marqueur')], ['hidden', tr('Masquée')]], v => set({ distance: v === 'detail' ? undefined : v }))}
      ${range(tr('Attente avant un changement de pièce'), 0, 60, p.settle ?? 0, ' s', v => set({ settle: v || undefined }, 'settle'))}
      ${range(tr('Taille des marqueurs'), 80, 160, Math.round((p.size ?? 1) * 100), ' %', v => set({ size: v === 100 ? undefined : v / 100 }, 'size'))}
      ${range(tr('Opacité des marqueurs'), 30, 100, Math.round((p.opacity ?? 1) * 100), ' %', v => set({ opacity: v === 100 ? undefined : v / 100 }, 'opacity'))}
    </div></section>
    <section><h3>${tr('Types d’appareils')}</h3><p>${tr('Un type masqué n’a plus de marqueur à lui. Il peut encore situer une personne en mode « Par personne ».')}</p><div class="controls">
      ${NEARBY_KINDS.map(kind => toggle(tr(KIND_LABELS[kind]), !kinds.has(kind), on => { const next = NEARBY_KINDS.filter(k => k === kind ? !on : kinds.has(k)); set({ hiddenKinds: next.length ? next : undefined }); }))}
    </div></section>
    <section><h3>${tr('Confidentialité')}</h3><div class="controls">
      ${toggle(tr('Mode invité : tout anonymiser'), !!p.guest, on => set({ guest: on || undefined }))}
      ${toggle(tr('Afficher les identités'), p.identities !== false, on => set({ identities: on ? undefined : false }))}
      ${choice<PresenceAudience>(tr('Comptes qui voient la présence'), p.audience ?? 'all', [['all', tr('Tous les comptes')], ['household', tr('Occupants et administrateurs')], ['admins', tr('Administrateurs seulement')]], v => set({ audience: v === 'all' ? undefined : v }))}
    </div><p class="hint">${tr('Ces réglages changent ce que MP Nexus affiche, pas les droits d’accès. Un compte Home Assistant peut encore lire les entités de « À proximité » ailleurs. L’écran de veille ne montre jamais la présence, et MP Nexus n’envoie ces données à aucun service externe.')}</p></section>
    ${people.length ? html`<section><h3>${tr('Occupants')}</h3>${people.map(({ entity_id: id }) => { const own = p.people?.[id], name = personName(id); return html`<div class="pe-row" data-person=${id}><strong>${name}</strong>
      ${toggle(tr('Afficher {name}', { name }), !own?.hidden, on => set({ people: entry(p.people, id, { hidden: on ? undefined : true }) }))}
      ${colour(tr('Couleur de {name}', { name }), own?.color, '#7fe9d0', color => set({ people: entry(p.people, id, { color }) }, `colour:${id}`))}</div>`; })}</section>` : nothing}
    ${devices.length ? html`<section><h3>${tr('Appareils suivis')}</h3>${devices.map(d => { const own = p.devices?.[d.id], update = (patch: NonNullable<PresenceConfig['devices']>[string], key?: string) => set({ devices: entry(p.devices, d.id, patch) }, key);
      return html`<div class="pe-row" data-device=${d.id}><strong>${d.name}<small>${tr(KIND_LABELS[d.kind])} · ${d.zone ?? tr('Absent')}</small></strong>
        ${toggle(tr('Afficher {name}', { name: d.name }), !own?.hidden, on => update({ hidden: on ? undefined : true }))}
        <label>${tr('Associé à')}<select aria-label=${tr('Occupant associé à {name}', { name: d.name })} @change=${(e: Event) => { const v = value(e); update({ person: v === 'auto' ? undefined : v }); }}>
          <option value="auto" .selected=${own?.person === undefined}>${d.person ? tr('{name} (À proximité)', { name: personName(d.person) }) : tr('Personne (À proximité)')}</option>
          <option value="" .selected=${own?.person === ''}>${tr('Personne en particulier')}</option>
          ${own?.person && !states[own.person] ? html`<option value=${own.person} selected>${own.person}</option>` : nothing}
          ${people.map(s => html`<option value=${s.entity_id} .selected=${own?.person === s.entity_id}>${personName(s.entity_id)}</option>`)}
        </select></label>
        ${colour(tr('Couleur de {name}', { name: d.name }), own?.color, d.tone, color => update({ color }, `colour:${d.id}`))}</div>`; })}</section>` : nothing}
    ${zones.length ? html`<section><h3>${tr('Récepteurs et pièces')}</h3><p>${tr('La pièce d’un récepteur se choisit d’abord dans « À proximité ». Changez-la ici seulement si elle ne correspond pas au plan. Seuls les récepteurs qui captent un appareil en ce moment sont listés.')}</p>
      ${zones.map(zone => { const now = p.receivers?.[zone], auto = automatic(zone); return html`<label data-receiver=${zone}>${zone}<select aria-label=${tr('Pièce du récepteur {name}', { name: zone })} @change=${(e: Event) => { const next = { ...p.receivers }, v = value(e); if (v) next[zone] = v; else delete next[zone]; set({ receivers: Object.keys(next).length ? next : undefined }); }}>
        <option value="" .selected=${!now}>${auto ? tr('Automatique : {name}', { name: auto }) : tr('Automatique : aucune pièce trouvée')}</option>
        ${floors.map(f => html`<optgroup label=${f.name}>${f.rooms.map(r => html`<option value=${r.id} .selected=${now === r.id}>${r.name}</option>`)}</optgroup>`)}</select></label>`; })}</section>` : nothing}
    ${profiles ? html`<section><h3>${tr('Par écran')}</h3>${Object.keys(screens).length ? nothing : html`<p>${tr('Ajoutez des profils d’écran dans Interface pour régler chaque écran séparément.')}</p>`}
      ${Object.entries(screens).map(([id, { name, presence: own = {} }]) => html`<div class="pe-row" data-screen=${id}><strong>${name}</strong>
        ${toggle(tr('Présence sur {name}', { name }), own.show !== false, on => screenSet(id, { show: on ? undefined : false }))}
        ${toggle(tr('Identités sur {name}', { name }), own.identities !== false, on => screenSet(id, { identities: on ? undefined : false }))}
        ${choice<PresenceMode | ''>(tr('Regroupement sur {name}', { name }), own.mode ?? '', [['', tr('Comme la maison')], ...modes], v => screenSet(id, { mode: v || undefined }))}
        ${range(tr('Taille sur {name}', { name }), 80, 160, Math.round((own.size ?? p.size ?? 1) * 100), ' %', v => screenSet(id, { size: v / 100 }, 'size'))}
        ${own.size === undefined ? nothing : html`<button type="button" @click=${() => screenSet(id, { size: undefined })}>${tr('Taille de la maison')}</button>`}</div>`)}
      <p class="hint">${tr('Un écran peut masquer davantage que la maison, jamais révéler ce qu’elle masque. Le bouton {icon} du plan reste une préférence de chaque navigateur.', { icon: '« ' + tr('Appareils à proximité') + ' »' })}</p></section>` : nothing}
  </div>`;
}

export const presenceStyles = css`
  .pe,.pe section{display:grid;gap:14px;min-width:0}.pe section{padding-top:16px;border-top:1px solid var(--mp-glass-border)}
  .pe h3{margin:0;font:20px/1.2 Georgia,serif;font-weight:400}.pe section>p:not(.hint){margin:0;font-size:12px;color:var(--mp-text-secondary)}.pe p.hint{margin:0}
  .pe label{margin:0;min-width:0}.pe select{max-width:100%;min-width:0}
  .pe-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px 14px;align-items:end;padding:14px;border:1px solid var(--mp-glass-border);border-radius:calc(var(--mp-radius,22px) * 14 / 22)}
  .pe-row>strong{grid-column:1/-1}.pe-row>strong small{display:block;margin-top:3px;font-weight:400;color:var(--mp-text-secondary)}
  .pe-colour>span{display:flex;gap:8px}.pe-colour input{flex:1 1 60px;min-width:44px}
`;
