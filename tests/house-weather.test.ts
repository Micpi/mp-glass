import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { HouseWeather } from '../frontend/spatial/weather';
import { wallSegments, type Point, type SpatialFloor } from '../shared/spatial';

const room = (id: string, polygon: Point[]) => ({ id, name: id, polygon, entityIds: [] });
const floor = { id: 'rdc', name: 'RDC', elevation: 0, height: 2.5, rooms: [room('a', [[0, 0], [4, 0], [4, 3], [0, 3]]), room('b', [[4, 0], [9, 0], [9, 3], [4, 3]])] } as unknown as SpatialFloor;
const build = () => new HouseWeather(floor, wallSegments(floor.rooms), new T.Vector3(4.5, 0, 1.5), 6, () => undefined);
const shown = (weather: HouseWeather) => weather.group.children.filter(object => object.visible);
const points = (object: T.Object3D) => { const at = (object as T.Mesh).geometry.getAttribute('position'); return Array.from({ length: at.count }, (_, i) => [at.getX(i), at.getZ(i)] as const); };

describe('the weather on the house', () => {
  it('shows nothing under a clear sky, and nothing keeps moving', () => {
    const weather = build(); weather.set(undefined, false); weather.step(.05, 600);
    expect(shown(weather)).toHaveLength(0); expect(weather.moving).toBe(false); expect(weather.blowing).toBe(false);
  });
  it('comes little by little, settles, and leaves', () => {
    const weather = build(); weather.set({ rain: 0, snow: 1, wind: 0 }, false);
    expect(shown(weather)).toHaveLength(0); expect(weather.moving).toBe(true);
    weather.step(.1, 600); const first = weather.now.snow; expect(first).toBeGreaterThan(0); expect(first).toBeLessThan(.1);
    for (let i = 0; i < 600; i++) weather.step(.1, 600);
    expect(weather.now.snow).toBe(1);
    weather.set(undefined, false); for (let i = 0; i < 600; i++) weather.step(.1, 600);
    expect(weather.now.snow).toBe(0); expect(weather.moving).toBe(false); expect(shown(weather)).toHaveLength(0);
  });
  it('without movement leaves what lies and hangs nothing in the air', () => {
    const weather = build(); weather.set({ rain: 0, snow: 1, wind: 0 }, true);
    expect(shown(weather).length).toBeGreaterThan(0); expect(shown(weather).some(object => object instanceof T.Points)).toBe(false);
    weather.set({ rain: 1, snow: 0, wind: 0 }, true);
    expect(shown(weather).length).toBeGreaterThan(0); expect(shown(weather).some(object => object instanceof T.LineSegments)).toBe(false);
  });
  it('leaves the curtains alone in a breeze', () => {
    const weather = build(); weather.set({ rain: 0, snow: 0, wind: .15 }, false); weather.step(.1, 600);
    expect(weather.blowing).toBe(false); expect(weather.wind).toBe(0);
    weather.set({ rain: 0, snow: 0, wind: .8 }, false); expect(weather.blowing).toBe(true);
    for (let i = 0; i < 200; i++) weather.step(.1, 600);
    expect(weather.wind).toBeGreaterThan(.5);
    weather.set(undefined, false); for (let i = 0; i < 200; i++) weather.step(.1, 600);
    expect(weather.blowing).toBe(false); expect(weather.wind).toBe(0);
  });
  it('falls around the house and never inside it', () => {
    const weather = build(), loose = weather.group.children.filter(object => object instanceof T.Points || object instanceof T.LineSegments);
    expect(loose).toHaveLength(2);
    for (const object of loose) for (const [x, z] of points(object)) expect(x > 0 && x < 9 && z > 0 && z < 3).toBe(false);
  });
  it('covers the outer walls only, and joins at the corners', () => {
    const weather = build(), all = weather.group.children.filter(object => object instanceof T.Mesh).flatMap(points);
    // The partition between the two rooms stands at x = 4: nothing lies along it.
    expect(all.some(([x, z]) => Math.abs(x - 4) < .2 && z > .5 && z < 2.5)).toBe(false);
    for (const [x, z] of [[-.08, -.08], [9.08, 3.08]] as const) expect(all.some(p => Math.hypot(p[0] - x, p[1] - z) < .12)).toBe(true);
  });
});
