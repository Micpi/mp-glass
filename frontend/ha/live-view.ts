import { composeDashboard } from '../strategy';
import { tr } from '../i18n';
import { HARegistryReader, readProject, type Hass } from './client';
import { screenFeed } from './screen-feed';

type Dashboard = ReturnType<typeof composeDashboard>;
type Page = Dashboard['views'][number];
interface ViewConfig {
  path: string;
  mp_live: { revision: number; deployed?: boolean; debug: boolean; page?: Page };
}
type Card = HTMLElement & { hass: Hass; setConfig(config: Page['cards'][number]): void };
type View = HTMLElement & { hass: Hass; cards: Card[]; setConfig(config: Page): void };

async function rebuild(hass: Hass, debug: boolean) {
  const record = await readProject(hass);
  if (record.deployed === false && !hass.user?.is_admin) return { revision: record.revision, dashboard: undefined };
  const registry = await HARegistryReader.read(hass);
  return { revision: record.revision, dashboard: composeDashboard(registry, record, debug) };
}

// Share the latest rebuilt dashboard with other pages on the same connection.
// Re-entering a tab after a save must not download the plan again.
const dashboards = new WeakMap<object, { key: string; promise: ReturnType<typeof rebuild> }>();
function readDashboard(hass: Hass, revision: number, debug: boolean) {
  const key = JSON.stringify([revision, debug, hass.user?.id, hass.user?.is_admin]);
  const existing = dashboards.get(hass.connection);
  if (existing?.key === key) return existing.promise;
  const promise = rebuild(hass, debug);
  dashboards.set(hass.connection, { key, promise });
  const done = () => {
    if (dashboards.get(hass.connection)?.promise === promise) dashboards.delete(hass.connection);
  };
  void promise.then(result => {
    if (!result.dashboard || result.revision < revision) done();
  }, done);
  return promise;
}

/** Stable Lovelace view. The inner dashboard keeps its open panels and local controls across Studio saves. */
export class LiveDashboardView extends HTMLElement {
  private root = this.attachShadow({ mode: 'open' });
  private source?: Hass;
  private config?: ViewConfig;
  private view?: View;
  private feed?: ReturnType<typeof screenFeed>;
  private detach?: () => void;
  private revision = -1;
  private request = 0;
  private loading?: number;
  private retry?: number;
  private cardsByEntity = new Map<string, Card>();

  setConfig(config: ViewConfig) {
    this.cancel();
    this.config = config;
    this.revision = -1;
    this.bind();
  }

  get hass() { return this.source; }
  set hass(value: Hass | undefined) {
    const changed = this.source?.connection !== value?.connection || this.source?.user?.is_admin !== value?.user?.is_admin;
    this.source = value;
    if (changed) this.bind();
    if (value && this.view) {
      this.view.hass = value;
      for (const card of this.cardsByEntity.values()) card.hass = value;
    }
  }

  connectedCallback() {
    Object.assign(this.style, { display: 'block', flex: '1 1 100%', width: '100%', minWidth: '0' });
    this.bind();
  }
  disconnectedCallback() {
    this.cancel();
    this.detach?.();
    this.detach = undefined;
    this.feed = undefined;
  }
  private cancel() {
    this.request++;
    this.loading = undefined;
    clearTimeout(this.retry);
  }
  private bind() {
    const hass = this.source;
    if (!this.isConnected || !this.config || !hass) return;
    const feed = screenFeed(hass.connection);
    if (feed !== this.feed) {
      this.cancel();
      this.detach?.();
      this.feed = feed;
      this.detach = feed.watch(this.sync);
    }
    this.sync();
  }
  private draft() {
    this.cancel();
    if (this.source) dashboards.delete(this.source.connection);
    this.revision = -1;
    this.view = undefined;
    this.cardsByEntity.clear();
    const notice = document.createElement('p');
    notice.setAttribute('role', 'status');
    notice.style.cssText = 'padding:24px;text-align:center';
    notice.textContent = tr('Votre installateur finalise la configuration. Le dashboard sera disponible très bientôt.');
    this.root.replaceChildren(notice);
  }
  private sync = () => {
    const hass = this.source, feed = this.feed, config = this.config;
    if (!this.isConnected || !hass || !feed || !config) return;
    const initial = config.mp_live;
    if ((feed.deployed ?? initial.deployed) === false && !hass.user?.is_admin) {
      this.draft();
      return;
    }
    const wanted = feed.configRevision ?? initial.revision;
    if (this.revision >= wanted && this.view) return;
    if (this.loading === wanted) return;
    this.cancel();
    if (this.revision < 0 && initial.page && initial.revision >= wanted) {
      this.show(initial.page, initial.revision);
      return;
    }
    this.loading = wanted;
    const token = this.request;
    void readDashboard(hass, wanted, initial.debug && !!hass.user?.is_admin).then(({ dashboard, revision }) => {
      if (token !== this.request) return;
      if (revision < wanted) throw new Error('stale_project');
      if (!dashboard) { this.draft(); return; }
      const page = dashboard.views.find(v => v.path === config.path) ?? dashboard.views[0]!;
      this.show(page, revision);
    }).catch(() => {
      if (token !== this.request) return;
      // The integration may be restarting. Keep the last working view until the new read succeeds.
      this.retry = window.setTimeout(() => { this.loading = undefined; this.sync(); }, 3000);
    });
  };

  private show(page: Page, revision: number) {
    const tag = page.type.replace('custom:', '');
    const view = this.view?.localName === tag ? this.view : document.createElement(tag) as View;
    const cards = new Map<string, Card>();
    if (tag === 'mp-glass-view-v5') {
      for (const config of page.cards) {
        const name = config.type.replace('custom:', '');
        const previous = this.cardsByEntity.get(config.entity);
        const card = previous?.localName === name ? previous : document.createElement(name) as Card;
        card.setConfig(config);
        card.hass = this.source!;
        cards.set(config.entity, card);
      }
    }
    this.cardsByEntity = cards;
    view.cards = [...cards.values()];
    view.setConfig(page);
    view.hass = this.source!;
    if (this.view !== view) this.root.replaceChildren(view);
    this.view = view;
    this.revision = revision;
    this.loading = undefined;
  }
}
