import { describe, expect, it } from 'vitest';
import { duskAt, readDay, replayRows, replayStates, rowAt, spans, SLICES } from '../frontend/v2/replay';
import { skyAir } from '../frontend/v2/sky';
import type { SpatialRoom } from '../shared/spatial';

const H = 3_600_000, T = Date.parse('2026-09-12T00:00:00Z');
const kept = (...items: [number, string, Record<string, unknown>?][]) => items.map(([h, state, attributes = {}]) => ({ at: T + h * H, state, attributes }));

describe('plan replay', () => {
  it('uses the recorded state at the selected moment and never borrows live data', () => {
    const rows = replayRows({ 'light.a': [
      { s: 'off', lu: 1000, a: { brightness: 0 } }, { s: 'on', lu: 2000, a: { brightness: 100 } },
    ] }, ['light.a', 'light.missing']);
    expect(replayStates(rows, 999_000)['light.a']?.state).toBe('unknown');
    expect(replayStates(rows, 1_500_000)['light.a']).toMatchObject({ state: 'off', attributes: { brightness: 0 } });
    expect(replayStates(rows, 2_100_000)['light.a']).toMatchObject({ state: 'on', attributes: { brightness: 100 } });
    expect(replayStates(rows, 2_100_000)['light.missing']).toMatchObject({ state: 'unknown', attributes: {} });
  });
  it('finds the row in force, on its very moment included', () => {
    const rows = kept([1, 'a'], [2, 'b'], [3, 'c']);
    expect([0, 1, 1.5, 2, 9].map(h => rowAt(rows, T + h * H)?.state)).toEqual([undefined, 'a', 'a', 'b', 'c']);
    expect(rowAt(undefined, T)).toBeUndefined();
  });
  it('joins what holds, from the start of the day to its end', () => {
    expect(spans(kept([-1, 'on'], [2, 'on'], [3, 'off'], [5, 'on']), T, T + 6 * H, r => r.state === 'on')).toEqual([{ start: T, end: T + 3 * H }, { start: T + 5 * H, end: T + 6 * H }]);
  });
  it('brings the night in softly and says nothing without the sun', () => {
    const sun = kept([0, 'below_horizon'], [7, 'above_horizon'], [19, 'below_horizon']);
    expect(duskAt(sun, T + 3 * H)).toBe(1); expect(duskAt(sun, T + 12 * H)).toBe(0);
    expect(duskAt(sun, T + 7 * H)).toBeCloseTo(.5); expect(duskAt(sun, T + 19 * H)).toBeCloseTo(.5);
    expect(duskAt(sun, T + 18.8 * H)).toBeLessThan(duskAt(sun, T + 19.2 * H)!);
    expect(duskAt(undefined, T)).toBeUndefined();
  });
  it('reads the day from the records alone', () => {
    const room = { id: 'r', name: 'Salon', polygon: [], entityIds: ['light.a', 'light.b', 'sensor.t', 'binary_sensor.w'] } as unknown as SpatialRoom;
    const live = { 'binary_sensor.w': { entity_id: 'binary_sensor.w', state: 'on', attributes: { device_class: 'window' } }, 'sensor.t': { entity_id: 'sensor.t', state: '30', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } } };
    const rows = { 'light.a': kept([0, 'on'], [12, 'off']), 'light.b': kept([0, 'off']), 'sensor.t': kept([6, '20']), 'binary_sensor.w': kept([0, 'off'], [8, 'on'], [9, 'off']),
      'person.a': kept([0, 'home'], [8, 'not_home'], [10, 'unknown'], [11, 'not_home'], [18, 'home']), 'scene.s': kept([0, 'unknown'], [20, new Date(T + 20 * H).toISOString()]), 'sun.sun': [] };
    const day = readDay(rows, [room], live, T, T + 24 * H);
    expect(day.lights).toHaveLength(SLICES);
    expect([day.lights[0], day.lights.at(-1)]).toEqual([.5, 0]);
    // Before the first reading the curve is absent; it is not today's 30 °C.
    expect([day.warmth[0], day.warmth.at(-1)]).toEqual([undefined, 20]);
    expect(day.open).toEqual([{ start: T + 8 * H, end: T + 9 * H }]);
    expect(day.people[0]!.home).toEqual([{ start: T, end: T + 8 * H }, { start: T + 18 * H, end: T + 24 * H }]);
    expect(day.marks.map(m => [m.kind, (m.at - T) / H])).toEqual([['away', 8], ['home', 18], ['scene', 20]]);
    expect(day.sky).toEqual([]);
  });
});

describe('weather over the photo', () => {
  const sky = (state: string, attributes = {}) => skyAir({ state, attributes });
  it('follows the conditions of Home Assistant and leaves the others clear', () => {
    expect(sky('pouring')).toMatchObject({ rain: 1, snow: 0 }); expect(sky('snowy')).toMatchObject({ rain: 0, snow: 1 });
    expect(sky('cloudy').cover).toBeGreaterThan(sky('partlycloudy').cover);
    for (const clear of [sky('sunny'), sky('clear-night'), sky('exceptional'), sky('unavailable'), skyAir(undefined)]) expect(clear).toEqual({ cover: 0, rain: 0, snow: 0, wind: 0, fog: 0 });
  });
  it('reads the wind in its own unit and ignores one it does not know', () => {
    expect(sky('sunny', { wind_speed: 10, wind_speed_unit: 'm/s' }).wind).toBeCloseTo(.45);
    expect(sky('sunny', { wind_speed: 36, wind_speed_unit: 'km/h' }).wind).toBeCloseTo(.45);
    expect(sky('sunny', { wind_speed: 9, wind_speed_unit: 'Beaufort' }).wind).toBe(0);
  });
});
