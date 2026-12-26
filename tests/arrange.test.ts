import { describe, expect, it } from 'vitest';
import { mediaRotation, slide, slideMedia, slideOpening, stands, turned } from '../shared/arrange';
import type { Point, SpatialFurniture, SpatialOpening, SpatialRoom } from '../shared/spatial';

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

describe('doors, windows and players moved by hand', () => {
  const door: SpatialOpening = { id: 'd', kind: 'door', side: 0, at: .5, width: 1 }, window: SpatialOpening = { id: 'w', kind: 'window', side: 0, at: .8, width: 1 };
  const house = { id: 'r', name: 'R', polygon: room.polygon, openings: [door, window] } as unknown as SpatialRoom;
  it('slides a door along its wall and onto the next one', () => { expect(slideOpening(house, door, [1, .4])).toEqual({ side: 0, at: .2 }); expect(slideOpening(house, door, [-1, 3])).toEqual({ side: 3, at: .25 }); });
  it('keeps it whole on the wall, and centred when near the middle', () => { expect(slideOpening(house, door, [.1, -.3])).toEqual({ side: 0, at: .1 }); expect(slideOpening(house, door, [2.44, 0])).toEqual({ side: 0, at: .5 }); });
  it('stops beside another opening instead of covering it', () => { expect(slideOpening(house, door, [3.6, 0])).toEqual({ side: 0, at: .6 }); expect(slideOpening(house, door, [4.4, 0])).toEqual({ side: 0, at: .6 }); });
  it('does not go to a wall too short for it', () => { expect(slideOpening({ ...house, polygon: [[0, 0], [5, 0], [5, .8], [0, .8]] }, door, [4.99, .4])).toBeUndefined(); });
  it('stands a television flush with its wall, facing the room, and keeps a speaker inside', () => {
    const at = slideMedia(room, 'tv', [5.6, 2])!; expect(at).toEqual([4.89, 2]); expect(Math.round(mediaRotation(room, at))).toBe(90);
    expect(slideMedia(room, 'speaker', [9, 9])).toEqual([4.81, 3.81]);
    for (let x = -1; x <= 6; x += .29) for (let y = -1; y <= 5; y += .31) { const p = slideMedia(room, 'tv', [x, y]); if (p) expect(stands(room, { id: '', kind: 'other', at: p, rotation: mediaRotation(room, p), width: 1.12, depth: .12 }), x + ' ' + y).toBe(true); }
  });
});
