import { MPDiscoveryEngine } from '../shared/discovery';
import { MPDashboardComposer } from '../shared/presentation';
import { HARegistryReader, readProject, type Hass, type ProjectResponse } from './ha/client';
import { loadScene } from './spatial/viewer';
import { followHass, languageReady, tr } from './i18n';
import type { Snapshot } from '../shared/models';

export function composeDashboard(snapshot: Snapshot, { project, version }: ProjectResponse, debug: boolean) {
  return MPDashboardComposer.compose(MPDiscoveryEngine.discover(snapshot, project), project, debug, tr('Inventaire'),
    { lights: tr('Lumières'), rooms: tr('Pièces'), media: tr('Multimédia'), plus: tr('Plus') }, version);
}

/** Codes answered while the MP Nexus integration is still starting or reloading. */
const NOT_READY = ['unknown_command', 'not_loaded'];
/** Waits for the integration rather than failing: Home Assistant keeps its loading screen meanwhile. */
async function readProjectWhenReady(hass: Hass) {
  for (let attempt = 1; ; attempt++) {
    try { return await readProject(hass); }
    catch (error) {
      if (!NOT_READY.includes((error as { code?: string })?.code ?? '')) throw error;
      if (attempt === 10) throw new Error(tr('MP Nexus n’est pas chargé dans Home Assistant. Vérifiez l’intégration dans Paramètres → Appareils et services, puis rechargez la page.'));
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
}
/** Registries whose change regenerates a strategy dashboard, as Home Assistant does by default. */
const REGISTRIES = ['entities', 'devices', 'areas', 'floors'];
let generated = false;
let healed = false;
export class MPGlassStrategy extends HTMLElement {
  static getCreateSuggestions() { return { title: 'MP Nexus', icon: 'mdi:view-dashboard' }; }
  /** Registered after Home Assistant gave up waiting for it, the strategy replaces the timeout error once (see the bootstrap). */
  static shouldRegenerate(_config: unknown, oldHass: Record<string, unknown>, newHass: Record<string, unknown>) {
    if (!generated && !healed) return healed = true;
    return REGISTRIES.some(key => oldHass[key] !== newHass[key]);
  }
  static async generate(config: { debug?: boolean }, hass: Hass) {
    generated = true;
    followHass(hass);
    // The house is made ready while Home Assistant answers. Without WebGL or offline, the page says so itself.
    void loadScene().catch(() => undefined);
    const [snapshot, record] = await Promise.all([HARegistryReader.read(hass), readProjectWhenReady(hass), languageReady()]);
    const { project, deployed, revision } = record;
    const debug = !!config.debug && !!hass.user?.is_admin;
    const draft = deployed === false && !hass.user?.is_admin;
    if (typeof (hass.connection as { subscribeMessage?: unknown })?.subscribeMessage === 'function') {
      // HA owns the routes. Reserve subviews that a later save can make available
      // (switching interface, exposing inventory or assigning a device to an empty area).
      const dashboard = draft ? undefined : composeDashboard(snapshot, record, debug);
      const pages = new Map(dashboard?.views.map(view => [view.path, view]));
      const paths = new Set([...pages.keys(), 'home', 'lights', 'rooms', 'media', 'plus', 'inventory', 'info',
        ...snapshot.areas.map(area => `area-${area.area_id}`)]);
      return { title: project.project.name, views: [...paths].map(path => {
        const page = pages.get(path);
        return { type: 'custom:mp-nexus-live-view', path, title: page?.title ?? project.project.name,
          icon: page?.icon ?? 'mdi:home', subview: path !== 'home', cards: [],
          mp_live: { revision, deployed, debug, page: page ?? pages.get('home') } };
      }) };
    }
    // Draft: users other than administrators see a placeholder; administrators keep the real dashboard to check it.
    if (deployed === false && !hass.user?.is_admin) {
      return { title: project.project.name, views: [{ title: project.project.name, path: 'home', icon: 'mdi:wrench-clock', panel: false, cards: [{ type: 'markdown', content: `## ${tr('Dashboard en préparation')}\n\n${tr('Votre installateur finalise la configuration. Le dashboard sera disponible très bientôt.')}` }] }] };
    }
    return composeDashboard(snapshot, record, debug);
  }
}
