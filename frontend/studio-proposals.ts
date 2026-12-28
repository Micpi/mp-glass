import { html, nothing, type LitElement, type TemplateResult } from 'lit';
import type { AppearanceConfig, HAArea, HouseVoice, ProjectConfig } from '../shared/models';
import { applyProposal, proposalChanges, roomChange, type ItemChange, type ProposalChange } from '../shared/proposal';
import { reversed, type Extra, type GuestShape } from '../shared/extras';
import { completeProject, parseProject } from '../shared/project';
import type { SpatialPlan, SpatialRoom } from '../shared/spatial';
import type { Hass, ProjectResponse } from './ha/client';
import { applyExtras, extraName, extraParts, extraWords, readBeside, type Beside, type ExtraPart } from './studio-extras';
import type { SceneTarget } from './v2/scenes';
import { locale, tr } from './i18n';
import type { MessageKey } from './locales';
import { libraryWallpaper } from './wallpapers';

/** A change proposed by an assistant, as the integration lists it: its projects come with `read`. */
export interface Proposal { id: string; title: string; message?: string; author: string; created: number; decided?: number; status: 'waiting' | 'accepted' | 'refused' | 'taken_back'; note?: string; reversible?: boolean }
interface Opened { info: Proposal; base: ProjectConfig; target: ProjectConfig; extras: Extra[]; beside: Beside }
const NOTHING: SceneTarget[] = [];
interface Socket { subscribeMessage?: (receive: (event: { proposals: Proposal[] }) => void, message: { type: string }) => Promise<() => unknown> }
export interface DeskHost {
  hass?: Hass; response?: ProjectResponse; areas: readonly HAArea[];
  deviceName: (key: string) => string;
  /** Saves the edits in progress first; false when they could not be. */
  settle: () => Promise<boolean>;
  /** The house as Home Assistant now has it. */
  take: (saved: ProjectResponse) => Promise<void>;
  reload: () => Promise<void>;
  /** An invitation accepted: the person makes it, on the page of the guests. */
  invite: (guest: GuestShape) => void;
}

const LABELS: Record<keyof AppearanceConfig, MessageKey> = {
  preset: 'Ambiances', logoMark: 'Monogramme du logo', accent: 'Accent principal', secondaryAccent: 'Accent chaleureux', glassTint: 'Teinte du verre', glassOpacity: 'Transparence du verre', glassBlur: 'Flou du verre', borderStrength: 'Force des bordures', shadowStrength: 'Profondeur des ombres', radius: 'Arrondis',
  backgroundDim: 'Assombrissement', backgroundPosition: 'Position', backgroundUrl: 'Photo', wallpaper: 'Photo', nightWallpaper: 'Photo de la nuit', backgroundBlur: 'Flou photographique', backgroundSaturation: 'Saturation', density: 'Densité', fontStyle: 'Typographie', iconStyle: 'Style des icônes', cardStyle: 'Style des cartes', cardColumns: 'Colonnes sur grand écran', cardGap: 'Espacement', maxWidth: 'Largeur maximale', heroHeight: 'Hauteur du bandeau', motion: 'Effets animés',
  showHero: 'Textes d’accueil', showClock: 'Horloge', showOverview: 'Vue d’ensemble', showFooter: 'Signature en bas de page', showSettingsShortcut: 'Bouton Info', showCardDetails: 'Détails des cartes', showBrightness: 'Curseurs de luminosité', eyebrow: 'Accroche courte', subtitle: 'Sous-titre', quote: 'Citation', sectionTitle: 'Titre de la section', sectionSubtitle: 'Description de la section',
  planColors: 'Couleurs du plan 3D', planStyle: 'Maison en hologramme', photoWeather: 'Lumière et météo sur la photo', houseDrawing: 'La maison se dessine à l’ouverture', houseArrival: 'Apparition de la maison', roomTouch: 'Régler en touchant la pièce', planNorth: 'Nord du plan', planGlow: 'Intensité des halos', hiddenLayers: 'Calques du plan', hiddenEntities: 'Équipements mis de côté', showStats: 'Résumé de la maison', showScenes: 'Scènes',
};
const AREAS: Record<Exclude<ProposalChange['area'], 'floor'>, MessageKey> = { name: 'Nom de la maison', appearance: 'Apparence', navigation: 'Navigation', interface: 'Écrans', presence: 'Personnes', devices: 'Équipements', roles: 'Équipements', plan: 'Plan 3D' };
const FIELDS: Record<string, MessageKey> = { name: 'Nom', elevation: 'Altitude', height: 'Hauteur des murs', buildingId: 'Maison', shift: 'Décalage', backdrop: 'Image du plan' };
const HEX = /^#[0-9a-f]{6}$/i;
const LINES = 7;

