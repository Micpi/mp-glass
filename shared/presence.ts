import type { HAState } from './models';
import { nearbyDevices, type NearbyDevice, type NearbyKind } from './nearby';
import { available } from './capabilities';

/** One marker for each device, or one for each person with the devices of nobody beside. */
export type PresenceMode = 'devices' | 'people';
/** Which of a person's devices tells the room first. */
export type PresencePriority = 'montre' | 'tel' | 'balise';
/** Who sees it: every account, those linked to a person of the home, or administrators. */
export type PresenceAudience = 'all' | 'household' | 'admins';
/** The settings of the home, saved with the project. Anything unset behaves as MP Nexus 0.65.0 did. */
export interface PresenceConfig {
  enabled?: boolean;
  mode?: PresenceMode;
  /** Kinds of devices without a marker of their own. */
  hiddenKinds?: NearbyKind[];
  showNames?: boolean;
  showPhotos?: boolean;
  /** The estimated distance: in the description of the marker, on the marker itself, or nowhere. */
  distance?: 'detail' | 'marker' | 'hidden';
  size?: number;
  opacity?: number;
  motion?: boolean;
  /** Seconds another room must last before a marker goes there, on top of what À proximité already waits. */
  settle?: number;
  priority?: PresencePriority;
  /** False masks who and what is there on every screen. */
  identities?: boolean;
  /** Guests are in: identities and distances are masked everywhere, whatever a screen asks. */
  guest?: boolean;
  audience?: PresenceAudience;
  /** By zone entity; an empty `person` unlinks the device from the one À proximité gives. */
  devices?: Record<string, { hidden?: boolean; person?: string; color?: string }>;
  people?: Record<string, { hidden?: boolean; color?: string }>;
  /** Room of the plan by receiver name, for a receiver whose area is not the right room. */
  receivers?: Record<string, string>;
}
/** What one screen profile changes. */
export interface ScreenPresence { show?: boolean; mode?: PresenceMode; identities?: boolean; size?: number }
export interface PresenceSettings extends Required<Omit<PresenceConfig, 'guest' | 'audience'>> { masked: boolean }

export function inAudience(audience: PresenceAudience, user: { id: string; is_admin: boolean } | undefined, states: Record<string, HAState>) {
  if (audience === 'all') return true;
  if (!user) return false;
  return user.is_admin || (audience === 'household' && Object.values(states).some(s => s.entity_id.startsWith('person.') && s.attributes.user_id === user.id));
}

/** The home's settings, then those of the screen. A screen may hide more than the home asks, never reveal what it hides. */
export function presenceSettings(home: PresenceConfig = {}, screen: ScreenPresence = {}, visible = true): PresenceSettings {
  const masked = !!home.guest || home.identities === false || screen.identities === false;
  return {
    enabled: visible && home.enabled !== false && screen.show !== false, mode: screen.mode ?? home.mode ?? 'devices', hiddenKinds: home.hiddenKinds ?? [],
    showNames: home.showNames !== false, showPhotos: home.showPhotos !== false && !masked, distance: masked ? 'hidden' : home.distance ?? 'detail',
    size: screen.size ?? home.size ?? 1, opacity: home.opacity ?? 1, motion: home.motion !== false, settle: home.settle ?? 0,
    priority: home.priority ?? 'montre', identities: !masked, masked, devices: home.devices ?? {}, people: home.people ?? {}, receivers: home.receivers ?? {},
  };
}

/** Home Assistant loses its entities for a moment when an integration reloads: a marker waits that long before leaving. */
export const LOST_GRACE = 60_000;
interface Followed { shown: NearbyDevice; next?: { zone: string; since: number }; lostAt?: number }

