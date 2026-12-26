import { describe, expect, it } from 'vitest';
import { slide, stands, turned } from '../shared/arrange';
import type { Point, SpatialFurniture } from '../shared/spatial';

const room = { polygon: [[0, 0], [5, 0], [5, 4], [0, 4]] as Point[] }, sofa: SpatialFurniture = { id: 's', kind: 'sofa', at: [2.5, 2], width: 2, depth: 1 };
describe('furniture moved by hand', () => {
  it('goes where it is taken, away from the walls', () => { expect(slide(room, sofa, [2.2, 2.31])).toEqual([2.2, 2.31]); });
  it('stops at a wall, glides along it and settles in a corner', () => {
    expect(slide(room, sofa, [3, 9])).toEqual([3, 3.45]); expect(slide(room, sofa, [9, 9])).toEqual([3.95, 3.45]); expect(slide(room, sofa, [-4, 2])).toEqual([1.05, 2]);
  });
  it('comes flush with a wall it is brought near', () => { expect(slide(room, sofa, [2.5, .6])).toEqual([2.5, .55]); expect(slide(room, sofa, [2.5, .8])).toEqual([2.5, .8]); });
  it('keeps its own width along the wall once turned', () => { expect(slide(room, { ...sofa, rotation: 90 }, [9, 2])).toEqual([4.45, 2]); });
  it('stays in a room at an angle, and in the arm of an L', () => {
    const c = Math.cos(.4), s = Math.sin(.4), tilted = { polygon: room.polygon.map(([x, y]): Point => [x * c - y * s, x * s + y * c]) }, corner = { polygon: [[0, 0], [6, 0], [6, 2], [2, 2], [2, 6], [0, 6]] as Point[] };
    for (const [shape, item] of [[tilted, { ...sofa, rotation: turned(tilted, 20) }], [corner, { ...sofa, width: 1.4, depth: .8 }]] as const) for (let x = -2; x <= 7; x += .37) for (let y = -2; y <= 7; y += .37) { const at = slide(shape, item, [x, y]); if (at) expect(stands(shape, { ...item, at }), `${x} ${y}`).toBe(true); }
    expect(slide(corner, { ...sofa, width: 1.4, depth: .8 }, [5, 1])).toEqual([5, 1]);
  });
  it('refuses what does not fit', () => { expect(slide(room, { ...sofa, width: 8 }, [2.5, 2])).toBeUndefined(); });
  it('turns by steps of 15° counted from the walls', () => {
    expect(turned(room, 52)).toBe(45); expect(turned(room, -92)).toBe(270); expect(turned(room, 359)).toBe(0);
    const c = Math.cos(Math.PI / 18), s = Math.sin(Math.PI / 18); expect(turned({ polygon: room.polygon.map(([x, y]): Point => [x * c - y * s, x * s + y * c]) }, 101)).toBe(100);
  });
});