const counted = (c: ItemChange | undefined, more: MessageKey, less: MessageKey, other: MessageKey) => c ? [c.added ? tr(more, { n: c.added }) : '', c.removed ? tr(less, { n: c.removed }) : '', c.changed ? tr(other, { n: c.changed }) : ''].filter(Boolean) : [];
function roomWords(before: SpatialRoom, after: SpatialRoom): string {
  const c = roomChange(before, after);
  return [c.name ? tr('s’appellera « {name} »', { name: after.name }) : '', c.shape ? tr('nouvelle forme') : '', c.link ? tr('pièce reliée') : '', c.devices ? tr('appareils choisis') : '', c.sauna ? tr('Sauna') : '',
    ...counted(c.furniture, '{n} meuble en plus|{n} meubles en plus', '{n} meuble en moins|{n} meubles en moins', '{n} meuble modifié|{n} meubles modifiés'),
    ...counted(c.openings, '{n} ouverture en plus|{n} ouvertures en plus', '{n} ouverture en moins|{n} ouvertures en moins', '{n} ouverture modifiée|{n} ouvertures modifiées'),
    ...counted(c.placed, '{n} appareil en plus|{n} appareils en plus', '{n} appareil en moins|{n} appareils en moins', '{n} appareil modifié|{n} appareils modifiés')].filter(Boolean).join(', ') || tr('détails');
}

/** The proposals of the Studio: what waits, the one being looked at, and the decision. */
export class ProposalDesk {
  /** Undefined until the integration answers, and with one older than 0.94.0. */
  list?: Proposal[];
  open?: Opened;
  view: 'before' | 'after' = 'after';
  busy = false; failure?: string;
  /** What the preview shows: a level of the plan, or the home page. */
  private shownGroup?: string;
  private left = new Set<string>();
  private refusing = false; private note = '';
  private stop?: () => unknown; private started = false; private going = 0;
  private merged?: { key: unknown[]; project: ProjectConfig; changes: ProposalChange[] };
  constructor(private element: LitElement, private host: DeskHost) {}

  private update() { this.element.requestUpdate(); }
  get waiting() { return this.list?.filter(p => p.status === 'waiting') ?? []; }
  start() {
    const hass = this.host.hass;
    if (this.started || !hass?.user?.is_admin) return;
    this.started = true;
    const receive = ({ proposals }: { proposals: Proposal[] }) => {
      if (!Array.isArray(proposals)) return;
      this.list = proposals;
      // Decided or withdrawn from elsewhere: there is nothing left to answer here.
      const now = this.open && proposals.find(p => p.id === this.open!.info.id);
      if (this.open && !this.busy && now?.status !== this.open.info.status) this.close();
      this.update();
    };
    const socket = hass.connection as Socket, going = ++this.going;
    // An older integration knows nothing of proposals: the Studio simply shows none.
    if (socket.subscribeMessage) void socket.subscribeMessage(receive, { type: 'mp_glass/proposals/subscribe' }).then(stop => { if (going === this.going) this.stop = stop; else void stop(); }, () => undefined);
    else void hass.callWS<{ proposals: Proposal[] }>({ type: 'mp_glass/proposals/list' }).then(receive, () => undefined);
  }
  finish() { this.going++; this.started = false; void this.stop?.(); this.stop = undefined; }
  close = () => { this.open = undefined; this.failure = undefined; this.refusing = false; this.note = ''; this.left.clear(); this.shownGroup = undefined; this.view = 'after'; this.update(); };
  look = async (info: Proposal) => {
    if (this.busy || !this.host.hass) return;
    this.close(); this.busy = true; this.update();
    try {
      const { hass } = this.host, { base, project, extras = [] } = await hass.callWS<{ base: ProjectConfig; project: ProjectConfig; extras?: Extra[] }>({ type: 'mp_glass/proposals/get', proposal_id: info.id }), a = completeProject(parseProject(base)), b = completeProject(parseProject(project));
      const asked = info.status === 'waiting' ? extras : reversed(extras), beside = await readBeside(hass, asked);
      this.open = { info, ...(info.status === 'waiting' ? { base: a, target: b } : { base: b, target: a }), extras: asked, beside };
    } catch { this.failure = tr('Cette proposition ne peut pas être ouverte.'); }
    finally { this.busy = false; this.update(); }
  };

