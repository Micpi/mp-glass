import { html, nothing, type LitElement, type TemplateResult } from 'lit';
import type { Hass } from './ha/client';
import { locale, tr } from './i18n';
import { choice, toggle, valueOf } from './studio-controls';
import { createGuest, defaultUntil, endGuest, guestPassword, guestStatus, invite, listGuests, localInput, networkCheck, qrCode, removeGuest, type Guest, type GuestDraft, type Invitation } from './v2/guests';

const DASHBOARD = '/mp-glass/home';
export const newGuest = (): GuestDraft => ({ name: '', kind: 'temporary', profile: 'read', local_only: true, until: defaultUntil() });
interface Host { hass?: Hass; /** Where a guest lands: the MP Nexus dashboard. */ landing?: string }

/** The guests of the house. An invitation is made here, by the person who will hand it over: it is shown once and kept nowhere. */
export class GuestDesk {
  private list?: Guest[] | 'error';
  private asked = false; private busy = false; private failure?: string;
  private network?: Awaited<ReturnType<typeof networkCheck>>;
  private draft?: GuestDraft;
  private open = '';
  private shown?: { guest: string; invitation?: Invitation; password?: { username: string; password: string }; qr?: string; copied?: boolean };
  constructor(private element: LitElement, private host: Host) {}
  private update() { this.element.requestUpdate(); }

  private load() {
    const { hass } = this.host;
    if (!hass) return;
    this.asked = true;
    listGuests(hass).then(list => { this.list = list; this.update(); }, () => { this.list = 'error'; this.update(); });
  }
  private async act(work: (hass: Hass) => Promise<unknown>, failure: string) {
    const { hass } = this.host;
    if (!hass || this.busy) return;
    this.busy = true; this.failure = undefined; this.update();
    try { await work(hass); } catch { this.failure = failure; }
    this.busy = false; this.load(); this.update();
  }
  private invitation = (guest: { id: string; name: string }, mode: Invitation['mode']) => this.act(async hass => {
    const invitation = await invite(hass, guest.id, mode, location.origin, this.host.landing ?? DASHBOARD);
    this.shown = { guest: guest.name, invitation, qr: mode === 'qr' ? await qrCode(invitation.url) : undefined };
  }, tr('L’invitation n’a pas pu être créée.'));
  /** Fills the form with what an assistant suggested; the person still creates the guest. */
  prefill(draft: GuestDraft) { this.draft = draft; this.shown = undefined; this.failure = undefined; this.update(); }
  /** What was shown once is not kept behind another page. */
  leave() { this.shown = undefined; this.open = ''; }

