import { describe, expect, it } from 'vitest';
import { GestureThread, knotName, knotTime, knotWords } from '../frontend/v2/thread';
import { Lessons } from '../frontend/v2/guide';
import type { HAState } from '../shared/models';

const s = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): [string, HAState] => [entity_id, { entity_id, state, attributes }];
const states = Object.fromEntries([s('light.a', 'on', { brightness: 128 }), s('light.b', 'off'), s('cover.salon', 'open', { device_class: 'shutter', current_position: 100, supported_features: 15 }), s('cover.portail', 'closed', { device_class: 'gate', supported_features: 3 }),
  s('media_player.a', 'playing', { volume_level: .3 }), s('climate.a', 'heat', { temperature: 20 }), s('lock.porte', 'locked'), s('scene.film', 'x')]);
const rooms = [{ id: 'salon', name: 'Salon', polygon: [], entityIds: ['light.a', 'cover.salon', 'media_player.a'] }, { id: 'cuisine', name: 'Cuisine', polygon: [], entityIds: ['light.b', 'climate.a'] }] as never;
const make = () => { const t = new GestureThread(); return { t, send: (what: string, data: Record<string, unknown>, now = 0) => { const [domain, service] = what.split('.') as [string, string]; t.record(domain, service, data, states, () => ['light.a', 'cover.portail', 'cover.salon'], now); } }; };

describe('the last gestures', () => {
  it('tells what was asked and where, from the orders themselves', () => {
    const { t, send } = make(), say = (what: string, data: Record<string, unknown>, now: number) => { send(what, data, now); return `${knotName(t.knots[0]!, rooms, states, id => id)}: ${knotWords(t.knots[0]!)}`; };
    expect(say('light.turn_on', { entity_id: 'light.a', brightness_pct: 40 }, 0)).toMatch(/^Salon: Lumière à 40.%$/);
    expect(say('light.turn_off', { entity_id: ['light.a', 'light.b'] }, 10_000)).toBe('Salon + Cuisine: Lumières éteintes');
    expect(say('cover.close_cover', { entity_id: 'cover.salon' }, 20_000)).toBe('Salon: Volet fermé');
    expect(say('media_player.media_pause', { entity_id: 'media_player.a' }, 30_000)).toBe('Salon: Musique en pause');
    expect(say('climate.set_temperature', { entity_id: 'climate.a', temperature: 21.5 }, 40_000)).toBe('Cuisine: 21,5° demandés');
  });
  it('makes one gesture of what is sent together, or set again a moment later', () => {
    const { t, send } = make(); send('light.turn_on', { entity_id: 'light.a', brightness_pct: 20 }); send('light.turn_on', { entity_id: 'light.a', brightness_pct: 60 }, 3000); expect(t.knots).toHaveLength(1); expect(t.knots[0]!.aims['light.a']!.pct).toBe(60);
    send('cover.close_cover', { entity_id: 'cover.salon' }, 3100); expect(t.knots).toHaveLength(1);
    send('light.turn_off', { entity_id: 'light.a' }, 60_000); expect(t.knots).toHaveLength(2);
    for (let i = 0; i < 12; i++) send('light.toggle', { entity_id: 'light.b' }, 100_000 * (i + 2)); expect(t.knots).toHaveLength(8);
  });
  it('never keeps a gate, a lock or a song skipped, not even through a scene', () => {
    const { t, send } = make(); send('cover.open_cover', { entity_id: 'cover.portail' }); send('lock.unlock', { entity_id: 'lock.porte' }); send('media_player.media_next_track', { entity_id: 'media_player.a' }); expect(t.knots).toEqual([]);
    send('scene.turn_on', { entity_id: 'scene.film' }); expect(t.knots[0]!.ids).toEqual(['light.a', 'cover.salon']); expect(knotWords(t.knots[0]!)).toBe('Scène lancée');
    expect(Object.keys(t.entities(t.knots[0]!))).not.toContain('cover.portail');
  });
  it('is put back as before, from here or from elsewhere on the page', () => {
    const { t, send } = make(); send('light.turn_off', { entity_id: 'light.a' }); expect(t.entities(t.knots[0]!)['light.a']).toMatchObject({ state: 'on', brightness: 128 }); expect(t.without(t.knots[0]!)[0]).toMatchObject({ entity_id: 'light.a', state: 'on' });
    send('scene.apply', { entities: { 'light.a': {} } }); expect(t.knots[0]!.undone).toBe(true); expect(t.knots).toHaveLength(1);
  });
  it('says when', () => { const now = new Date(2026, 11, 28, 18).getTime(); expect(knotTime(now - 5000, now)).toBe('À l’instant'); expect(knotTime(now - 240_000, now)).toBe('Il y a 4 min'); expect(knotTime(now - 3 * 3_600_000, now)).toBe('15:00'); });
});

describe('the gestures that show themselves', () => {
  const store = (kept?: string) => { const m = new Map(kept ? [['mp-nexus.gestures', kept]] : []); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
  it('stop once done, or after four times, and this is kept', () => {
    const kept = store(), l = new Lessons(kept, ['sphere']); expect(l.wants('sphere')).toBe(false); expect(l.wants('press')).toBe(true);
    l.learnt('press'); for (let i = 0; i < 4; i++) l.seen('loop'); const again = new Lessons(kept); expect(again.wants('press')).toBe(false); expect(again.wants('loop')).toBe(false); expect(again.wants('carry')).toBe(true); expect(again.over).toBe(false);
  });
  it('survive a store that says nothing useful', () => { expect(new Lessons(store('nonsense')).wants('press')).toBe(true); expect(new Lessons(store('null')).wants('press')).toBe(true); expect(new Lessons(undefined).wants('press')).toBe(true); });
});
