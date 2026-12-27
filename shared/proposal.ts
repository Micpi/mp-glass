import type { ProjectConfig } from './models';
import type { SpatialFloor, SpatialPlan, SpatialRoom } from './spatial';

/**
 * A change proposed by an assistant, or an accepted one taken back: what separates two states of the project, brought onto a
 * third one that may have moved on meanwhile. The project is read as small units (a setting, a screen, a room…), each taken or
 * left whole, so that a proposal never touches what it does not speak of.
 */
export type ChangeArea = 'name' | 'appearance' | 'navigation' | 'interface' | 'presence' | 'devices' | 'roles' | 'plan' | 'floor';
export interface ProposalChange {
  /** Where it stands; also what identifies it. */
  path: string[];
  area: ChangeArea;
  /** What is accepted together: an area, or one level of the plan. */
  group: string;
  kind: 'add' | 'remove' | 'change';
  before?: unknown; after?: unknown;
  /** Changed by someone else since the proposal was written: accepting it replaces that. */
  conflict?: boolean;
}

type Bag = Record<string, unknown>;
const bag = (value: unknown): Bag => (value && typeof value === 'object' ? value as Bag : {});
/** The same value, whatever the order of its keys. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const p = a as Bag, q = b as Bag, keys = Object.keys(p).filter(k => p[k] !== undefined), others = Object.keys(q).filter(k => q[k] !== undefined);
  return keys.length === others.length && keys.every(k => same(p[k], q[k]));
}
const FLOOR_FIELDS = ['name', 'elevation', 'height', 'buildingId', 'shift', 'backdrop'] as const;
const PRESENCE_MAPS = ['devices', 'people', 'receivers'];
const key = (path: string[]) => JSON.stringify(path);

function units(project: ProjectConfig): Map<string, { path: string[]; value: unknown }> {
  const found = new Map<string, { path: string[]; value: unknown }>();
  const add = (value: unknown, ...path: string[]) => { if (value !== undefined) found.set(key(path), { path, value }); };
  const each = (value: unknown, ...path: string[]) => { for (const [name, v] of Object.entries(bag(value))) add(v, ...path, name); };
  add(project.project.name, 'project', 'name');
  each(project.appearance, 'appearance');
  add(project.navigation, 'navigation');
  add(project.interface?.version, 'interface', 'version'); each(project.interface?.screens, 'interface', 'screens'); add(project.interface?.voice, 'interface', 'voice');
  for (const [name, value] of Object.entries(bag(project.presence))) if (PRESENCE_MAPS.includes(name)) each(value, 'presence', name); else add(value, 'presence', name);
  each(project.roles, 'roles'); each(project.overrides, 'overrides');
  const plan = project.spatial;
  if (plan) {
    add(plan.enabled, 'spatial', 'enabled'); add(plan.site, 'spatial', 'site'); add(plan.buildings, 'spatial', 'buildings');
    for (const floor of plan.floors) {
      for (const field of FLOOR_FIELDS) add(floor[field], 'spatial', 'floors', floor.id, field);
      for (const room of floor.rooms) add(room, 'spatial', 'floors', floor.id, 'rooms', room.id);
    }
  }
  return found;
}
/** Items kept in `a` and `b` stand in another order. */
const reordered = (a: readonly string[], b: readonly string[]) => !same(a.filter(id => b.includes(id)), b.filter(id => a.includes(id)));
const floorIds = (project: ProjectConfig) => project.spatial?.floors.map(f => f.id) ?? [];

