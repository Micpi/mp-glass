import { describe, expect, it } from 'vitest';
import { gatherFloors, parseSpatial, type Point, type SpatialFloor } from '../shared/spatial';

const floor = (id: string, elevation: number, x: number, z: number, w: number, d: number, height = 2.5): SpatialFloor => ({ id, name: id, elevation, height, rooms: [{ id: 'a', name: 'a', polygon: [[x, z], [x + w, z], [x + w, z + d], [x, z + d]] as Point[], furniture: [{ id: 'f', kind: 'sofa', at: [x + 1, z + 1] }] }] });
const left = (f: SpatialFloor) => Math.min(...f.rooms[0]!.polygon.map(p => p[0]));

describe('floors gathered into the house', () => {
  it('stands the floors on one another, lowest first, without changing the plan', () => {
    const floors = [floor('up', 5, 0, 0, 10, 8), floor('low', -2, 0, 0, 10, 8, 2.2), floor('ground', 0, 0, 0, 10, 8, 2.8)], saved = structuredClone(floors), house = gatherFloors(floors);
    expect(house.map(f => f.id)).toEqual(['low', 'ground', 'up']);
    house.slice(1).forEach((f, i) => { const gap = f.elevation - house[i]!.elevation - house[i]!.height; expect(gap).toBeGreaterThan(0); expect(gap).toBeLessThan(.1); });
    expect(floors).toEqual(saved);
  });
  it('keeps the open floor whole and folds the others to slabs clear of it', () => {
    const [low, ground, up] = gatherFloors([floor('low', -2, 0, 0, 10, 8), floor('ground', 0, 0, 0, 10, 8), floor('up', 3, 0, 0, 10, 8)], 'ground');
    expect(ground!.height).toBe(2.5); expect(low!.height).toBeLessThan(.5); expect(up!.height).toBe(low!.height);
    expect(ground!.elevation).toBeGreaterThan(low!.elevation + low!.height); expect(up!.elevation).toBeGreaterThan(ground!.elevation + ground!.height);
  });
  it('leaves floors drawn on one another where they are, a wing included', () => {
    // A garage beside the house on the ground floor alone: the first floor stays over the house, not over the middle of both.
    const ground = floor('ground', 0, 0, 0, 10, 8); ground.rooms.push({ id: 'garage', name: 'garage', polygon: [[10, 0], [16, 0], [16, 8], [10, 8]] });
    expect(gatherFloors([ground, floor('up', 3, 0, 0, 10, 8)]).map(left)).toEqual([0, 0]);
  });
  it('brings floors drawn apart over the middle of the house, then moves each as asked, its furniture with it', () => {
    const plain = gatherFloors([floor('ground', 0, 0, 0, 12, 8), floor('up', 3, 40, 0, 4, 4)]), middle = (f: SpatialFloor) => left(f) + (f.id === 'up' ? 2 : 6);
    expect(middle(plain[0]!)).toBeCloseTo(middle(plain[1]!));
    const moved = gatherFloors([floor('ground', 0, 0, 0, 12, 8), { ...floor('up', 3, 40, 0, 4, 4), shift: [-1.5, .5] }]);
    expect(left(moved[1]!) - left(plain[1]!)).toBeCloseTo(-1.5); expect(moved[1]!.rooms[0]!.furniture![0]!.at[0] - plain[1]!.rooms[0]!.furniture![0]!.at[0]).toBeCloseTo(-1.5);
    expect(left(moved[0]!)).toBe(left(plain[0]!));
  });
  it('accepts a shift in a saved plan, and nothing but two distances', () => {
    const plan = (shift: unknown) => ({ version: 1, enabled: true, floors: [{ ...floor('ground', 0, 0, 0, 5, 5), shift }] });
    expect(parseSpatial(plan([1, -2])).floors[0]!.shift).toEqual([1, -2]); expect(() => parseSpatial(plan([1]))).toThrow(); expect(() => parseSpatial(plan(['1', 2]))).toThrow();
  });
});