/** Keeps each marker from hopping between two receivers, and through a short loss of its entity. */
export class PresenceFollower {
  private known = new Map<string, Followed>();
  /** When something held changes by itself, in ms; undefined when nothing is waiting. */
  wake?: number;
  get holding() { return this.known.size > 0; }
  follow(devices: readonly NearbyDevice[], states: Record<string, HAState>, settle: number, now: number): NearbyDevice[] {
    const heard = new Set(devices.map(d => d.id)), result: NearbyDevice[] = [], wait = settle * 1000;
    this.wake = undefined;
    const until = (at: number) => { this.wake = Math.min(this.wake ?? Infinity, at); };
    for (const device of devices) {
      const old = this.known.get(device.id);
      if (!old || old.shown.zone === device.zone || !wait) { this.known.set(device.id, { shown: device }); result.push(device); continue; }
      const since = old.next?.zone === device.zone ? old.next.since : now;
      if (now - since >= wait) { this.known.set(device.id, { shown: device }); result.push(device); continue; }
      // Still in the room it was in; the distance is from the other receiver, so it is not told.
      const shown = { ...device, zone: old.shown.zone, areaId: old.shown.areaId, distance: undefined, stale: false };
      this.known.set(device.id, { shown, next: { zone: device.zone, since } });
      until(since + wait); result.push(shown);
    }
    for (const [id, old] of this.known) {
      if (heard.has(id)) continue;
      const state = states[id], lostAt = old.lostAt ?? now;
      if (!state || available(state) || now - lostAt >= LOST_GRACE) { this.known.delete(id); continue; }
      const shown = { ...old.shown, distance: undefined, stale: true };
      this.known.set(id, { shown, lostAt });
      until(lostAt + LOST_GRACE); result.push(shown);
    }
    return result.sort((a, b) => a.id < b.id ? -1 : 1);
  }
}

/** What the Studio changes of a device: its person and its colour. Those set aside are left out. */
export function chosenDevices(states: Record<string, HAState>, settings: Pick<PresenceSettings, 'devices' | 'people'>, hidden: ReadonlySet<string> = new Set()): NearbyDevice[] {
  return nearbyDevices(states, hidden).flatMap(device => {
    const own = settings.devices[device.id], person = own?.person === undefined ? device.person : own.person || undefined;
    const theirs = person ? settings.people[person] : undefined;
    if (own?.hidden || theirs?.hidden) return [];
    const picture = person ? states[person]?.attributes.entity_picture : undefined;
    return [{ ...device, person, picture: typeof picture === 'string' && picture ? picture : undefined, tone: own?.color ?? theirs?.color ?? device.tone }];
  });
}

/** A device or a person to show: `key` stays the same when another device of the person takes over. */
export interface Presence extends NearbyDevice { key: string; of?: string }
const RANK: readonly NearbyKind[] = ['montre', 'tel', 'balise', 'cle', 'sac', 'pc'];

/** One marker for each device, or for each person: the room is then the one of the best of their devices, never proof they are there. */
export function presences(devices: readonly NearbyDevice[], settings: PresenceSettings, states: Record<string, HAState>): Presence[] {
  const alone = (d: NearbyDevice): Presence[] => settings.hiddenKinds.includes(d.kind) ? [] : [{ ...d, key: d.id }];
  if (settings.mode === 'devices') return devices.flatMap(alone);
  const rank = (d: NearbyDevice) => d.kind === settings.priority ? -1 : RANK.indexOf(d.kind);
  const best = new Map<string, NearbyDevice>();
  for (const d of devices) {
    // An animal is itself, even when it is linked to its owner.
    if (!d.person || d.kind === 'chat') continue;
    const other = best.get(d.person);
    if (!other || Number(!!d.stale) - Number(!!other.stale) < 0 || (!!d.stale === !!other.stale && rank(d) < rank(other))) best.set(d.person, d);
  }
  return [...[...best].map(([person, d]): Presence => {
    const name = states[person]?.attributes.friendly_name;
    return { ...d, key: person, name: typeof name === 'string' && name ? name : person.slice(7), of: d.name, tone: settings.people[person]?.color ?? d.tone };
  }), ...devices.filter(d => !d.person || d.kind === 'chat').flatMap(alone)];
}
