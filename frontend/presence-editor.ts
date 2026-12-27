import { html, nothing, type TemplateResult } from 'lit';
import type { HAState } from '../shared/models';
import { NEARBY_KINDS, nearbyDevices, placeNearby, trackedDevices, type NearbyKind } from '../shared/nearby';
import type { PresenceAudience, PresenceConfig, PresenceMode, PresencePriority } from '../shared/presence';
import type { SpatialPlan } from '../shared/spatial';
import { tr } from './i18n';
import { choice, range, toggle, valueOf } from './studio-controls';

const KIND_LABELS = { tel: 'Téléphones', montre: 'Montres', pc: 'Ordinateurs', cle: 'Clés', chat: 'Animaux', sac: 'Sacs', balise: 'Autres balises' } as const satisfies Record<NearbyKind, string>;

interface Options {
  presence: PresenceConfig; states: Record<string, HAState>; plan?: SpatialPlan;
  /** The person or the device whose line is open. */
  open: string; show: (id: string) => void;
  change: (next: PresenceConfig, key?: string) => void;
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

/** The people first, each with the devices that place them; then what the plan shows of them. Saved with the project, like the rest of the Studio. */
export function presenceEditor({ presence: p, states, plan, open, show, change }: Options) {
  const set = (patch: Partial<PresenceConfig>, key?: string) => change(clean({ ...p, ...patch }), key && `presence:${key}`);
  const colour = (label: string, name: string, now: string | undefined, fallback: string, update: (v?: string) => void) => html`<div class="line"><label class="hue"><input type="color" aria-label=${name} .value=${now ?? fallback} @input=${(e: Event) => update(valueOf(e))}><span>${label}</span></label>${now ? html`<button @click=${() => update()}>${tr('Couleur automatique')}</button>` : nothing}</div>`;

  const devices = trackedDevices(states), heard = nearbyDevices(states), floors = plan?.enabled ? plan.floors : [];
  const people = Object.values(states).filter(s => s.entity_id.startsWith('person.')).sort((a, b) => a.entity_id < b.entity_id ? -1 : 1);
  const personName = (id: string) => String(states[id]?.attributes.friendly_name ?? id.slice(7));
  const zones = [...new Set([...heard.map(d => d.zone), ...Object.keys(p.receivers ?? {})])].sort((a, b) => a.localeCompare(b));
  const automatic = (zone: string) => { const device = heard.find(d => d.zone === zone); return device && placeNearby(floors, [device])[0]?.room.name; };
  const kinds = new Set(p.hiddenKinds), shown = p.enabled !== false;
  const owner = (d: { id: string; person?: string }) => p.devices?.[d.id]?.person ?? d.person ?? '';
  const known = new Set(people.map(s => s.entity_id)), loose = devices.filter(d => !known.has(owner(d)));
  const fold = (attr: 'person' | 'device', id: string, name: string, note: string, tone: string | undefined, hidden: boolean, body: () => TemplateResult) => html`<details class=${`fold ${hidden ? 'off' : ''}`} data-person=${attr === 'person' ? id : nothing} data-device=${attr === 'device' ? id : nothing} .open=${open === id} @toggle=${(e: Event) => { const now = (e.currentTarget as HTMLDetailsElement).open; if (now !== (open === id)) show(now ? id : ''); }}>
    <summary><i class="tint" style=${`--sw:${tone ?? '#7fe9d0'}`}></i><span>${name}<small>${note}</small></span><b>${hidden ? tr('Masqué') : ''}</b></summary>${open === id ? html`<div class="controls">${body()}</div>` : nothing}</details>`;
  const deviceFields = (d: (typeof devices)[number]) => {
    const own = p.devices?.[d.id], update = (patch: NonNullable<PresenceConfig['devices']>[string], key?: string) => set({ devices: entry(p.devices, d.id, patch) }, key);
    return html`${toggle(tr('Afficher {name}', { name: d.name }), !own?.hidden, on => update({ hidden: on ? undefined : true }), tr('Montrer sur le plan'))}
      <label>${tr('Associé à')}<select aria-label=${tr('Occupant associé à {name}', { name: d.name })} @change=${(e: Event) => { const v = valueOf(e); update({ person: v === 'auto' ? undefined : v }); if (open === d.id && v !== 'auto' && v) show(v); }}>
        <option value="auto" .selected=${own?.person === undefined}>${d.person ? tr('{name} (À proximité)', { name: personName(d.person) }) : tr('Personne (À proximité)')}</option>
        <option value="" .selected=${own?.person === ''}>${tr('Personne en particulier')}</option>
        ${own?.person && !states[own.person] ? html`<option value=${own.person} selected>${own.person}</option>` : nothing}
        ${people.map(s => html`<option value=${s.entity_id} .selected=${own?.person === s.entity_id}>${personName(s.entity_id)}</option>`)}
      </select></label>
      ${colour(tr('Couleur'), tr('Couleur de {name}', { name: d.name }), own?.color, d.tone, color => update({ color }, `colour:${d.id}`))}`;
  };
  const about = (d: (typeof devices)[number]) => `${tr(KIND_LABELS[d.kind])} · ${d.zone ?? tr('Absent')}`;

  return html`<div class="pe">
    ${people.length ? html`<div class="folds">${people.map(({ entity_id: id, state }) => {
      const own = p.people?.[id], name = personName(id), theirs = devices.filter(d => owner(d) === id);
      return fold('person', id, name, [state === 'home' ? tr('À la maison') : tr('Absent'), ...theirs.map(d => d.name)].join(' · '), own?.color, !!own?.hidden, () => html`
        ${toggle(tr('Afficher {name}', { name }), !own?.hidden, on => set({ people: entry(p.people, id, { hidden: on ? undefined : true }) }), tr('Montrer sur le plan'))}
        ${colour(tr('Couleur'), tr('Couleur de {name}', { name }), own?.color, '#7fe9d0', color => set({ people: entry(p.people, id, { color }) }, `colour:${id}`))}
        ${theirs.map(d => html`<div class="part" data-device=${d.id}><strong>${d.name}</strong><small>${about(d)}</small>${deviceFields(d)}</div>`)}
        ${theirs.length ? nothing : html`<p class="hint">${tr('Aucun appareil ne situe cette personne : choisissez-la dans « Associé à » d’un appareil.')}</p>`}`);
    })}</div>` : nothing}
    ${loose.length ? html`<h3>${people.length ? tr('Appareils sans occupant') : tr('Appareils suivis')}</h3><div class="folds">${loose.map(d => fold('device', d.id, d.name, about(d), p.devices?.[d.id]?.color ?? d.tone, !!p.devices?.[d.id]?.hidden, () => deviceFields(d)))}</div>` : nothing}
    ${devices.length ? nothing : html`<p class="hint" role="status">${tr('Aucun appareil suivi. Installez l’intégration « À proximité » (0.3.0 ou plus récente) et ajoutez-y vos appareils : ces réglages s’appliqueront dès leur arrivée.')}</p>`}
    <h3>${tr('Sur le plan')}</h3>
    ${toggle(tr('Afficher la présence Bluetooth sur le plan'), shown, on => set({ enabled: on ? undefined : false }))}
    <details><summary>${tr('Marqueurs')}</summary><div class="controls">
      ${choice(tr('Regroupement'), p.mode ?? 'devices', [['devices', tr('Par appareil')], ['people', tr('Par personne')]] as const satisfies readonly (readonly [PresenceMode, string])[], mode => set({ mode: mode === 'devices' ? undefined : mode }))}
      ${choice<PresencePriority>(tr('Appareil qui situe la personne en priorité'), p.priority ?? 'montre', [['montre', tr('Montre')], ['tel', tr('Téléphone')], ['balise', tr('Balise')]], v => set({ priority: v === 'montre' ? undefined : v }))}
      ${toggle(tr('Noms sur les marqueurs'), p.showNames !== false, on => set({ showNames: on ? undefined : false }))}
      ${toggle(tr('Photos des personnes'), p.showPhotos !== false, on => set({ showPhotos: on ? undefined : false }))}
      ${toggle(tr('Animer les déplacements'), p.motion !== false, on => set({ motion: on ? undefined : false }))}
      ${choice<NonNullable<PresenceConfig['distance']>>(tr('Distance estimée du récepteur'), p.distance ?? 'detail', [['detail', tr('Dans la description')], ['marker', tr('Sur le marqueur')], ['hidden', tr('Masquée')]], v => set({ distance: v === 'detail' ? undefined : v }))}
      ${range(tr('Attente avant un changement de pièce'), 0, 60, p.settle ?? 0, ' s', v => set({ settle: v || undefined }, 'settle'))}
      ${range(tr('Taille des marqueurs'), 80, 160, Math.round((p.size ?? 1) * 100), ' %', v => set({ size: v === 100 ? undefined : v / 100 }, 'size'))}
      ${range(tr('Opacité des marqueurs'), 30, 100, Math.round((p.opacity ?? 1) * 100), ' %', v => set({ opacity: v === 100 ? undefined : v / 100 }, 'opacity'))}
    </div></details>
    <details><summary>${tr('Types d’appareils')}</summary><div class="controls"><p class="hint">${tr('Un type masqué n’a plus de marqueur à lui. Il peut encore situer une personne en mode « Par personne ».')}</p>
      ${NEARBY_KINDS.map(kind => toggle(tr(KIND_LABELS[kind]), !kinds.has(kind), on => { const next = NEARBY_KINDS.filter(k => k === kind ? !on : kinds.has(k)); set({ hiddenKinds: next.length ? next : undefined }); }))}
    </div></details>
    <details><summary>${tr('Confidentialité')}</summary><div class="controls">
      ${toggle(tr('Mode invité : tout anonymiser'), !!p.guest, on => set({ guest: on || undefined }))}
      ${toggle(tr('Afficher les identités'), p.identities !== false, on => set({ identities: on ? undefined : false }))}
      ${choice<PresenceAudience>(tr('Comptes qui voient la présence'), p.audience ?? 'all', [['all', tr('Tous les comptes')], ['household', tr('Occupants et administrateurs')], ['admins', tr('Administrateurs seulement')]], v => set({ audience: v === 'all' ? undefined : v }))}
      <p class="hint">${tr('Ces réglages changent ce que MP Nexus affiche, pas les droits d’accès. Un compte Home Assistant peut encore lire les entités de « À proximité » ailleurs. L’écran de veille ne montre jamais la présence, et MP Nexus n’envoie ces données à aucun service externe.')}</p></div></details>
    ${zones.length ? html`<details><summary>${tr('Récepteurs et pièces')}</summary><div class="controls"><p class="hint">${tr('La pièce d’un récepteur se choisit d’abord dans « À proximité ». Changez-la ici seulement si elle ne correspond pas au plan. Seuls les récepteurs qui captent un appareil en ce moment sont listés.')}</p>
      ${zones.map(zone => { const now = p.receivers?.[zone], auto = automatic(zone); return html`<label data-receiver=${zone}>${zone}<select aria-label=${tr('Pièce du récepteur {name}', { name: zone })} @change=${(e: Event) => { const next = { ...p.receivers }, v = valueOf(e); if (v) next[zone] = v; else delete next[zone]; set({ receivers: Object.keys(next).length ? next : undefined }); }}>
        <option value="" .selected=${!now}>${auto ? tr('Automatique : {name}', { name: auto }) : tr('Automatique : aucune pièce trouvée')}</option>
        ${floors.map(f => html`<optgroup label=${f.name}>${f.rooms.map(r => html`<option value=${r.id} .selected=${now === r.id}>${r.name}</option>`)}</optgroup>`)}</select></label>`; })}</div></details>` : nothing}
    <p class="hint">${tr('Le plan montre la pièce du récepteur qui capte le mieux un appareil. C’est une estimation, pas une position exacte, et un téléphone présent ne prouve pas que son propriétaire l’est.')} ${tr('Chaque écran peut en montrer moins : voyez la page Écrans.')}</p>
  </div>`;
}
