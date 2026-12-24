import type { HAState } from './models';
import type { SpatialFloor, SpatialRoom } from './spatial';
import { available } from './capabilities';

/** What the À proximité integration says a tracked device is. */
export type NearbyKind = 'tel' | 'montre' | 'pc' | 'cle' | 'chat' | 'sac' | 'balise';
const KINDS: readonly NearbyKind[] = ['tel', 'montre', 'pc', 'cle', 'chat', 'sac', 'balise'];
/** A phone, a watch or a tag heard over Bluetooth: `zone` is the receiver hearing it best, `distance` how far from that receiver. */
export interface NearbyDevice { id: string; name: string; kind: NearbyKind; tone: string; zone: string; areaId?: string; distance?: number; person?: string; picture?: string }
export interface PlacedDevice extends NearbyDevice { floor: SpatialFloor; room: SpatialRoom }

/** One colour per tracked device, kept while it is away so the others do not change theirs. */
export const NEARBY_TONES = ['#7fe9d0', '#c3a6ff', '#ffb98a', '#8fc9ff', '#ff9ec4', '#ffe08a'] as const;
const text = (value: unknown) => typeof value === 'string' && value.trim() ? value.trim() : undefined;
const plain = (name: string) => name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const tracked = (state: HAState) => state.entity_id.startsWith('sensor.') && state.attributes.suivi === 'a_proximite';

/** Whether À proximité tracks anything, present or not: without it, the plan offers nothing of it. */
export const hasNearby = (states: Record<string, HAState>, hidden: ReadonlySet<string> = new Set()) => Object.values(states).some(s => tracked(s) && !hidden.has(s.entity_id));

/** The tracked devices a receiver hears now; those away or unavailable are left out. */
export function nearbyDevices(states: Record<string, HAState>, hidden: ReadonlySet<string> = new Set()): NearbyDevice[] {
  const known = Object.values(states).filter(s => tracked(s) && !hidden.has(s.entity_id)).sort((a, b) => a.entity_id < b.entity_id ? -1 : 1);
  return known.map((s, i) => ({ s, tone: NEARBY_TONES[i % NEARBY_TONES.length]! })).filter(({ s }) => available(s) && s.state !== 'Absent').map(({ s, tone }) => {
    const a = s.attributes, person = text(a.personne), kind = KINDS.find(k => k === a.type) ?? 'balise';
    return {
      id: s.entity_id, name: text(a.appareil) ?? text(a.friendly_name) ?? s.entity_id, kind, tone, zone: s.state, areaId: text(a.area_id),
      distance: typeof a.distance === 'number' && Number.isFinite(a.distance) && a.distance >= 0 ? a.distance : undefined,
      person, picture: person ? text(states[person]?.attributes.entity_picture) : undefined,
    };
  });
}

/** Each device in the room of its receiver: the one linked to the same area, else the only one carrying the receiver's name. */
export function placeNearby(floors: readonly SpatialFloor[], devices: readonly NearbyDevice[]): PlacedDevice[] {
  const rooms = floors.flatMap(floor => floor.rooms.map(room => ({ floor, room })));
  return devices.flatMap(device => {
    const linked = device.areaId ? rooms.find(({ room }) => room.areaId === device.areaId) : undefined;
    const named = linked ? [] : rooms.filter(({ room }) => (!room.areaId || !device.areaId) && plain(room.name) === plain(device.zone));
    const at = linked ?? (named.length === 1 ? named[0] : undefined);
    return at ? [{ ...device, ...at }] : [];
  });
}
