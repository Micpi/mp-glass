import { describe, expect, it } from 'vitest';
import { catchWall, moveCorner } from '../shared/reshape';
import type { Point, SpatialRoom } from '../shared/spatial';

const box = (id: string, x: number, y: number, w: number, h: number): SpatialRoom => ({ id, name: id, polygon: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] });

describe('moveCorner', () => {
  it('keeps a rectangle square and takes the shared wall of the neighbour along', () => {
    const moved = moveCorner([box('a', 0, 0, 5, 4), box('b', 5, 0, 4, 4)], 'a', 2, [5.6, 4.52])!;
    expect(moved.get('a')).toEqual([[0, 0], [5.6, 0], [5.6, 4.5], [0, 4.5]]);
    expect(moved.get('b')).toEqual([[5.6, 0], [9, 0], [9, 4], [5.6, 4]]);
  });
  it('is drawn to the lines of the other rooms', () => {
    expect(moveCorner([box('a', 0, 0, 5, 4), box('b', 7, 0, 4, 3.4)], 'a', 2, [6.93, 3.47])!.get('a')).toEqual([[0, 0], [7, 0], [7, 3.4], [0, 3.4]]);
  });
  it('leaves a long wall shared with others where it is', () => {
    expect([...moveCorner([box('a', 0, 0, 3, 4), box('b', 3, 0, 3, 4), box('c', 0, 4, 6, 3)], 'a', 2, [3, 3.5])!.keys()]).toEqual(['a']);
  });
  it('turns a slanted wall around its other end, and keeps a room drawn at an angle square', () => {
    const slanted: SpatialRoom = { id: 's', name: 's', polygon: [[0, 0], [5, 0], [4, 4], [0, 4]] };
    expect(moveCorner([slanted], 's', 1, [5.5, 0])!.get('s')).toEqual([[0, 0], [5.5, 0], [4, 4], [0, 4]]);
    const turn = (p: Point): Point => [p[0] * Math.cos(.5) - p[1] * Math.sin(.5), p[0] * Math.sin(.5) + p[1] * Math.cos(.5)];
    const room = box('t', 0, 0, 5, 4); room.polygon = room.polygon.map(turn);
    const [a, b, c, d] = moveCorner([room], 't', 2, turn([6, 5]))!.get('t')! as [Point, Point, Point, Point];
    expect((b[0] - a[0]) * (d[0] - a[0]) + (b[1] - a[1]) * (d[1] - a[1])).toBeCloseTo(0, 0);
    expect(Math.hypot(c[0] - a[0], c[1] - a[1])).toBeCloseTo(Math.hypot(6, 5), 1);
  });
  it('refuses what would turn a room inside out or crush it', () => {
    expect(moveCorner([box('a', 0, 0, 5, 4)], 'a', 2, [-1, 4])).toBeUndefined();
    expect(moveCorner([box('a', 0, 0, 5, 4)], 'a', 2, [.05, 4])).toBeUndefined();
    expect(moveCorner([box('a', 0, 0, 5, 4)], 'x', 2, [1, 1])).toBeUndefined();
  });
});

it('a measure catches on corners, then walls, and is free elsewhere', () => {
  const rooms = [box('a', 0, 0, 5, 4)];
  expect(catchWall(rooms, [4.9, 3.88])).toEqual([5, 4]);
  expect(catchWall(rooms, [2.5, .1])).toEqual([2.5, 0]);
  expect(catchWall(rooms, [2.5, 2])).toEqual([2.5, 2]);
});
