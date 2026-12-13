import { html, nothing, type ReactiveController, type ReactiveControllerHost } from 'lit';
import type { HAState } from '../../shared/models';
import { locale, tr } from '../i18n';
import type { Hass } from './client';

interface Connection {
  connected?: boolean;
  addEventListener?(event: string, handler: () => void): void;
  removeEventListener?(event: string, handler: () => void): void;
}

/** Never resume controls on a socket event alone. Read a fresh snapshot first. */
export class DashboardConnection implements ReactiveController {
  private socket?: Connection;
  private detach?: () => void;
  private phase: 'online' | 'offline' | 'loading' | 'failed' = 'online';
  private previous?: Hass['states'];
  private snapshot?: Hass;
  private lastSync?: Date;
  private attempt = 0;
  private deadline?: number;
  constructor(private host: ReactiveControllerHost, private source: () => Hass | undefined, private suspend?: () => void) {
    host.addController(this);
  }
  get online() { return this.phase === 'online' && this.socket?.connected !== false; }
  get hass() {
    const source = this.source();
    return this.snapshot && this.previous === source?.states && this.snapshot.connection === source?.connection ? this.snapshot : source;
  }
  hostConnected() { this.host.requestUpdate(); }
  hostDisconnected() {
    this.detach?.();
    this.detach = undefined;
    this.socket = undefined;
    this.cancel();
    if (this.phase === 'loading') this.phase = 'offline';
  }
  private cancel() {
    clearTimeout(this.deadline);
    this.attempt++;
  }
  private offline = () => {
    this.cancel();
    const wasOnline = this.phase === 'online';
    this.phase = 'offline';
    if (wasOnline) this.suspend?.();
    this.snapshot = undefined;
    this.host.requestUpdate();
  };
  private refresh = async () => {
    const hass = this.source();
    if (!hass || !this.socket || this.socket.connected === false || this.phase === 'loading' || this.phase === 'online') return;
    this.cancel();
    const attempt = this.attempt;
    this.phase = 'loading';
    this.host.requestUpdate();
    const fail = () => {
      if (attempt !== this.attempt) return;
      this.cancel();
      this.phase = 'failed';
      this.host.requestUpdate();
    };
    this.deadline = window.setTimeout(fail, 10000);
    try {
      const states = await hass.callWS<HAState[]>({ type: 'get_states' });
      if (attempt !== this.attempt) return;
      const current = this.source();
      if (!current || current.connection !== hass.connection || !Array.isArray(states) ||
          states.some(s => !s || typeof s.entity_id !== 'string' || typeof s.state !== 'string' || !s.attributes)) return fail();
      this.cancel();
      // Keep HA's object untouched. Its next live state map supersedes this one.
      this.previous = current.states;
      this.snapshot = { ...current, states: Object.fromEntries(states.map(s => [s.entity_id, s])) };
      this.phase = 'online';
      this.lastSync = new Date();
      this.host.requestUpdate();
    } catch { fail(); }
  };
  hostUpdate() {
    const hass = this.source(), socket: Connection | undefined = hass?.connection;
    if (this.socket !== socket) {
      this.cancel();
      this.detach?.();
      this.detach = undefined;
      this.snapshot = undefined;
      this.socket = socket;
      if (this.phase === 'loading') this.phase = 'offline';
      if (socket) {
        const events = ['ready', 'reconnected', 'disconnected'];
        let listening = true;
        const handlers = events.map(event => () => {
          if (!listening) return;
          if (event === 'disconnected' || socket.connected === false) this.offline();
          else void this.refresh();
        });
        events.forEach((event, i) => socket.addEventListener?.(event, handlers[i]!));
        this.detach = () => {
          listening = false;
          events.forEach((event, i) => socket.removeEventListener?.(event, handlers[i]!));
        };
        if (this.phase !== 'online') void this.refresh();
      }
    }
    if (socket?.connected === false && this.phase !== 'offline') this.offline();
    if (this.online && hass && this.previous !== hass.states) {
      this.snapshot = undefined;
      this.previous = hass.states;
      this.lastSync = new Date();
    }
  }
  status() {
    const time = this.lastSync?.toLocaleTimeString(locale());
    return html`<section role="alert" class="connection-status" style="box-sizing:border-box;display:grid;place-content:center;text-align:center;padding:20px;gap:14px;min-height:min(100dvh, var(--mp-app-height,100dvh));color:#fff;background:radial-gradient(ellipse at top,#163a57,#081320)">
      <strong style="font-size:clamp(18px,2vw,30px);color:#ffd39e">${this.phase === 'loading' ? tr('Actualisation des états…') : this.phase === 'failed' ? tr('Impossible d’actualiser les états.') : tr('Connexion interrompue, reconnexion…')}</strong>
      <span>${tr('Commandes suspendues')}</span>
      ${time ? html`<span>${tr('Dernière synchronisation à {time}', { time })}</span>` : nothing}
      ${this.phase === 'failed' ? html`<button class="btn" style="min-height:44px" @click=${this.refresh}>${tr('Réessayer')}</button>` : nothing}
    </section>`;
  }
}
