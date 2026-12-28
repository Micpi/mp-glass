import { expect, test } from 'vitest';
import type { HAState } from '../shared/models';
import type { SpatialRoom } from '../shared/spatial';
import { broughtOrders, closes, dosed, heatModes, inside, NEUTRAL, nextSteps, whitened, whiteOf, whiteOrders, whiteRgb } from '../frontend/v2/gestures';

const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => ({ entity_id, state: value, attributes }) as unknown as HAState;
const room = (id: string, ...entityIds: string[]) => ({ id, name: id, polygon: [[0, 0], [1, 0], [1, 1]], entityIds }) as unknown as SpatialRoom;
const list = [state('light.white', 'on', { supported_color_modes: ['color_temp'], brightness: 128, color_mode: 'color_temp', color_temp_kelvin: 2700, rgb_color: [255, 167, 87], min_color_temp_kelvin: 2200, max_color_temp_kelvin: 5000 }), state('light.colour', 'on', { supported_color_modes: ['rgb'], brightness: 128, color_mode: 'rgb', rgb_color: [255, 190, 120] }),
  state('light.dim', 'on', { supported_color_modes: ['brightness'], brightness: 128 }), state('light.plain', 'off', { supported_color_modes: ['onoff'] }), state('light.dark', 'off', { supported_color_modes: ['color_temp', 'rgb'] }), state('light.lost', 'unavailable'),
  state('cover.a', 'open', { current_position: 60, supported_features: 15 }), state('cover.b', 'closed', { current_position: 0, supported_features: 15 }),
  state('climate.a', 'heat', { temperature: 21, min_temp: 7, max_temp: 30, target_temp_step: .5, hvac_modes: ['off', 'heat', 'cool', 'auto'] }), state('climate.b', 'heat', { temperature: 19, min_temp: 7, max_temp: 20, target_temp_step: .5, hvac_modes: ['off', 'heat'] }), state('climate.off', 'off', { temperature: 18, hvac_modes: ['off', 'heat', 'cool'] }),
  state('media_player.a', 'playing', { volume_level: .4, supported_features: 16389 })];
const states = Object.fromEntries(list.map(s => [s.entity_id, s]));