  /** The house with what is kept of the proposal, over what it is now. */
  private result() {
    const current = this.host.response?.project;
    if (!this.open || !current) return undefined;
    const key = [current, this.open, [...this.left].join('|')];
    if (!this.merged || key.some((k, i) => k !== this.merged!.key[i])) this.merged = { key, project: applyProposal(current, this.open.base, this.open.target, c => !this.left.has(c.group)), changes: proposalChanges(this.open.base, this.open.target, current) };
    return this.merged;
  }
  private get parts(): ExtraPart[] { return this.open ? extraParts(this.open.extras, this.open.beside) : []; }
  /** The part on show: the one touched, else a level of the plan, else a scene. */
  private get onShow() { return this.shownGroup ?? this.result()?.changes.find(c => c.area === 'floor')?.group ?? this.parts.find(p => p.group.startsWith('scene:'))?.group ?? 'home'; }
  /** The scene to see on the house, as it is or as it would be. */
  get targets(): readonly SceneTarget[] {
    const scene = this.open?.extras.find(e => e.kind === 'scene' && `scene:${e.id}` === this.onShow);
    return scene?.kind === 'scene' ? (this.view === 'after' ? scene.after : scene.before)?.entities ?? NOTHING : NOTHING;
  }
  /** What the preview shows in place of the project being edited. */
  get shown(): ProjectConfig | undefined { return this.view === 'after' ? this.result()?.project : undefined; }
  /** The level to show instead of the home page, and the room when it is the only one that changes. */
  level(project: ProjectConfig): { plan?: SpatialPlan; room: string; name: string } | undefined {
    const changes = this.result()?.changes ?? [], group = this.shownGroup ?? changes.find(c => c.area === 'floor')?.group;
    if (!group?.startsWith('floor:')) return undefined;
    const id = group.slice(6), floor = project.spatial?.floors.find(f => f.id === id), rooms = changes.filter(c => c.group === group && c.path[3] === 'rooms');
    if (!floor) return { room: '', name: this.floorName(id) };
    return { plan: this.alone(floor), room: rooms.length === 1 && changes.filter(c => c.group === group).length === 1 && floor.rooms.some(r => r.id === rooms[0]!.path[4]) ? rooms[0]!.path[4]! : '', name: floor.name };
  }
  /** One plan object per level, so that the 3D view is built again only when the level changes. */
  private plans = new WeakMap<object, SpatialPlan>();
  private alone(floor: SpatialPlan['floors'][number]) {
    let plan = this.plans.get(floor);
    if (!plan) { const alone = { ...floor }; delete alone.buildingId; delete alone.shift; this.plans.set(floor, plan = { version: 1, enabled: true, floors: [alone] }); }
    return plan;
  }
  private floorName(id: string) { return [this.open?.target, this.open?.base, this.host.response?.project].flatMap(p => p?.spatial?.floors ?? []).find(f => f.id === id)?.name ?? id; }

  private async decide(kind: 'accept' | 'take_back' | 'refuse') {
    const { hass } = this.host, open = this.open;
    if (!hass || !open || this.busy) return;
    this.busy = true; this.failure = undefined; this.update();
    let guest: GuestShape | undefined;
    try {
      if (kind === 'refuse') await hass.callWS({ type: 'mp_glass/proposals/refuse', proposal_id: open.info.id, note: this.note.trim() });
      else {
        // The edits in progress are saved on their own first: taking the proposal back later will not take them too.
        if (!await this.host.settle()) return;
        const project = parseProject(this.result()!.project), kept = this.parts.filter(p => !this.left.has(p.group)).flatMap(p => p.extras), { done, undo } = await applyExtras(hass, kept);
        let saved: ProjectResponse;
        guest = kind === 'accept' ? kept.find(e => e.kind === 'guest')?.after as GuestShape | undefined : undefined;
        try { saved = await hass.callWS<ProjectResponse>({ type: `mp_glass/proposals/${kind}`, proposal_id: open.info.id, revision: this.host.response!.revision, project, ...(kind === 'accept' && kept.length ? { extras: [...done, ...(guest ? [{ kind: 'guest', after: guest }] : [])] } : {}) }); }
        catch (error) { await undo(); throw error; }
        await this.host.take(saved);
      }
      const status = kind === 'refuse' ? 'refused' : kind === 'accept' ? 'accepted' : 'taken_back';
      this.list = this.list?.map(p => p.id === open.info.id ? { ...p, status, reversible: status === 'accepted', decided: Date.now() / 1000 } : p);
      this.close();
      if (guest) this.host.invite(guest);
    } catch (error) {
      const code = (error as { code?: string } | undefined)?.code;
      if (code === 'conflict') { await this.host.reload(); open.beside = await readBeside(hass, open.extras).catch(() => open.beside); this.failure = tr('La maison vient de changer ailleurs. Vérifiez encore l’aperçu, puis décidez.'); }
      else this.failure = code === undefined || code === 'invalid_project' ? tr('Ces changements ne vont pas les uns sans les autres : gardez-les tous, ou refusez.') : code === 'already_decided' || code === 'unknown_proposal' ? tr('Cette proposition a déjà reçu une réponse.') : tr('La réponse n’a pas pu être enregistrée. Réessayez.');
    } finally { this.busy = false; this.update(); }
  }

