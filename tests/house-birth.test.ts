import { describe, expect, it } from 'vitest';
import { BIRTH, HouseBirth } from '../frontend/spatial/birth';
import { houseDay, Visits } from '../frontend/v2/plus';

describe('the house coming out of points of light', () => {
  it('has its points in place before its glass stands alone, whether one floor or several', () => {
    for (const end of Object.values(BIRTH)) {
      const birth = new HouseBirth(end, () => undefined); expect(birth.formed).toBe(0);
      birth.step(1, []); expect(birth.formed).toBeLessThan(.5); expect(birth.dawned).toBeGreaterThan(.9); expect(birth.seen).toBe(0);
      birth.step(4, []); expect(birth.formed).toBe(1); expect(birth.seen).toBe(1); expect(birth.over).toBe(true);
    }
    // One floor: the glass waits until nearly every point is there.
    const floor = new HouseBirth(BIRTH.floor, () => undefined); floor.step(2, []); expect(floor.seen).toBe(0); expect(floor.formed).toBeGreaterThan(.6);
  });
  it('lights the rooms one after the other once the house is there, and hurries when touched', () => {
    const run = (rush: boolean) => {
      let named = 0, time = 0; const at: number[] = [], waiting = ['a', 'b', 'c'], birth = new HouseBirth(BIRTH.floor, () => { named++; });
      birth.rush = rush;
      while (!birth.over || waiting.length) { time += .016; const lit = birth.step(.016, waiting); if (lit) { expect(birth.seen).toBeGreaterThan(.5); expect(waiting.shift()).toBe(lit); at.push(time); } }
      expect(named).toBe(1); expect(birth.seen).toBe(1);
      return { time, at };
    };
    const calm = run(false), fast = run(true);
    expect(calm.at[1]! - calm.at[0]!).toBeGreaterThan(.2); expect(calm.time).toBeLessThan(5.2);
    expect(fast.time).toBeLessThan(1.6);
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