function areaOf(path: string[]): { area: ChangeArea; group: string } {
  if (path[0] === 'spatial') return path[1] === 'floors' ? { area: 'floor', group: `floor:${path[2]}` } : { area: 'plan', group: 'plan' };
  const area = path[0] === 'project' ? 'name' : path[0] === 'overrides' ? 'devices' : path[0] as ChangeArea;
  return { area, group: area };
}
/** What leads from `base` to `target`; `current`: the project as it is now, to tell what has moved meanwhile. What it already holds is left out. */
export function proposalChanges(base: ProjectConfig, target: ProjectConfig, current: ProjectConfig = base): ProposalChange[] {
  const from = units(base), to = units(target), now = units(current), changes: ProposalChange[] = [];
  for (const id of new Set([...from.keys(), ...to.keys()])) {
    const a = from.get(id), b = to.get(id), c = now.get(id);
    if (same(a?.value, b?.value) || same(c?.value, b?.value)) continue;
    const { path } = (b ?? a)!;
    changes.push({ path, ...areaOf(path), kind: !b ? 'remove' : !c ? 'add' : 'change', ...(c ? { before: c.value } : {}), ...(b ? { after: b.value } : {}), ...(same(a?.value, c?.value) ? {} : { conflict: true }) });
  }
  const order = floorIds(target);
  if (reordered(floorIds(base), order) && reordered(floorIds(current), order)) changes.push({ path: ['spatial', 'order'], area: 'plan', group: 'plan', kind: 'change', before: floorIds(current), after: order });
  return changes;
}
/** `ids` in the order of `target`; those it does not know keep about their place. */
function ordered(ids: string[], target: string[]) {
  const all = target.filter(id => ids.includes(id));
  ids.forEach((id, i) => { if (!all.includes(id)) all.splice(Math.min(i, all.length), 0, id); });
  return all;
}
/** The current project with the changes chosen, all by default. Everything else stays as it is, whoever set it. */
export function applyProposal(current: ProjectConfig, base: ProjectConfig, target: ProjectConfig, chosen: (change: ProposalChange) => boolean = () => true): ProjectConfig {
  const next = structuredClone(current), changes = proposalChanges(base, target, current).filter(chosen);
  if (!changes.length) return next;
  const root = next as unknown as Bag;
  let plan: SpatialPlan | undefined = next.spatial;
  for (const { path, kind, after } of changes) {
    const value = structuredClone(after);
    if (path[0] === 'spatial') {
      plan ??= { version: 1, enabled: true, floors: [] };
      if (path[1] === 'order') { const order = value as string[], ids = ordered(plan.floors.map(f => f.id), order); plan.floors.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); continue; }
      if (path[1] !== 'floors') { const holder = plan as unknown as Bag; if (kind === 'remove') delete holder[path[1]!]; else holder[path[1]!] = value; continue; }
      let floor = plan.floors.find(f => f.id === path[2]);
      if (!floor) { if (kind === 'remove') continue; floor = { id: path[2]!, rooms: [] as SpatialRoom[] } as unknown as SpatialFloor; plan.floors.push(floor); }
      if (path[3] !== 'rooms') { const holder = floor as unknown as Bag; if (kind === 'remove') delete holder[path[3]!]; else holder[path[3]!] = value; continue; }
      const index = floor.rooms.findIndex(r => r.id === path[4]);
      if (kind === 'remove') { if (index >= 0) floor.rooms.splice(index, 1); } else if (index >= 0) floor.rooms[index] = value as SpatialRoom; else floor.rooms.push(value as SpatialRoom);
      continue;
    }
    let holder = root;
    for (const step of path.slice(0, -1)) holder = (holder[step] ??= {}) as Bag;
    const last = path.at(-1)!;
    if (kind === 'remove') delete holder[last]; else holder[last] = value;
  }
  // What a removal leaves empty goes with it.
  if (next.presence) { const presence = next.presence as unknown as Bag; for (const name of PRESENCE_MAPS) if (presence[name] && !Object.keys(bag(presence[name])).length) delete presence[name]; if (!Object.keys(presence).length) delete next.presence; }
  if (next.interface) { if (next.interface.screens && !Object.keys(next.interface.screens).length) delete next.interface.screens; if (next.interface.version === undefined) delete next.interface; }
  if (plan) {
    plan.floors = plan.floors.filter(f => f.name !== undefined || f.rooms.length);
    // New levels stand where the proposal has them.
    const wanted = floorIds(target), known = new Set(floorIds(current)), fresh = plan.floors.filter(f => !known.has(f.id));
    if (fresh.length) {
      const list = plan.floors.filter(f => known.has(f.id));
      for (const floor of wanted.flatMap(id => fresh.filter(f => f.id === id))) {
        const before = wanted.slice(0, wanted.indexOf(floor.id)).reverse().find(id => list.some(f => f.id === id));
        list.splice(before === undefined ? 0 : list.findIndex(f => f.id === before) + 1, 0, floor);
      }
      plan.floors = list;
    }
    if (plan.enabled === undefined || !plan.floors.length) delete next.spatial; else next.spatial = plan;
  }
  return next;
}

/** What differs between two states of a room, counted: enough to say it in words. */
export interface RoomChange { name?: boolean; shape?: boolean; link?: boolean; devices?: boolean; sauna?: boolean; openings?: ItemChange; furniture?: ItemChange; placed?: ItemChange }
export interface ItemChange { added: number; removed: number; changed: number }
export function roomChange(before: SpatialRoom, after: SpatialRoom): RoomChange {
  const items = (a: readonly { id: string }[] = [], b: readonly { id: string }[] = []): ItemChange | undefined => {
    const was = new Map(a.map(i => [i.id, i])), found = { added: 0, removed: 0, changed: 0 };
    for (const item of b) { const old = was.get(item.id); if (!old) found.added++; else if (!same(old, item)) found.changed++; was.delete(item.id); }
    found.removed = was.size;
    return found.added || found.removed || found.changed ? found : undefined;
  };
  const straight = (room: SpatialRoom) => room.arcs?.some(Boolean) ? room.arcs : undefined;
  const openings = items(before.openings, after.openings), furniture = items(before.furniture, after.furniture), placed = items([...before.media ?? [], ...before.laundry ?? []], [...after.media ?? [], ...after.laundry ?? []]);
  return {
    ...(before.name !== after.name ? { name: true } : {}), ...(same(before.polygon, after.polygon) && same(straight(before), straight(after)) ? {} : { shape: true }),
    ...(before.areaId !== after.areaId ? { link: true } : {}), ...(same(before.entityIds, after.entityIds) ? {} : { devices: true }), ...(!before.sauna !== !after.sauna ? { sauna: true } : {}),
    ...(openings ? { openings } : {}), ...(furniture ? { furniture } : {}), ...(placed ? { placed } : {}),
  };
}
