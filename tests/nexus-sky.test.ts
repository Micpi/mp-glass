import { describe, expect, it } from 'vitest';
import { alongArch, arch, moonOver, onArch, skyBody, sunDay } from '../frontend/v2/course';
import { daysOf, deg, hourAt, readHours } from '../frontend/v2/forecast';

const PARIS = [48.857, 2.352] as const, near = (at: number, told: string, minutes: number) => expect(Math.abs(at - Date.parse(told)) / 60_000).toBeLessThan(minutes);

describe('the way of the sun and of the moon', () => {
  it('rises and sets when the almanac says so', () => {
    const summer = sunDay(Date.parse('2026-06-21T12:00:00Z'), ...PARIS), winter = sunDay(Date.parse('2026-12-21T12:00:00Z'), ...PARIS);
    near(summer.rise, '2026-06-21T03:47:00Z', 4); near(summer.set, '2026-06-21T19:58:00Z', 4);
    near(winter.rise, '2026-12-21T07:41:00Z', 4); near(winter.set, '2026-12-21T15:56:00Z', 4);
  });
  it('knows the true moon', () => {
    expect(moonOver(Date.parse('2026-12-24T01:28:00Z'), ...PARIS).lit).toBeGreaterThan(.99);
    expect(moonOver(Date.parse('2026-08-28T04:18:00Z'), ...PARIS).lit).toBeGreaterThan(.99);
    expect(moonOver(Date.parse('2026-08-12T17:37:00Z'), ...PARIS).lit).toBeLessThan(.01);
    expect(moonOver(Date.parse('2026-08-18T12:00:00Z'), ...PARIS).waxing).toBe(true); expect(moonOver(Date.parse('2026-09-04T12:00:00Z'), ...PARIS).waxing).toBe(false);
  });
  it('shows one body at a time, half way through its course at its highest', () => {
    const noon = skyBody(Date.parse('2026-06-21T11:52:00Z'), ...PARIS)!; expect(noon.kind).toBe('sun'); expect(noon.t).toBeCloseTo(.5, 1);
    // The full moon of December, in the middle of the night; the new moon of August leaves the sky empty.
    expect(skyBody(Date.parse('2026-12-24T00:30:00Z'), ...PARIS)!.kind).toBe('moon');
    expect(skyBody(Date.parse('2026-08-12T23:30:00Z'), ...PARIS)?.kind).not.toBe('sun');
    // Where the sun never sets that day, nothing breaks.
    expect(() => skyBody(Date.parse('2026-06-21T00:00:00Z'), 78, 15)).not.toThrow(); expect(() => skyBody(Date.parse('2026-12-21T12:00:00Z'), 78, 15)).not.toThrow();
  });
  it('is drawn from one side to the other, and turned over when the east is on the right', () => {
    const keep = { top: 84, right: 170, bottom: 150, left: 90 }, a = arch(1440, 900, keep, 100), b = arch(1440, 900, keep, 100, 1, true);
    expect(onArch(a, .1).x).toBeLessThan(onArch(a, .9).x); expect(onArch(b, .1).x).toBeGreaterThan(onArch(b, .9).x); expect(onArch(a, .5).y).toBeLessThan(onArch(a, .1).y);
    for (const t of [.2, .5, .8]) { const p = onArch(b, t); expect(alongArch(b, p.x, p.y)).toBeCloseTo(t, 1); }
  });
});

describe('the forecast', () => {
  const at = (h: number) => new Date(2026, 11, 28, h).getTime(), told = (h: number, temperature: unknown, condition = 'cloudy') => ({ datetime: new Date(at(h)).toISOString(), temperature, condition });
  it('keeps what has an hour and a temperature, in order', () => {
    expect(readHours(undefined)).toEqual([]); expect(readHours({})).toEqual([]);
    const hours = readHours([told(12, 6), { datetime: 'soon', temperature: 3 }, told(11, null), told(10, '4', 'rainy')]);
    expect(hours.map(h => [h.at, h.temperature, h.state])).toEqual([[at(10), 4, 'rainy'], [at(12), 6, 'cloudy']]); expect(hours[0]).toMatchObject({ rain: 0 });
  });
  it('slides the figures between two hours and keeps the sky of the hour', () => {
    const hours = readHours([told(10, 4, 'rainy'), told(12, 8)]);
    expect(hourAt(hours, at(11))).toMatchObject({ temperature: 6, state: 'rainy' }); expect(hourAt(hours, at(6))!.temperature).toBe(4); expect(hourAt(hours, at(20))!.temperature).toBe(8); expect(hourAt([], 0)).toBeUndefined();
  });
  it('tells its days, without the last hours of a day it hardly knows', () => {
    const hours = readHours(Array.from({ length: 28 }, (_, h) => told(h, h < 24 ? h - 5 : 0, h > 9 && h < 18 ? 'snowy' : 'cloudy'))), days = daysOf(hours);
    expect(days).toHaveLength(1); expect(days[0]).toMatchObject({ low: -5, high: 18, state: 'snowy' });
  });
  it('writes a degree as it is read', () => { expect(deg(-.2)).toBe('0°'); expect(deg(-3.4)).toBe('−3°'); expect(deg(17.6)).toBe('18°'); });
});
