import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { glassFurniture, glassParts, rounded } from '../frontend/spatial/furniture';
import { FURNITURE_KINDS, FURNITURE_SIZES, type Point } from '../shared/spatial';

const values = (object: T.Object3D | undefined, name: string) => Array.from((object as T.Mesh).geometry.getAttribute(name).array);
describe('glass furniture', () => {
  it('keeps every kind within its own footprint, above its foot', () => {
    for (const kind of FURNITURE_KINDS) {
      const size = FURNITURE_SIZES[kind];
      for (const part of glassParts({ kind, ...size })) {
        expect(part.to, kind).toBeGreaterThan(part.from); expect(part.from, kind).toBeGreaterThanOrEqual(0);
        for (const { at: [x, z], out } of rounded(part.points, part.round)) {
          expect(Math.abs(x), kind).toBeLessThanOrEqual(size.width / 2 + 1e-6); expect(Math.abs(z), kind).toBeLessThanOrEqual(size.depth / 2 + 1e-6);
          expect(Math.hypot(...out)).toBeCloseTo(1);
        }
      }
      for (const n of [...values(glassFurniture([{ kind, ...size, at: [0, 0], rotation: 30, elevation: 0 }], 0, 2.3)[1], 'position')]) expect(Number.isFinite(n), kind).toBe(true);
    }
  });
  it('gives a sofa as many cushions as people it seats, and a narrow one stays whole', () => {
    const seats = (width: number) => glassParts({ kind: 'sofa', width, depth: .95, height: .8 }).filter(p => p.body === 1.2).length;
    expect([seats(1.2), seats(2.1), seats(2.9)]).toEqual([1, 2, 3]);
    for (const part of glassParts({ kind: 'bed', width: .2, depth: .2, height: .1 })) expect(part.to).toBeGreaterThan(part.from);
  });
  it('rounds a corner towards the outside, whichever way it is drawn', () => {
    const square: Point[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const points of [square, [...square].reverse()]) for (const { at, out } of rounded(points, .2)) { expect(at[0] * out[0] + at[1] * out[1]).toBeGreaterThan(.9); expect(Math.hypot(...at)).toBeLessThan(1.35); }
  });
  it('shares the lamps of its room and never answers to a touch', () => {
    const lamps = { strength: { value: .8 }, lampCount: { value: 1 }, lamps: { value: [] }, levels: { value: [] }, spreads: { value: [] }, reach: { value: 3 }, tints: { value: [] } };
    const drawn = glassFurniture([{ kind: 'sofa', ...FURNITURE_SIZES.sofa, at: [2, 1], rotation: 0, elevation: 0 }], 0, 2.3, lamps);
    for (const object of drawn.slice(1) as T.Mesh<T.BufferGeometry, T.ShaderMaterial>[]) { expect(object.material.uniforms.power).toBe(lamps.strength); expect(object.material.uniforms.strength).not.toBe(lamps.strength); }
    expect(new T.Raycaster(new T.Vector3(2, 5, 1), new T.Vector3(0, -1, 0)).intersectObjects(drawn)).toHaveLength(0);
    // What hangs on a wall leaves no shade on the floor.
    expect(values(glassFurniture([{ kind: 'shelf', ...FURNITURE_SIZES.shelf, at: [2, 1], rotation: 0, elevation: 1 }], 0, 2.3)[0], 'position')).toHaveLength(0);
  });
});