test('a white is asked in the words of each lamp, and never of one that has a single white', () => {
  const orders = whitened([{ domain: 'light', service: 'turn_on', data: { entity_id: ['light.white', 'light.colour', 'light.dim'], brightness_pct: 40 } }], 1, states);
  expect(orders.map(o => o.data)).toEqual([{ entity_id: 'light.white', brightness_pct: 40, color_temp_kelvin: 5000 }, { entity_id: 'light.colour', brightness_pct: 40, rgb_color: [214, 232, 255] }, { entity_id: 'light.dim', brightness_pct: 40 }]);
  expect(whitened([{ domain: 'light', service: 'turn_off', data: { entity_id: 'light.white' } }], 1, states)).toEqual([{ domain: 'light', service: 'turn_off', data: { entity_id: 'light.white' } }]);
  // The whites of the rooms; lamps that are off stay off.
  expect(whiteOrders(['light.white', 'light.dim', 'light.dark'], NEUTRAL, states).map(o => o.data)).toEqual([{ entity_id: 'light.white', color_temp_kelvin: 4000 }]); expect(whiteOrders(['light.dark'], 0, states)).toEqual([]);
  expect([whiteRgb(0), whiteRgb(NEUTRAL), whiteRgb(1)]).toEqual([[255, 190, 120], [255, 226, 196], [214, 232, 255]]);
  for (const at of [0, .2, NEUTRAL, .8, 1]) expect(whiteOf(state('light.x', 'on', { supported_color_modes: ['rgb'], color_mode: 'rgb', rgb_color: whiteRgb(at) }))).toBeCloseTo(at, 1);
  expect(whiteOf(states['light.white'])).toBe(0); expect(whiteOf(undefined)).toBe(0);
});
test('the ways of heating are those shared by what is on; what is off is never woken', () => {
  expect(heatModes(['climate.a', 'climate.off'], states)).toEqual({ ids: ['climate.a'], modes: ['heat', 'auto', 'cool'], at: 0 });
  expect(heatModes(['climate.a', 'climate.b'], states).modes).toEqual(['heat']); expect(heatModes(['climate.off'], states)).toMatchObject({ ids: [], modes: [] });
});
test('a room takes the light, the opening or the temperature of another, as far as it can', () => {
  expect(broughtOrders('light', ['light.white'], ['light.dark', 'light.colour'], states).map(o => o.data)).toEqual([{ entity_id: 'light.colour', brightness_pct: 50, rgb_color: [255, 167, 87] }]);
  expect(broughtOrders('light', ['light.white'], ['light.dark', 'light.plain'], states).map(o => o.data)).toEqual([{ entity_id: 'light.dark', brightness_pct: 50, color_temp_kelvin: 2700 }, { entity_id: 'light.plain' }]);
  expect(broughtOrders('light', ['light.colour'], ['light.white'], states).map(o => o.data)).toEqual([{ entity_id: 'light.white', brightness_pct: 50 }]);
  // A dark room puts the other out; one that cannot be reached asks nothing.
  expect(broughtOrders('light', ['light.dark'], ['light.dim'], states)).toEqual([{ domain: 'light', service: 'turn_off', data: { entity_id: 'light.dim' } }]);
  expect(broughtOrders('light', ['light.lost'], ['light.dim'], states)).toEqual([]); expect(broughtOrders('light', ['light.dim'], ['light.lost'], states)).toEqual([]);
  expect(broughtOrders('cover', ['cover.a'], ['cover.b'], states)[0]!.data).toEqual({ entity_id: 'cover.b', position: 60 });
  expect(broughtOrders('heat', ['climate.a'], ['climate.b'], states)[0]!.data).toEqual({ entity_id: 'climate.b', temperature: 20 }); expect(broughtOrders('heat', ['climate.a'], ['climate.off'], states)).toEqual([]);
});
test('what follows is in the same rooms, of another kind, and changes something', () => {
  const rooms = [room('salon', 'light.dim', 'cover.a', 'climate.a', 'media_player.a'), room('cuisine', 'light.colour', 'cover.b')], can = { sound: true, celsius: true };
  expect(nextSteps(['light.dim'], rooms, states, can).map(s => [s.kind, s.orders[0]!.service])).toEqual([['cover', 'close_cover'], ['sound', 'media_pause'], ['heat', 'set_temperature']]);
  expect(nextSteps(['cover.a'], rooms, states, can)[0]).toMatchObject({ kind: 'light', soft: true, ids: ['light.dim'], orders: [{ data: { brightness_pct: 25 } }] });
  expect(nextSteps(['climate.a'], rooms, states, can).map(s => s.orders[0]!.service)).toEqual(['close_cover', 'turn_off', 'media_pause']);
  expect(nextSteps(['light.dim'], rooms, states, { sound: false, celsius: false }).map(s => s.kind)).toEqual(['cover']); expect(nextSteps(['light.colour'], rooms, states, can)).toEqual([]); expect(nextSteps([], rooms, states, can)).toEqual([]);
});
test('a line drawn around holds what is inside; one that comes back is no carrying', () => {
  const loop: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100], [4, 6]];
  expect(inside(loop, 50, 50)).toBe(true); expect(inside(loop, 150, 50)).toBe(false); expect(closes(loop)).toBe(true); expect(closes(loop.slice(0, 3))).toBe(false); expect(closes([])).toBe(false);
});
test('both ends of the measure stay within reach of the finger', () => {
  const wide = { up: 600, down: 600 };
  expect(dosed(80, 0, 100, 95, wide)).toBe(30); expect(dosed(80, 0, 100, -19, wide)).toBe(90); expect(dosed(80, 0, 100, 0, wide)).toBe(80);
  expect(dosed(70, 0, 100, 60, { up: 600, down: 60 })).toBe(0); expect(dosed(100, 0, 100, -40, wide)).toBe(100); expect(dosed(20, 0, 100, -30, { up: 30, down: 600 })).toBe(100);
});
