import { describe, expect, it } from 'vitest';
import { chosenDevices, inAudience, LOST_GRACE, PresenceFollower, presences, presenceSettings, type PresenceConfig } from '../shared/presence';
import { nearbyDevices, placeNearby } from '../shared/nearby';
import { defaultProject, parseProject, projectChanges } from '../shared/project';
import { resolveLayout } from '../frontend/home-layout';
import { examplePlan } from '../shared/spatial';
import type { HAState } from '../shared/models';

const zone = (id: string, state: string, attributes: Record<string, unknown> = {}) => ({ entity_id: `sensor.${id}`, state, attributes: { suivi: 'a_proximite', appareil: id, type: 'tel', distance: 1, ...attributes } }) as HAState;
const camille = { entity_id: 'person.camille', state: 'home', attributes: { friendly_name: 'Camille', user_id: 'u1', entity_picture: '/c.jpg' } } as HAState;
const states = (...list: HAState[]) => Object.fromEntries([camille, ...list].map(s => [s.entity_id, s]));
const shown = (all: Record<string, HAState>, config: PresenceConfig = {}) => { const look = presenceSettings(config); return presences(chosenDevices(all, look), look, all); };
const own = { personne: 'person.camille' };

describe('presence settings', () => {
  it('behaves as 0.65.0 until something is chosen', () => {
    expect(presenceSettings()).toMatchObject({ enabled: true, mode: 'devices', distance: 'detail', size: 1, opacity: 1, motion: true, settle: 0, masked: false });
    const all = states(zone('a', 'Salon', own), zone('b', 'Cuisine'));
    expect(shown(all).map(d => [d.key, d.name, d.tone])).toEqual(nearbyDevices(all).map(d => [d.id, d.name, d.tone]));
  });
  it('lets a screen hide more than the home, never reveal what it hides', () => {
    expect(presenceSettings({}, { show: false }).enabled).toBe(false);
    expect(presenceSettings({ enabled: false }, { show: true }).enabled).toBe(false);
    expect(presenceSettings({ identities: false }, { identities: true }).masked).toBe(true);
    expect(presenceSettings({ guest: true, distance: 'marker' }, { identities: true })).toMatchObject({ masked: true, showPhotos: false, distance: 'hidden' });
    expect(presenceSettings({ mode: 'people', size: 1.2 }, { mode: 'devices', size: 1.5 })).toMatchObject({ mode: 'devices', size: 1.5 });
  });
  it('tells occupants from other accounts by their person', () => {
    const all = states();
    for (const [user, seen] of [[{ id: 'u1', is_admin: false }, [true, true, false]], [{ id: 'u2', is_admin: false }, [true, false, false]], [{ id: 'u3', is_admin: true }, [true, true, true]], [undefined, [true, false, false]]] as const) {
      expect((['all', 'household', 'admins'] as const).map(a => inAudience(a, user, all))).toEqual(seen);
    }
  });
  it('is saved with the project and its profiles, and refuses what it does not know', () => {
    const before = parseProject(defaultProject()), screens = { screen_tv: { name: 'TV', style: 'original' as const, presence: { show: false, size: 1.4 } } };
    const presence: PresenceConfig = { mode: 'people', settle: 10, devices: { 'sensor.a': { person: '', color: '#112233' } }, people: { 'person.camille': { hidden: true } }, receivers: { 'Récepteur 1': 'living' } };
    const after = parseProject({ ...before, presence, interface: { version: 2, screens } });
    expect(after.presence).toEqual(presence);
    expect(projectChanges(before, { ...before, presence })).toEqual([{ field: 'presence' }]);
    // The style of a screen is told without its presence, so nothing else depends on it.
    expect(resolveLayout({ style: 'original', profile: 'screen_tv' }, screens)).toEqual({ style: 'original' });
    for (const bad of [{ settle: 61 }, { size: 9 }, { mode: 'x' }, { extra: 1 }, { devices: { 'light.a': {} } }, { devices: { 'sensor.a': { color: 'red' } } }]) expect(() => parseProject({ ...before, presence: bad })).toThrow('invalid_project');
  });
});

