import { describe, expect, it } from 'vitest';
import { birthStrokes, HouseBirth } from '../frontend/spatial/birth';
import { houseDay, Visits } from '../frontend/v2/plus';
import { wallSegments, type Point, type SpatialRoom } from '../shared/spatial';

const room = (id: string, polygon: Point[]) => ({ id, name: id, polygon, entityIds: [] }) as unknown as SpatialRoom;
const segments = wallSegments([room('a', [[0, 0], [4, 0], [4, 3], [0, 3]]), room('b', [[4, 0], [9, 0], [9, 3], [4, 3]])]);

describe('the house drawing itself', () => {
  it('starts from the corner nearest to the eye and climbs the walls before running along their tops', () => {
    const { strokes, end } = birthStrokes([{ segments, elevation: 0, height: 2.5 }], { x: 20, z: 10 });
    const first = strokes.reduce((a, b) => Math.min(b.t0, b.t1) < Math.min(a.t0, a.t1) ? b : a);
    expect([first.a, first.b].some(p => p[0] === 9 && p[2] === 3)).toBe(true);
    const foot = strokes.filter(s => !s.a[1] && !s.b[1]), top = strokes.filter(s => s.a[1] && s.b[1]), posts = strokes.filter(s => s.a[1] !== s.b[1]);
    expect(foot).toHaveLength(segments.length); expect(top).toHaveLength(segments.length);
    // One post a corner: the four of the house and the two ends of the partition.
    expect(posts).toHaveLength(6);
    // A line goes on where the one before it ended: each corner has one moment, whichever wall reaches it.
    const moments = new Map<string, number>();
    for (const s of foot) for (const [p, t] of [[s.a, s.t0], [s.b, s.t1]] as const) { const key = p.join(); if (moments.has(key)) expect(t).toBeCloseTo(moments.get(key)!); else moments.set(key, t); }
    for (const post of posts) expect(post.t0).toBeGreaterThan(moments.get(post.a.join())!);
    expect(end).toBeLessThan(2.5);
  });
  it('draws only the floor when the walls are lowered, and nothing without a wall', () => {
    expect(birthStrokes([{ segments, elevation: 0, height: 0 }], { x: 0, z: 0 }).strokes).toHaveLength(segments.length);
    expect(birthStrokes([], { x: 0, z: 0 })).toEqual({ strokes: [], end: 0 });
  });
  it('lights the rooms one after the other once the house is there, and hurries when touched', () => {
    const run = (rush: boolean) => {
      const { strokes, end } = birthStrokes([{ segments, elevation: 0, height: 2.5 }], { x: 0, z: 0 });
      let named = 0, time = 0; const at: number[] = [], waiting = ['a', 'b', 'c'], birth = new HouseBirth(strokes, end, () => { named++; });
      birth.rush = rush;
      while (!birth.over || waiting.length) { time += .016; const lit = birth.step(.016, 800, 600, 1, waiting); if (lit) { expect(birth.seen).toBeGreaterThan(.5); expect(waiting.shift()).toBe(lit); at.push(time); } }
      birth.dispose(); expect(named).toBe(1); expect(birth.seen).toBe(1);
      return { time, at };
    };
    const calm = run(false), fast = run(true);
    expect(calm.at[1]! - calm.at[0]!).toBeGreaterThan(.2); expect(calm.time).toBeLessThan(3.6);
    expect(fast.time).toBeLessThan(1);
  });
  it('knows an opening from a glance elsewhere or another page of Nexus', () => {
    const visits = new Visits(30_000), home = {}, lights = {}, opened = () => { const due = visits.due; visits.due = false; return due; };
    visits.come(home, 0); expect(opened()).toBe(true);
    // Another page, whichever of the two Home Assistant plugs first, even long after.
    visits.leave(home, 60_000); visits.come(lights, 60_010); expect(opened()).toBe(false);
    visits.come(home, 200_000); visits.leave(lights, 200_010); expect(opened()).toBe(false);
    // Hidden then removed counts once, from the moment it was hidden.
    visits.leave(home, 300_000); visits.leave(home, 325_000); visits.come(home, 329_000); expect(opened()).toBe(false);
    visits.leave(home, 400_000); visits.leave(home, 425_000); visits.come(home, 430_000); expect(opened()).toBe(true);
  });
  it('counts a late evening in the day it began', () => {
    expect(houseDay(new Date(2026, 11, 26, 23, 50))).toBe('2026-12-26');
    expect(houseDay(new Date(2026, 11, 27, 2, 30))).toBe('2026-12-26');
    expect(houseDay(new Date(2026, 11, 27, 4, 1))).toBe('2026-12-27');
  });
});