  // ——— What the page shows ———
  page(): TemplateResult {
    return this.open ? this.detail(this.open) : this.overview();
  }
  private overview() {
    const decided = this.list?.filter(p => p.status !== 'waiting') ?? [], words: Record<string, MessageKey> = { accepted: 'Acceptée', refused: 'Refusée', taken_back: 'Annulée' };
    return html`<div class="panel-head"><h2>${tr('Propositions')}</h2><p>${tr('Ce que Claude vous propose. Rien ne change sans votre accord.')}</p></div>
      ${this.failure ? html`<p class="error" role="alert">${this.failure}</p>` : nothing}
      ${this.waiting.length ? html`<div class="lines proposals">${this.waiting.map(p => html`<button class="line" ?disabled=${this.busy} @click=${() => void this.look(p)}><span>${p.title}<small>${this.when(p)}</small></span><b>${tr('Voir')}</b></button>`)}</div>`
        : html`<p>${tr('Aucune proposition n’attend.')}</p><p class="hint">${tr('Demandez à Claude, par exemple : « Meuble le salon de mon plan 3D », ou « Donne à Nexus une ambiance plus chaude ». Sa proposition arrive ici.')}</p>`}
      ${decided.length ? html`<h3>${tr('Déjà décidées')}</h3><div class="lines">${decided.map(p => html`<div class="line"><span>${p.title}<small>${tr(words[p.status]!)} · ${this.date(p.decided ?? p.created)}</small></span>${p.reversible ? html`<button ?disabled=${this.busy} aria-label=${`${tr('Revenir à avant')} · ${p.title}`} @click=${() => void this.look(p)}>${tr('Revenir à avant')}</button>` : nothing}</div>`)}</div>` : nothing}`;
  }
  private date = (seconds: number) => new Date(seconds * 1000).toLocaleString(locale(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  private when = (p: Proposal) => `${p.author} · ${this.date(p.created)}`;
  private detail({ info }: Opened) {
    const back = info.status !== 'waiting', { changes } = this.result() ?? { changes: [] }, groups = new Map<string, ProposalChange[]>();
    for (const c of changes) groups.set(c.group, [...groups.get(c.group) ?? [], c]);
    const parts = this.parts, count = groups.size + parts.length, several = count > 1, kept = [...groups.keys(), ...parts.map(p => p.group)].filter(g => !this.left.has(g)).length, shown = this.onShow;
    const turn = (view: 'before' | 'after') => () => { this.view = view; this.update(); };
    return html`<button class="back" @click=${this.close}>‹ ${tr('Propositions')}</button>
      <div class="panel-head"><h2>${back ? tr('Revenir à avant') : info.title}</h2><p>${back ? info.title : this.when(info)}</p></div>
      ${back ? html`<p>${tr('Seul ce que cette proposition avait apporté est retiré. Ce que vous avez changé depuis reste.')}</p>` : info.message ? html`<p class="said">${info.message}</p>` : nothing}
      ${count ? html`<div class="words" role="group" aria-label=${tr('Aperçu')}><button aria-pressed=${this.view === 'before'} @click=${turn('before')}>${tr('Maintenant')}</button><button aria-pressed=${this.view === 'after'} @click=${turn('after')}>${back ? tr('Une fois annulé') : tr('Avec ce changement')}</button></div>
        <div class="parts">${[...groups].map(([group, list]) => this.part(group, group.startsWith('floor:') ? this.floorName(group.slice(6)) : list.every(c => c.path[1] === 'voice') ? tr('Voix') : tr(AREAS[list[0]!.area as keyof typeof AREAS]), group.startsWith('floor:') ? group : 'home', this.words(group, list), list.some(c => c.conflict), shown, several))}
          ${parts.map(p => this.part(p.group, extraName(p), p.group.startsWith('scene:') ? p.group : '', extraWords(p, this.host.hass), p.conflict, shown, several))}</div>` : html`<p>${tr('Votre maison est déjà ainsi : il n’y a rien à changer.')}</p>`}
      ${this.failure ? html`<p class="error" role="alert">${this.failure}</p>` : nothing}
      <div class="decide">${this.refusing ? html`<label>${tr('Un mot pour Claude (facultatif)')}<input maxlength="300" .value=${this.note} @input=${(e: Event) => { this.note = (e.target as HTMLInputElement).value; }}></label>
          <div class="answers"><button class="primary" ?disabled=${this.busy} @click=${() => void this.decide('refuse')}>${tr('Refuser')}</button><button @click=${() => { this.refusing = false; this.update(); }}>${tr('Annuler')}</button></div>`
        : html`<div class="answers">${count ? html`<button class="primary" ?disabled=${this.busy || !kept} @click=${() => void this.decide(back ? 'take_back' : 'accept')}>${back ? tr('Revenir à avant') : kept < count ? tr('Accepter ce qui est coché') : tr('Accepter')}</button>` : nothing}
          ${back ? nothing : html`<button ?disabled=${this.busy} @click=${() => { this.refusing = true; this.update(); }}>${tr('Refuser')}</button>`}</div>`}</div>`;
  }
  /** One part of the proposal: what it is, in words, whether it is kept, and a touch to see it. */
  private part(group: string, name: string, target: string, lines: (string | TemplateResult)[], clash: boolean, shown: string, several: boolean) {
    const on = !this.left.has(group);
    const toggle = () => { if (on) this.left.add(group); else this.left.delete(group); this.update(); };
    return html`<div class=${`part ${on ? '' : 'off'}`} role="group" aria-label=${name}><div class="part-head">${target ? html`<button class="see" aria-pressed=${shown === target} title=${tr('Voir dans l’aperçu')} @click=${() => { this.shownGroup = target; this.update(); }}>${name}</button>` : html`<strong>${name}</strong>`}${several ? html`<label class="switch"><input type="checkbox" aria-label=${tr('Garder : {name}', { name })} .checked=${on} @change=${toggle}></label>` : nothing}</div>
      <ul>${lines.slice(0, LINES).map(line => html`<li>${line}</li>`)}${lines.length > LINES ? html`<li><details><summary>${tr('et {n} autre|et {n} autres', { n: lines.length - LINES })}</summary><ul>${lines.slice(LINES).map(line => html`<li>${line}</li>`)}</ul></details></li>` : nothing}</ul>
      ${clash ? html`<p class="clash">${tr('Changé aussi dans la maison depuis : accepter remplace ce changement.')}</p>` : nothing}</div>`;
  }
  private words(group: string, list: ProposalChange[]): (string | TemplateResult)[] {
    if (group.startsWith('floor:')) {
      const id = group.slice(6), now = this.host.response!.project.spatial?.floors.find(f => f.id === id), next = this.open!.target.spatial?.floors.find(f => f.id === id);
      if (!now || !next) return [tr(next ? 'Nouveau niveau : {n} pièce|Nouveau niveau : {n} pièces' : 'Niveau retiré : {n} pièce|Niveau retiré : {n} pièces', { n: (next ?? now)?.rooms.length ?? 0 })];
      return list.map(c => {
        const before = c.before as SpatialRoom, after = c.after as SpatialRoom;
        if (c.path[3] !== 'rooms') return typeof c.after === 'number' || c.path[3] === 'name' ? html`${tr(FIELDS[c.path[3]!]!)} : ${this.value(c.before)} → ${this.value(c.after)}` : tr(FIELDS[c.path[3]!]!);
        return c.kind === 'add' ? tr('{name} : nouvelle pièce', { name: after.name }) : c.kind === 'remove' ? tr('{name} : pièce retirée', { name: before.name }) : `${before.name} : ${roomWords(before, after)}`;
      });
    }
    return list.map(c => {
      const key = c.path.at(-1)!, both = html`${this.value(c.before)} → ${this.value(c.after)}`;
      if (c.area === 'name') return html`${both}`;
      if (c.area === 'appearance') return html`${tr(LABELS[key as keyof AppearanceConfig] ?? 'Apparence')}${this.plain(c) ? html` : ${both}` : nothing}`;
      if (c.area === 'devices') { const o = (c.after ?? {}) as { name?: string; areaId?: string; hidden?: boolean }, was = (c.before ?? {}) as typeof o, room = this.host.areas.find(a => a.area_id === o.areaId)?.name; return `${this.host.deviceName(key)} : ${[o.name !== was.name ? (o.name ? tr('s’appellera « {name} »', { name: o.name }) : tr('nom d’origine')) : '', o.areaId !== was.areaId ? room ?? tr('pièce d’origine') : '', o.hidden !== was.hidden ? (o.hidden ? tr('masqué') : tr('affiché')) : ''].filter(Boolean).join(', ') || tr('détails')}`; }
      if (c.area === 'interface') { const name = ((c.after ?? c.before) as { name?: string })?.name; if (c.path[1] === 'voice') return `${tr('Voix de la maison')} : ${this.voice(c.after as HouseVoice | undefined)}`; return c.path[1] === 'version' ? tr(c.after === 2 ? 'Nouveau Nexus activé' : 'Première interface') : c.kind === 'add' ? tr('{name} : nouvel écran', { name: name ?? key }) : c.kind === 'remove' ? tr('{name} : écran retiré', { name: name ?? key }) : `${name ?? key} : ${tr('détails')}`; }
      if (c.area === 'plan') return tr(({ enabled: c.after ? 'Plan 3D affiché' : 'Plan 3D masqué', site: 'Plan du terrain', buildings: 'Maisons du domaine', order: 'Ordre des niveaux' } as Record<string, MessageKey>)[c.path[1]!] ?? 'Plan 3D');
      if (c.area === 'presence') { const states = this.host.hass?.states ?? {}, person = c.path.length > 2 ? states[key]?.attributes.friendly_name : undefined; return typeof person === 'string' ? person : c.path.length > 2 ? tr('Appareils suivis') : tr(PRESENCE[key] ?? 'Présence et localisation'); }
      return tr('Affichez et ordonnez les destinations principales');
    });
  }
  private voice(v?: HouseVoice) { return !v ? tr('Au choix de chaque écran') : v.speak === 'off' ? tr('Muette') : v.speak === 'device' ? tr('Voix de l’appareil') : [String(this.host.hass?.states[v.engine ?? '']?.attributes.friendly_name ?? v.engine), v.effect === 'holo' ? tr('Effet hologramme') : ''].filter(Boolean).join(', '); }
  private plain = (c: ProposalChange) => [c.before, c.after].every(v => v === undefined || ['string', 'number', 'boolean'].includes(typeof v)) && !(c.before === undefined && c.after === undefined);
  private value(v: unknown): string | TemplateResult {
    if (v === undefined) return tr('d’origine');
    if (typeof v === 'boolean') return v ? tr('oui') : tr('non');
    if (typeof v === 'number') return v.toLocaleString(locale(), { maximumFractionDigits: 2 });
    const text = String(v), photo = libraryWallpaper(text);
    if (HEX.test(text)) return html`<i class="tint" style=${`--sw:${text}`} role="img" aria-label=${text}></i>`;
    return photo ? tr(photo.name) : /^[a-f0-9]{32}$/.test(text) ? tr('photo importée') : WORDS[text] ? tr(WORDS[text]) : text.length > 60 ? `${text.slice(0, 57)}…` : text;
  }
}
/** Choices the project keeps as a code, in the words of their page. */
const WORDS: Record<string, MessageKey> = { hologram: 'oui', compact: 'Compact', comfortable: 'Confortable', standard: 'Standard', spacious: 'Spacieux', tile: 'Tuile', orb: 'Cercle', minimal: 'Minimal', elegant: 'Élégante', modern: 'Moderne', soft: 'Douce', left: 'Gauche', center: 'Centre', right: 'Droite' };
const PRESENCE: Record<string, MessageKey> = { enabled: 'Afficher la présence Bluetooth sur le plan', mode: 'Regroupement', hiddenKinds: 'Types d’appareils', showNames: 'Noms sur les marqueurs', showPhotos: 'Photos des personnes', distance: 'Distance estimée du récepteur', size: 'Taille des marqueurs', opacity: 'Opacité des marqueurs', motion: 'Animer les déplacements', settle: 'Attente avant un changement de pièce', priority: 'Appareil qui situe la personne en priorité', identities: 'Afficher les identités', guest: 'Mode invité : tout anonymiser', audience: 'Comptes qui voient la présence' };
