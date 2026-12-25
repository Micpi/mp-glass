import { describe, expect, it } from 'vitest';
import { lampSpots, MAX_LAMPS } from '../frontend/spatial/lamps';
import { hologramAmbient } from '../shared/spatial-state';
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
});
