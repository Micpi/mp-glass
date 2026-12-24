import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { sunOver, sunPath } from '../frontend/v2/sun';
import { sunBeam, sunVector, type PlanSun } from '../frontend/spatial/sunlight';

describe('the sun over the home', () => {
  it('stands where the almanac has it', () => {
    // Paris, summer solstice, near the local noon: 64.6 degrees high, due south.
    const noon = sunOver(Date.parse('2026-06-21T11:52:00Z'), 48.857, 2.352);
    expect(noon.elevation).toBeCloseTo(64.6, 0); expect(Math.abs(noon.azimuth - 180)).toBeLessThan(2);
    // Sydney, summer: the sun passes in the north.
    const south = sunOver(Date.parse('2026-12-21T01:55:00Z'), -33.87, 151.21);
    expect(south.elevation).toBeGreaterThan(75); expect(Math.min(south.azimuth, 360 - south.azimuth)).toBeLessThan(20);
    expect(sunOver(Date.parse('2026-12-21T23:50:00Z'), 48.857, 2.352).elevation).toBeLessThan(-60);
  });
  it('rises in the east and sets in the west', () => {
    const day = sunPath(Date.parse('2026-03-20T12:00:00Z'), 45, 5).filter(s => s.elevation > 0);
    const [first, last] = [day[0]!, day.at(-1)!].sort((a, b) => a.azimuth - b.azimuth);
    expect(first!.azimuth).toBeGreaterThan(80); expect(first!.azimuth).toBeLessThan(100); expect(last!.azimuth).toBeGreaterThan(260); expect(last!.azimuth).toBeLessThan(280);
  });
});

describe('the sun in the plan', () => {
  const room = { id: 'a', name: 'A', polygon: [[0, 0], [4, 0], [4, 4], [0, 4]] } as never;
  const window = { center: [2, 0], tangent: [1, 0], inward: [0, 1], width: 2, height: 1.2, sill: .9, closed: 0 } as const;
  const sun = (azimuth: number, north?: number, elevation = 40): PlanSun => ({ now: { elevation, azimuth }, path: [], clear: 1, north });
  it('turns with the north of the plan', () => {
    const v = sunVector({ elevation: 0, azimuth: 90 }, 0); expect(v.x).toBeCloseTo(1); expect(v.z).toBeCloseTo(0);
    expect(sunVector({ elevation: 0, azimuth: 0 }, 0).z).toBeCloseTo(-1); expect(sunVector({ elevation: 0, azimuth: 0 }, 90).x).toBeCloseTo(1);
  });
  it('comes in through the windows that face it, never on a guess', () => {
    expect(sunBeam(sun(180, 180), window, room, 0).length).toBe(2);
    expect(sunBeam(sun(0, 180), window, room, 0)).toEqual([]);
    expect(sunBeam(sun(180), window, room, 0)).toEqual([]);
    expect(sunBeam(sun(180, 180, -5), window, room, 0)).toEqual([]);
    expect(sunBeam(sun(180, 180), { ...window, closed: 1 }, room, 0)).toEqual([]);
    expect(sunBeam({ ...sun(180, 180), clear: 0 }, window, room, 0)).toEqual([]);
  });
  it('stays within the walls of the room', () => {
    for (const mesh of sunBeam(sun(200, 180, 12), window, room, 0)) { const box = new T.Box3().setFromObject(mesh); expect(box.min.x).toBeGreaterThan(-.01); expect(box.max.x).toBeLessThan(4.01); expect(box.max.z).toBeLessThan(4.01); }
  });
});
