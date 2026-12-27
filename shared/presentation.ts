import type { CardDefinition, LogicalDevice, MPHomeGraph, ProjectConfig } from './models';
import { defaultSpatialPlan, examplePlan, withoutHidden } from './spatial';
import { resolvePlan } from './rooms';
import { interfaceVersion } from './project';

export class MPCardRegistry {
  private definitions: CardDefinition[] = [];
  register(definition: CardDefinition) {
    if (this.definitions.some(d => d.type === definition.type)) throw new Error('duplicate_card');
    this.definitions.push(definition);
  }
  resolve(device: LogicalDevice): CardDefinition {
    const category = device.presentation ?? device.category;
    const candidates = this.definitions.filter(d => d.categories.includes(category) && d.requires.every(c => device.capabilities.some(b => b.capability === c)));
    const selected = candidates.sort((a,b) => b.priority - a.priority || (a.type < b.type ? -1 : 1))[0];
    const fallback = this.definitions.find(d => d.type === 'custom:mp-glass-generic-v4');
    if (!selected && !fallback) throw new Error('missing_fallback');
    return selected ?? fallback!;
  }
}

export const cardRegistry = new MPCardRegistry();
cardRegistry.register({ type: 'custom:mp-glass-light-v4', categories: ['light'], requires: ['POWER'], priority: 100, variants: ['compact','standard','spacious'] });
cardRegistry.register({ type: 'custom:mp-glass-generic-v4', categories: ['generic'], requires: [], priority: 0, variants: ['standard'] });

export class MPPresentationResolver {
  static resolve(device: LogicalDevice) { return { card: cardRegistry.resolve(device), evidence: device.evidence, capabilities: device.capabilities }; }
}

export class MPDashboardComposer {
  /** `inventoryTitle` and `titles` name the views in the interface language, which the frontend knows. */
  static compose(graph: MPHomeGraph, project: ProjectConfig, debug = false, inventoryTitle = 'Inventory', titles: { lights: string; rooms: string; media?: string; plus?: string } = { lights: 'Lumières', rooms: 'Pièces' }, installedVersion?: string) {
    // MP Nexus v2 draws every page in its own view, the plan beside each one on a large screen.
    const v2 = interfaceVersion(project) === 2;
    const visible = graph.devices.filter(d => !d.hidden && !d.disabled);
    const devices = visible.filter(d => d.category !== 'generic');
    const lights = devices.filter(d => d.category === 'light');
    const inventory = visible.filter(d => d.category === 'generic');
    const cards = (items: LogicalDevice[]) => items.map(d => ({
      type: cardRegistry.resolve(d).type,
      entity: d.entityId,
      name: d.name,
      preset: project.appearance.preset,
      appearance: project.appearance,
      debug,
    }));
    const areas = graph.areas
      .filter(a => devices.some(d => d.areaId === a.area_id))
      .map(a => {
        const members = devices.filter(d => d.areaId === a.area_id);
        return {
          id: a.area_id,
          name: a.name,
          icon: a.icon ?? undefined,
          picture: a.picture ?? undefined,
          deviceCount: members.length,
          lightCount: members.filter(d => d.category === 'light').length,
        };
      });
    // Until a plan is saved in the Studio, the home view shows a schematic plan of the HA areas.
    const generated = project.spatial ? undefined : defaultSpatialPlan(graph);
    // Rooms bound to an area show its equipment as it is now: moving a light to another area moves it on the plan too.
    const hidden = graph.devices.filter(d => project.overrides[d.entityKey]?.hidden).map(d => d.entityId);
    const names = Object.fromEntries(visible.filter(d => project.overrides[d.entityKey]?.name).map(d => [d.entityId, d.name]));
    const spatial = withoutHidden(resolvePlan(project.spatial ?? generated ?? examplePlan(), graph.devices), new Set(hidden));
    const spatialOrigin = project.spatial ? 'project' as const : generated ? 'areas' as const : 'example' as const;
    // The players of the dashboard and of the plan, each once: the v2 Multimédia page.
    const media = v2 ? [...new Set([...visible.filter(d => d.entityId.startsWith('media_player.')).map(d => d.entityId), ...spatial.floors.flatMap(f => f.rooms.flatMap(r => (r.media ?? []).flatMap(m => m.entityId ? [m.entityId] : [])))])] : [];
    const view = (path: string, title: string, kind: 'home'|'lights'|'rooms'|'area'|'inventory'|'info'|'media'|'plus', viewCards: ReturnType<typeof cards>, icon: string) => ({
      title,
      path,
      icon,
      // HA shows its view tab bar only above several top-level views: the others are subviews, reached from the MP Nexus header.
      ...(kind === 'home' ? {} : { subview: true }),
      type: v2 ? 'custom:mp-nexus-view-v2' : 'custom:mp-glass-view-v5',
      mp_project_name: project.project.name,
      mp_appearance: project.appearance,
      mp_navigation: project.navigation,
      mp_names: names,
      mp_hidden: hidden,
      ...(v2 && project.interface?.screens ? { mp_screens: project.interface.screens } : {}),
      ...(v2 && project.interface?.voice ? { mp_voice: project.interface.voice } : {}),
      ...(project.presence ? { mp_presence: project.presence } : {}),
      mp_view_kind: kind,
      mp_view_path: path,
      mp_view_title: title,
      mp_areas: areas,
      ...(kind === 'info' ? { mp_info: { version: installedVersion, deviceCount: devices.length, lightCount: lights.length, areaCount: areas.length } } : {}),
      ...(kind === 'home' || v2 ? { mp_spatial: spatial, mp_spatial_origin: spatialOrigin, mp_entities: viewCards.map(c => c.entity) } : {}),
      ...(v2 ? { mp_interface: 2, mp_media: media, mp_light_count: lights.length, ...(inventory.length ? { mp_inventory: { title: inventoryTitle, count: inventory.length } } : {}) } : {}),
      ...(kind === 'rooms' && inventory.length ? { mp_inventory: { title: inventoryTitle, count: inventory.length } } : {}),
      cards: viewCards,
    });
    return {
      title: project.project.name,
      views: [
        view('home', project.project.name, 'home', cards(devices), 'mdi:home'),
        view('lights', titles.lights, 'lights', cards(lights), 'mdi:lightbulb-group'),
        view('rooms', titles.rooms, 'rooms', [], 'mdi:floor-plan'),
        ...(v2 ? [view('media', titles.media ?? 'Multimédia', 'media', [], 'mdi:music'), view('plus', titles.plus ?? 'Plus', 'plus', [], 'mdi:dots-horizontal')] : []),
        ...areas.map(a => view(`area-${a.id}`, a.name, 'area', cards(devices.filter(d => d.areaId === a.id)), a.icon ?? 'mdi:floor-plan')),
        ...(inventory.length ? [view('inventory', inventoryTitle, 'inventory', cards(inventory), 'mdi:archive-search')] : []),
        view('info', 'Info', 'info', [], 'mdi:information-outline'),
      ],
    };
  }
}
