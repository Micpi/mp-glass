import { describe, expect, it } from 'vitest';
import { lampSpots, MAX_LAMPS } from '../frontend/spatial/lamps';
import { hologramAmbient, lampTint, roomTour } from '../shared/spatial-state';
import type { HAState } from '../shared/models';
import type { SpatialRoom } from '../shared/spatial';

const square: SpatialRoom['polygon'] = [[0, 0], [6, 0], [6, 4], [0, 4]], corner: SpatialRoom['polygon'] = [[0, 0], [6, 0], [6, 2], [2, 2], [2, 6], [0, 6]];
describe('the lamps of a room in the hologram', () => {
  it('hangs one lamp in the middle, and several apart from each other and from the walls', () => {
    expect(lampSpots({ polygon: square }, 0, [3, 2])).toEqual([]);
    expect(lampSpots({ polygon: square }, 1, [3, 2])).toEqual([[3, 2]]);
    for (const n of [2, 3, 5, 8]) {
      const spots = lampSpots({ polygon: square }, n, [3, 2]);
      expect(spots).toHaveLength(n); expect(lampSpots({ polygon: square }, n, [3, 2])).toEqual(spots);
      for (const [x, y] of spots) { expect(x).toBeGreaterThan(.3); expect(x).toBeLessThan(5.7); expect(y).toBeGreaterThan(.3); expect(y).toBeLessThan(3.7); }
      spots.forEach((a, i) => spots.slice(i + 1).forEach(b => expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(.8)));
    }
    expect(lampSpots({ polygon: square }, 30, [3, 2])).toHaveLength(MAX_LAMPS);
  });
  it('spreads over both arms of an L-shaped room', () => {
    const spots = lampSpots({ polygon: corner }, 4, [1, 1]);
    expect(spots.some(([x]) => x > 2.5)).toBe(true); expect(spots.some(([, y]) => y > 2.5)).toBe(true);
  });
  it('gives each lamp its own level, and does not count a group beside its lamps', () => {
    const state = (id: string, on: boolean, attributes = {}): HAState => ({ entity_id: id, state: on ? 'on' : 'off', attributes }) as HAState;
    const room = { id: 'r', name: 'Salon', polygon: square, entityIds: ['light.a', 'light.b', 'light.tous'] } as SpatialRoom;
    const all = { 'light.a': state('light.a', true, { brightness: 128 }), 'light.b': state('light.b', false), 'light.tous': state('light.tous', true, { entity_id: ['light.a', 'light.b'] }) };
    expect(hologramAmbient(room, all, 'lights').lamps).toEqual([expect.closeTo(.5, 1), 0]);
    expect(hologramAmbient(room, all, 'climate').lamps).toBeUndefined();
    expect(hologramAmbient(room, { ...all, 'light.a': state('light.a', false), 'light.tous': state('light.tous', false, { entity_id: ['light.a', 'light.b'] }) }, 'lights').lamps).toEqual([0, 0]);
  });
  it('gives each lamp its own colour, and the walls their mixture', () => {
    const lamp = (attributes: Record<string, unknown>): HAState => ({ entity_id: 'light.x', state: 'on', attributes: { brightness: 255, ...attributes } }) as HAState, base = '#ffd080';
    expect(lampTint(lamp({}), base)).toBe(base); expect(lampTint(undefined, base)).toBe(base);
    expect(lampTint(lamp({ color_mode: 'color_temp', color_temp_kelvin: 2700, rgb_color: [255, 167, 87] }), base)).toBe(base);
    expect(lampTint(lamp({ color_mode: 'color_temp', color_temp_kelvin: 6500 }), base)).toBe('#cfe2ff');
    expect(lampTint(lamp({ color_mode: 'hs', rgb_color: [100, 0, 200] }), base)).toBe('#8000ff');
    const room: SpatialRoom = { id: 'r', name: 'R', polygon: square, entityIds: ['light.a', 'light.b'] };
    const ambient = hologramAmbient(room, { 'light.a': lamp({ color_mode: 'hs', rgb_color: [255, 0, 0] }), 'light.b': lamp({ color_mode: 'hs', rgb_color: [0, 0, 255] }) }, 'lights');
    expect(ambient.tints).toEqual(['#ff0000', '#0000ff']); expect(ambient.color).toBe('#800080');
    expect(hologramAmbient(room, { 'light.a': lamp({}), 'light.b': lamp({}) }, 'lights').tints).toBeUndefined();
  });
  it('walks around each floor, past the rooms with nothing in them', () => {
    const at = (id: string, x: number, y: number, entityIds: string[] = ['light.' + id]): SpatialRoom => ({ id, name: id, polygon: [[x, y], [x + 2, y], [x + 2, y + 2], [x, y + 2]], entityIds });
    // Given out of order: a goes first at the top left, then clockwise.
    const ground = { rooms: [at('d', 0, 4), at('b', 4, 0), at('empty', 2, 9, []), at('a', 0, 0), at('c', 4, 4)] }, up = { rooms: [at('attic', 0, 0)] };
    expect(roomTour([ground, up]).map(r => r.id)).toEqual(['a', 'b', 'c', 'd', 'attic']);
    expect(roomTour([ground, up], 'empty').map(r => r.id)).toContain('empty');
    expect(roomTour([])).toEqual([]);
  });
});
