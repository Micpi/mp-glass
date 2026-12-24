import { describe, expect, it } from 'vitest';
import { hasNearby, nearbyDevices, placeNearby } from '../shared/nearby';
import { examplePlan } from '../shared/spatial';
import type { HAState } from '../shared/models';

const zone = (id: string, state: string, attributes: Record<string, unknown> = {}): HAState => ({ entity_id: `sensor.${id}_zone`, state, attributes: { suivi: 'a_proximite', appareil: id, type: 'tel', ...attributes } }) as HAState;
const states = (...list: HAState[]) => Object.fromEntries(list.map(s => [s.entity_id, s]));

describe('nearby devices', () => {
  it('keeps the devices heard, with the picture of their owner', () => {
    const all = states(zone('a', 'Salon', { area_id: 'salon', distance: 1.5, personne: 'person.x', type: 'montre' }), zone('b', 'Absent'), zone('c', 'unavailable'), zone('d', 'Salon', { type: 'autre', distance: null }),
      { entity_id: 'person.x', state: 'home', attributes: { entity_picture: '/x.jpg' } } as HAState, { entity_id: 'sensor.other', state: 'Salon', attributes: {} } as HAState);
    const devices = nearbyDevices(all);
    expect(devices.map(d => d.name)).toEqual(['a', 'd']);
    expect(devices[0]).toMatchObject({ kind: 'montre', distance: 1.5, picture: '/x.jpg', areaId: 'salon' });
    expect(devices[1]).toMatchObject({ kind: 'balise', distance: undefined });
    // A device away keeps its colour reserved.
    expect(devices[1]!.tone).toBe(nearbyDevices(states(zone('a', 'S'), zone('b', 'S'), zone('c', 'S'), zone('d', 'S')))[3]!.tone);
  });
  it('leaves out what the person hides', () => {
    const all = states(zone('a', 'Salon')), hidden = new Set(['sensor.a_zone']);
    expect(hasNearby(all)).toBe(true);
    expect(hasNearby(all, hidden)).toBe(false);
    expect(nearbyDevices(all, hidden)).toEqual([]);
    expect(hasNearby({})).toBe(false);
  });
  it('places a device by area, else by the name of a single room, else nowhere', () => {
    const floors = examplePlan().floors, rooms = floors[0]!.rooms;
    rooms[0]!.areaId = 'area'; rooms[1]!.name = 'Véranda'; rooms[2]!.name = 'Double'; rooms[3]!.name = 'double';
    const at = (state: HAState) => placeNearby(floors, nearbyDevices(states(state)))[0]?.room.id;
    expect(at(zone('a', 'Peu importe', { area_id: 'area' }))).toBe(rooms[0]!.id);
    expect(at(zone('a', 'veranda'))).toBe(rooms[1]!.id);
    expect(at(zone('a', 'Double'))).toBeUndefined();
    expect(at(zone('a', 'proxybt'))).toBeUndefined();
  });
});