describe('devices and people', () => {
  it('shows one marker per person, from the preferred device heard lately', () => {
    const all = states(zone('phone', 'Salon', own), zone('watch', 'Cuisine', { ...own, type: 'montre' }), zone('keys', 'Entrée', { type: 'cle' }), zone('cat', 'Salon', { ...own, type: 'chat' }));
    const people = shown(all, { mode: 'people' });
    expect(people.map(d => [d.key, d.name, d.zone])).toEqual([['person.camille', 'Camille', 'Cuisine'], ['sensor.cat', 'cat', 'Salon'], ['sensor.keys', 'keys', 'Entrée']]);
    expect(people[0]).toMatchObject({ of: 'watch', id: 'sensor.watch', picture: '/c.jpg' });
    expect(shown(all, { mode: 'people', priority: 'tel' })[0]!.zone).toBe('Salon');
    // The watch was not measured lately: the phone is a better witness.
    all['sensor.watch'] = zone('watch', 'Cuisine', { ...own, type: 'montre', distance: null });
    expect(shown(all, { mode: 'people' })[0]).toMatchObject({ zone: 'Salon', stale: false });
  });
  it('hides kinds, devices and people, and changes who a device belongs to', () => {
    const all = states(zone('phone', 'Salon', own), zone('tag', 'Cuisine', { type: 'balise' }));
    expect(shown(all, { hiddenKinds: ['balise'] }).map(d => d.key)).toEqual(['sensor.phone']);
    expect(shown(all, { devices: { 'sensor.phone': { hidden: true } } }).map(d => d.key)).toEqual(['sensor.tag']);
    expect(shown(all, { people: { 'person.camille': { hidden: true } } }).map(d => d.key)).toEqual(['sensor.tag']);
    expect(shown(all, { mode: 'people', devices: { 'sensor.phone': { person: '' }, 'sensor.tag': { person: 'person.camille' } } }).map(d => [d.key, d.zone])).toEqual([['person.camille', 'Cuisine'], ['sensor.phone', 'Salon']]);
    expect(shown(all, { people: { 'person.camille': { color: '#010203' } } })[0]!.tone).toBe('#010203');
    // A kind without a marker still locates its person.
    expect(shown(all, { mode: 'people', hiddenKinds: ['tel', 'balise'] }).map(d => d.key)).toEqual(['person.camille']);
  });
  it('puts a receiver in the room chosen in the Studio, on any floor', () => {
    const plan = examplePlan(), rooms = plan.floors[0]!.rooms;
    plan.floors.push({ ...structuredClone(plan.floors[0]!), id: 'up', rooms: [{ ...structuredClone(rooms[0]!), id: 'up-1', name: 'Suite' }] });
    const at = (receivers: Record<string, string>) => placeNearby(plan.floors, nearbyDevices(states(zone('a', rooms[1]!.name))), receivers)[0]?.room.id;
    expect(at({})).toBe(rooms[1]!.id);
    expect(at({ [rooms[1]!.name]: 'up-1' })).toBe('up-1');
    // A room deleted since falls back on the automatic one.
    expect(at({ [rooms[1]!.name]: 'gone' })).toBe(rooms[1]!.id);
  });
});

describe('moving between receivers', () => {
  const step = (follower: PresenceFollower, all: Record<string, HAState>, settle: number, now: number) => follower.follow(nearbyDevices(all), all, settle, now).map(d => d.zone);
  it('follows at once without a wait, and otherwise only a room that lasts', () => {
    const now = new PresenceFollower();
    expect([step(now, states(zone('a', 'Salon')), 0, 0), step(now, states(zone('a', 'Cuisine')), 0, 1)]).toEqual([['Salon'], ['Cuisine']]);
    const held = new PresenceFollower(), salon = states(zone('a', 'Salon')), kitchen = states(zone('a', 'Cuisine'));
    step(held, salon, 10, 0);
    expect(step(held, kitchen, 10, 1000)).toEqual(['Salon']);
    expect(held.wake).toBe(11000);
    expect(step(held, salon, 10, 5000)).toEqual(['Salon']);
    expect(held.wake).toBeUndefined();
    // Hopping back restarts the wait.
    expect(step(held, kitchen, 10, 6000)).toEqual(['Salon']);
    expect(step(held, kitchen, 10, 12000)).toEqual(['Salon']);
    expect(step(held, kitchen, 10, 16000)).toEqual(['Cuisine']);
  });
  it('keeps a device through a short loss of its entity, and drops one that left', () => {
    const follower = new PresenceFollower(), lost = states({ entity_id: 'sensor.a', state: 'unavailable', attributes: {} } as HAState);
    step(follower, states(zone('a', 'Salon')), 0, 0);
    expect(follower.follow([], lost, 0, 1000)).toMatchObject([{ zone: 'Salon', stale: true, distance: undefined }]);
    expect(follower.follow([], lost, 0, 1000 + LOST_GRACE)).toEqual([]);
    expect(follower.holding).toBe(false);
    step(follower, states(zone('a', 'Salon')), 0, 0);
    expect(step(follower, states(zone('a', 'Absent')), 0, 1)).toEqual([]);
    step(follower, states(zone('a', 'Salon')), 0, 2);
    expect(step(follower, states(), 0, 3)).toEqual([]);
  });
});
