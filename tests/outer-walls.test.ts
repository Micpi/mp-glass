import { describe, expect, it } from 'vitest';
import { outerRuns, outerWalls } from '../shared/outer-walls';
import type { Point, SpatialRoom } from '../shared/spatial';

const room = (id: string, x0: number, y0: number, x1: number, y1: number): SpatialRoom => ({ id, name: id, polygon: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
const X: Point = [1, 0], Y: Point = [0, 1];

describe('what of the walls faces the outside', () => {
  for (const gap of [0, .12, .4]) it(`tells a partition from an outside wall when rooms stand ${gap} m apart`, () => {
    const outer = outerWalls([room('a', 0, 0, 4, 3), room('b', 4 + gap, 0, 8, 3)]);
    expect(outer([4, 1.5], Y)).toBe(0); expect(outer([4 + gap, 1.5], Y)).toBe(0);
    // The side says where the outside is: (-y, x) of the direction, or the other way.
    expect(outer([0, 1.5], Y)).toBe(1); expect(outer([8, 1.5], Y)).toBe(-1);
    expect(outer([2, 0], X)).toBe(-1); expect(outer([2, 3], X)).toBe(1);
  });
  it('keeps a closed shaft inside and a courtyard open to the garden outside', () => {
    const shaft = outerWalls([room('n', 0, 0, 9, 3), room('w', 0, 3, 3, 6), room('e', 6, 3, 9, 6), room('s', 0, 6, 9, 9)]);
    expect(shaft([4.5, 3], X)).toBe(0); expect(shaft([3, 4.5], Y)).toBe(0);
    const court = outerWalls([room('n', 0, 0, 9, 3), room('w', 0, 3, 3, 6), room('e', 6, 3, 9, 6)]);
    expect(court([4.5, 3], X)).toBe(1); expect(court([3, 4.5], Y)).toBe(-1);
  });
  it('cuts a wall where the next room ends, and keeps an outside wall whole up to its inner corner', () => {
    const outer = outerWalls([room('a', 0, 0, 4, 6), room('b', 4.12, 0, 8, 3)]), runs = outerRuns([4, 0], [4, 6], outer);
    expect(runs.map(r => !!r.outer)).toEqual([false, true]);
    expect(Math.abs(runs[0]!.b[1] - 3)).toBeLessThan(.6); expect(runs[0]!.b).toEqual(runs[1]!.a);
    expect(outerRuns([4.12, 3], [8, 3], outer).map(r => r.outer)).toEqual([1]);
  });
  it('stays quick on a very large plan', () => {
    const rooms = Array.from({ length: 80 }, (_, i) => room(`r${i}`, i % 10 * 12, Math.floor(i / 10) * 12, i % 10 * 12 + 11.8, Math.floor(i / 10) * 12 + 11.8)), start = performance.now();
    expect(outerWalls(rooms)([0, 5], Y)).toBe(1); expect(performance.now() - start).toBeLessThan(1500);
  });
});
