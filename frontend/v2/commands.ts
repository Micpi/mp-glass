import { html, nothing, type ReactiveController, type ReactiveControllerHost } from 'lit';
import { tr } from '../i18n';
import type { DashboardConnection } from '../ha/connection';

interface Pending {
  name: string;
  deadline: number;
  waiting: number;
  visible: boolean;
  confirmed?: () => boolean;
  accepted: boolean;
}

/** Command feedback lives outside the panel so closing the panel cannot hide a failure. */
export class Commands implements ReactiveController {
  private pending = new Set<Pending>();
  private notice?: { name: string; message: string; retry?: () => void };
  constructor(private host: ReactiveControllerHost, private link: DashboardConnection) {
    host.addController(this);
  }
  private finish(item: Pending) {
    clearTimeout(item.deadline);
    clearTimeout(item.waiting);
    this.pending.delete(item);
    this.host.requestUpdate();
  }
  hostUpdate() {
    for (const item of this.pending) {
      if (item.accepted && item.confirmed?.()) this.finish(item);
    }
  }
  hostDisconnected() { this.reset(); }
  reset() {
    for (const item of this.pending) this.finish(item);
    this.notice = undefined;
  }
  async send(domain: string, service: string, data: Record<string, unknown>) {
    const hass = this.link.hass;
    if (!hass || !this.link.online) return;
    const ids = (Array.isArray(data.entity_id) ? data.entity_id : [data.entity_id]).filter((id): id is string => typeof id === 'string');
    const name = ids.slice(0, 3).map(id => String(hass.states[id]?.attributes.friendly_name ?? id)).join(', ') + (ids.length > 3 ? ` +${ids.length - 3}` : '') || domain;
    const light = domain === 'light' && ['turn_on', 'turn_off', 'toggle'].includes(service) && ids.length > 0;
    const goals = light ? ids.map(id => ({ id, state: service === 'turn_on' || (service === 'toggle' && hass.states[id]?.state === 'off') ? 'on' : 'off' })) : [];
    const item: Pending = {
      name, visible: false, accepted: false,
      confirmed: light ? () => goals.every(g => this.link.hass?.states[g.id]?.state === g.state) : undefined,
      waiting: window.setTimeout(() => { item.visible = true; this.host.requestUpdate(); }, 600),
      deadline: window.setTimeout(() => {
        this.notice = { name, message: tr('Délai dépassé. Vérifiez l’état avant toute nouvelle commande.') };
        this.finish(item);
      }, 10000),
    };
    this.pending.add(item);
    try {
      await hass.callService(domain, service, data);
      if (!this.pending.has(item)) return;
      item.accepted = true;
      if (!item.confirmed || item.confirmed()) this.finish(item);
    } catch (error) {
      if (!this.pending.has(item)) return;
      const failure = error as { code?: string; message?: string } | undefined;
      const denied = /unauthori[sz]ed|forbidden|permission|not allowed|denied|refus|403/i.test([failure?.code, failure?.message, typeof error === 'string' ? error : ''].join(' '));
      this.notice = {
        name, message: denied ? tr('Commande refusée. Vérifiez vos droits.') : tr('Échec de la commande. Vérifiez l’équipement.'),
        retry: !denied && light && service !== 'toggle' ? () => void this.send(domain, service, data) : undefined,
      };
      this.finish(item);
    }
  }
  render() {
    const waiting = [...this.pending].find(item => item.visible);
    const notice = this.notice;
    if (!notice && !waiting) return nothing;
    const dismiss = () => { this.notice = undefined; this.host.requestUpdate(); };
    return html`<div class="command-status panel glass" role=${notice ? 'alert' : 'status'} style="position:fixed;z-index:10000;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(92vw,520px);box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:12px;background:#102840;color:white;box-shadow:0 6px 30px #0006;pointer-events:${notice ? 'auto' : 'none'}">
      <div style="flex:1;overflow-wrap:anywhere;max-height:28vh;overflow:auto"><b>${notice?.name ?? waiting?.name}</b><br>${notice?.message ?? tr('En attente de confirmation…')}</div>
      ${notice?.retry ? html`<button class="btn" @click=${() => { dismiss(); notice.retry?.(); }}>${tr('Réessayer')}</button>` : nothing}
      ${notice ? html`<button class="ib" aria-label=${tr('Fermer')} @click=${dismiss}>×</button>` : nothing}
    </div>`;
  }
}