  page(): TemplateResult {
    if (!this.asked) { this.load(); const { hass } = this.host; if (hass) void networkCheck(hass).then(result => { this.network = result; this.update(); }); }
    return this.shown ? this.handover(this.shown) : this.draft ? this.form(this.draft) : this.guests();
  }
  private time = (seconds: number) => new Date(seconds * 1000).toLocaleString(locale(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  private status(g: Guest, now: number) {
    const state = guestStatus(g, now);
    return state === 'ended' ? tr('Accès terminé') : state === 'invited' ? tr('Invitation en attente jusqu’à {time}', { time: new Date(g.invite!.expires * 1000).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }) }) : state === 'active' ? tr('Connecté sur {n} appareil|Connecté sur {n} appareils', { n: g.sessions }) : tr('Pas encore connecté');
  }
  private guests() {
    const list = this.list, now = Date.now() / 1000;
    const row = (g: Guest) => {
      const ended = guestStatus(g, now) === 'ended', until = g.kind === 'temporary' && g.until ? tr('jusqu’au {when}', { when: this.time(g.until) }) : tr('Permanent');
      return html`<details class=${`fold ${ended ? 'off' : ''}`} data-guest=${g.id} .open=${this.open === g.id} @toggle=${(e: Event) => { const on = (e.currentTarget as HTMLDetailsElement).open; if (on !== (this.open === g.id)) { this.open = on ? g.id : ''; this.update(); } }}>
        <summary><span>${g.name}<small>${this.status(g, now)}</small></span><b>${g.profile === 'read' ? tr('Lecture seule') : tr('Peut commander')}</b></summary>
        ${this.open === g.id ? html`<div class="controls"><p class="hint">${[until, g.local_only ? tr('Wi-Fi de la maison') : ''].filter(Boolean).join(' · ')}</p><div class="words">${ended
          ? html`<button class="drop" ?disabled=${this.busy} @click=${() => void this.act(hass => removeGuest(hass, g.id), tr('Home Assistant a refusé.'))}>${tr('Supprimer')}</button>`
          : html`<button ?disabled=${this.busy} @click=${() => void this.invitation(g, 'qr')}>${tr('QR code')}</button><button ?disabled=${this.busy} @click=${() => void this.invitation(g, 'link')}>${tr('Lien')}</button><button ?disabled=${this.busy} @click=${() => void this.act(async hass => { const password = await guestPassword(hass, g.id); this.shown = { guest: g.name, password, qr: await qrCode(location.origin) }; }, tr('Le mot de passe n’a pas pu être créé.'))}>${tr('Mot de passe')}</button>
            <button class="drop" ?disabled=${this.busy} @click=${() => void this.act(hass => endGuest(hass, g.id), tr('Home Assistant a refusé.'))}>${tr('Arrêter l’accès')}</button>`}</div></div>` : nothing}</details>`;
    };
    return html`<div class="panel-head"><h2>${tr('Invités')}</h2><p>${tr('Un accès pour une soirée, une semaine ou toujours, sans mot de passe à donner.')}</p></div>
      ${this.warning()}${this.problem()}
      ${list === undefined ? html`<p role="status">${tr('Chargement…')}</p>` : list === 'error' ? html`<p class="error">${tr('Les invités ne répondent pas. Mettez MP Nexus à jour dans HACS puis redémarrez Home Assistant.')}</p>`
        : list.length ? html`<div class="folds">${list.map(row)}</div>` : html`<p>${tr('Aucun invité pour le moment. Invitez une personne : elle scanne le QR code et arrive sur MP Nexus, sans mot de passe.')}</p>`}
      ${list === 'error' ? nothing : html`<button class="primary fit" @click=${() => { this.draft = newGuest(); this.failure = undefined; this.update(); }}>${tr('Inviter quelqu’un')}</button>`}
      <p class="hint">${tr('Chaque invité est un utilisateur Home Assistant, jamais administrateur. Une invitation ne sert qu’une fois : 15 minutes pour un QR code, 24 heures pour un lien. « Arrêter l’accès » le déconnecte partout.')}</p>`;
  }
  private problem() { return this.failure ? html`<p class="error" role="alert">${this.failure}</p>` : nothing; }
  private warning() { return this.network === 'proxy' ? html`<p class="notice update">${tr('Home Assistant vous voit comme connecté depuis la maison alors que vous passez par une adresse publique : « Wi-Fi de la maison seulement » ne protège pas ici. Réglez use_x_forwarded_for et trusted_proxies dans Home Assistant.')}</p>` : nothing; }
  private form(draft: GuestDraft) {
    const set = (part: Partial<GuestDraft>) => { this.draft = { ...draft, ...part }; this.update(); };
    const ready = !!draft.name.trim() && (draft.kind === 'permanent' || (draft.until ?? 0) > Date.now() / 1000);
    const create = () => this.act(async hass => {
      const guest = await createGuest(hass, { ...draft, name: draft.name.trim() });
      this.draft = undefined; this.open = guest.id;
      const invitation = await invite(hass, guest.id, 'qr', location.origin, this.host.landing ?? DASHBOARD);
      this.shown = { guest: guest.name, invitation, qr: await qrCode(invitation.url) };
    }, tr('Home Assistant a refusé la création de l’invité.'));
    return html`<button class="back" @click=${() => { this.draft = undefined; this.failure = undefined; this.update(); }}>‹ ${tr('Invités')}</button>
      <div class="panel-head"><h2>${tr('Inviter quelqu’un')}</h2><p>${tr('Jamais administrateur')}</p></div>
      <div class="controls"><label>${tr('Prénom ou nom')}<input maxlength="40" .value=${draft.name} @input=${(e: Event) => set({ name: valueOf(e) })}></label>
        <div class="pick-words"><span>${tr('Durée')}</span><div class="words" role="group" aria-label=${tr('Durée')}><button aria-pressed=${draft.kind === 'temporary'} @click=${() => set({ kind: 'temporary', until: draft.until ?? defaultUntil() })}>${tr('Temporaire')}</button><button aria-pressed=${draft.kind === 'permanent'} @click=${() => set({ kind: 'permanent' })}>${tr('Permanent')}</button></div></div>
        ${draft.kind === 'temporary' ? html`<label>${tr('Fin de l’accès')}<input type="datetime-local" .value=${localInput(draft.until ?? defaultUntil())} @change=${(e: Event) => { const at = Date.parse(valueOf(e)); if (Number.isFinite(at)) set({ until: at / 1000 }); }}></label>` : nothing}
        ${choice<Guest['profile']>(tr('Ce que la personne peut faire'), draft.profile, [['read', tr('Lecture seule')], ['user', tr('Peut commander')]], profile => set({ profile }))}
        <p class="hint">${draft.profile === 'user' ? tr('Home Assistant n’a pas de droits par appareil : cette personne pourra tout commander, y compris ouvrir la serrure et couper l’alarme, même ce que MP Nexus masque.') : tr('Voit l’état de la maison, ne peut rien commander.')}</p>
        ${toggle(tr('Wi-Fi de la maison seulement'), draft.local_only, local_only => set({ local_only }))}</div>
      ${draft.local_only ? this.warning() : nothing}${this.problem()}
      <button class="primary fit" ?disabled=${!ready || this.busy} @click=${() => void create()}>${tr('Créer et inviter')}</button>`;
  }
  /** Shown once, for the person to scan, copy or write down. */
  private handover(shown: NonNullable<GuestDesk['shown']>) {
    const { invitation, password } = shown, text = invitation?.url ?? password!.password;
    const copy = async () => { try { await navigator.clipboard.writeText(text); this.shown = { ...shown, copied: true }; this.update(); } catch { /* The text stays selectable. */ } };
    return html`<button class="back" @click=${() => { this.shown = undefined; this.update(); }}>‹ ${tr('Invités')}</button>
      <div class="panel-head"><h2>${shown.guest}</h2><p>${invitation ? tr('Valable une fois, jusqu’à {time}', { time: this.time(invitation.expires) }) : tr('Identifiants, affichés une seule fois')}</p></div>
      ${shown.qr ? html`<img class="qr" src=${shown.qr} alt=${invitation ? tr('QR code d’invitation') : tr('QR code de l’adresse de Home Assistant')}>` : nothing}
      ${invitation ? html`<label>${tr('Lien d’invitation')}<input readonly .value=${invitation.url} @focus=${(e: Event) => (e.target as HTMLInputElement).select()}></label>` : html`<div class="lines"><div class="line"><span>${tr('Nom d’utilisateur')}</span><b>${password!.username}</b></div><div class="line"><span>${tr('Mot de passe')}</span><b>${password!.password}</b></div></div>`}
      <button @click=${() => void copy()}>${shown.copied ? tr('Copié') : invitation ? tr('Copier le lien') : tr('Copier')}</button>
      <p class="hint">${invitation ? shown.qr ? tr('À scanner avec l’appareil photo du téléphone de l’invité.') : tr('Après usage, ce lien ne sert plus : une photo du QR code prise ensuite n’ouvre rien. Envoyez le lien seulement à cette personne.') : tr('Le QR code ouvre Home Assistant ; la personne s’y connecte avec ces identifiants. Un nouveau mot de passe remplace celui-ci.')}</p>`;
  }
}
