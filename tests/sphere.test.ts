import { describe, expect, it } from 'vitest';
import { asBefore, centred, changes, dimmed, foreseen, lampsOn, levelOf, moments, suitedScene, wound } from '../frontend/v2/sphere';
import type { HAState } from '../shared/models';

const s = (entity_id: string, state: string, attributes: Record<string, unknown> = {}) => ({ entity_id, state, attributes }) as unknown as HAState;
const map = (...all: HAState[]) => Object.fromEntries(all.map(x => [x.entity_id, x]));
const present = { hour: 22, away: false, lit: true, film: false, dark: true, now: 1e12 };
const scenes = [{ id: 'a', name: 'Matin', icon: 'sun' as const }, { id: 'b', name: 'Cinéma', icon: 'tv' as const }, { id: 'c', name: 'Nuit', icon: 'moon' as const }, { id: 'd', name: 'Départ', icon: 'door' as const }];

describe('the scene that suits the moment', () => {
  it('follows the hour, the film and the empty house', () => {
    expect(suitedScene(scenes, present)).toEqual({ id: 'c', moment: 'night' });
    expect(suitedScene(scenes, { ...present, hour: 7, dark: false })).toEqual({ id: 'a', moment: 'morning' });
    expect(suitedScene(scenes, { ...present, film: true })).toEqual({ id: 'b', moment: 'film' });
    expect(suitedScene(scenes, { ...present, away: true })).toEqual({ id: 'd', moment: 'away' });
    expect(suitedScene(scenes, { ...present, hour: 15, dark: false })).toBeUndefined();
    expect(moments({ ...present, away: true, lit: false })).toEqual([]);
  });
  it('does not offer again what has just run', () => {
    expect(suitedScene(scenes.map(x => ({ ...x, ran: present.now - 60_000 })), present)).toBeUndefined();
    expect(suitedScene(scenes.map(x => ({ ...x, ran: present.now - 3_600_000 })), present)?.id).toBe('c');
  });
  it('takes the middle, the others keep their order', () => {
    expect(centred(scenes, 'a').map(x => x.id)).toEqual(['b', 'a', 'c', 'd']);
    expect(centred(scenes).map(x => x.id)).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('what a scene would do and did', () => {
  const states = map(s('light.a', 'on', { brightness: 200, color_temp_kelvin: 2700, color_mode: 'color_temp' }), s('light.b', 'off'), s('light.dead', 'unavailable'), s('cover.v', 'open', { current_position: 100, supported_features: 15 }), s('lock.door', 'locked'));
  it('foresees without touching the present states, and skips what does not answer', () => {
    const next = foreseen(states, [{ entity_id: 'light.a', state: 'on', attributes: { brightness: 50, hs_color: [0, 100] } }, { entity_id: 'light.dead', state: 'on', attributes: {} }, { entity_id: 'light.none', state: 'on', attributes: {} }]);
    expect(Object.keys(next)).toEqual(['light.a']);
    expect(next['light.a']!.attributes).toMatchObject({ brightness: 50, rgb_color: [255, 0, 0], color_mode: 'rgb' }); expect(next['light.a']!.attributes.color_temp_kelvin).toBeUndefined();
    expect(states['light.a']!.attributes.brightness).toBe(200);
  });
  it('counts what changed', () => {
    const now = { ...states, ...map(s('light.a', 'off'), s('light.b', 'on'), s('cover.v', 'closing', { current_position: 100 }), s('light.dead', 'on')) };
    expect(changes(states, now, Object.keys(states))).toEqual({ off: 1, on: 1, closed: 1, opened: 0, dimmed: 0, other: 0 });
  });
  it('puts back lamps and covers, never a lock', () => {
    const back = asBefore(states, Object.keys(states));
    expect(Object.keys(back)).toEqual(['light.a', 'light.b', 'cover.v']);
    expect(back['light.a']).toEqual({ state: 'on', brightness: 200, color_temp_kelvin: 2700 }); expect(back['light.b']).toEqual({ state: 'off' }); expect(back['cover.v']).toMatchObject({ state: 'open', current_position: 100 });
  });
});

describe('the turn around the sphere', () => {
  it('keeps the lamps that are on and dim, a group standing aside for its lamps', () => {
    const states = map(s('light.a', 'on', { brightness: 255 }), s('light.b', 'on', { brightness: 128 }), s('light.off', 'off'), s('light.plug', 'on', { supported_color_modes: ['onoff'] }), s('light.group', 'on', { entity_id: ['light.a', 'light.b'] }));
    expect(lampsOn(states, Object.keys(states))).toEqual([{ id: 'light.a', pct: 100 }, { id: 'light.b', pct: 50 }]);
  });
  it('dims in proportion, puts none out, and reaches full light', () => {
    const lamps = [{ id: 'a', pct: 80 }, { id: 'b', pct: 40 }]; expect(levelOf(lamps)).toBe(60);
    expect(dimmed(lamps, 30).map(l => l.pct)).toEqual([40, 20]); expect(dimmed(lamps, 60).map(l => l.pct)).toEqual([80, 40]);
    expect(dimmed(lamps, 1).every(l => l.pct >= 1)).toBe(true); expect(dimmed(lamps, 100).map(l => l.pct)).toEqual([100, 100]);
    const up = dimmed(lamps, 80); expect(up[0]!.pct).toBeGreaterThan(80); expect(up[1]!.pct).toBeGreaterThan(40);
    expect(wound(50, 27)).toBe(60); expect(wound(95, 90)).toBe(100); expect(wound(5, -90)).toBe(1);
  });
});
