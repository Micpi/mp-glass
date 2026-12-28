import { expect, test } from 'vitest';
import type { HAState } from '../shared/models';
import type { SpatialRoom } from '../shared/spatial';
import { coverOrders, devicesOf, doseOf, flipOrders, foretold, pourOrders, reachOf } from '../frontend/v2/reach';

const room = (id: string, ...entityIds: string[]) => ({ id, name: id, polygon: [[0, 0], [1, 0], [1, 1]], entityIds }) as unknown as SpatialRoom;
const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => ({ entity_id, state: value, attributes }) as unknown as HAState;
const dim = { supported_color_modes: ['brightness'] };
const list = [state('light.a', 'on', { ...dim, brightness: 204 }), state('light.b', 'on', { ...dim, brightness: 102 }), state('light.c', 'off', dim), state('light.plain', 'off', { supported_color_modes: ['onoff'] }), state('light.group', 'on', { ...dim, entity_id: ['light.a', 'light.b'] }), state('light.lost', 'unavailable'),
  state('cover.a', 'open', { current_position: 60, supported_features: 15 }), state('cover.b', 'closed', { supported_features: 3 }), state('cover.garage', 'closed', { device_class: 'garage', supported_features: 3 }),
  state('climate.a', 'heat', { temperature: 20, min_temp: 10, max_temp: 28, target_temp_step: .5 }), state('climate.b', 'off', { temperature: 18 }),
  state('media_player.a', 'playing', { volume_level: .4, supported_features: 16389 }), state('media_player.b', 'paused', { volume_level: .2, supported_features: 16389 })];
const states = Object.fromEntries(list.map(s => [s.entity_id, s]));
const words = { house: 'Maison', floor: 'Étage', room: 'Pièce', label: (id: string) => id.split('.')[1]! };
const living = room('Salon', 'light.a', 'light.b', 'light.group', 'cover.a'), kitchen = room('Cuisine', 'light.c', 'cover.b', 'cover.garage'), attic = room('Combles', 'light.plain'), empty = room('Vide');
const ground = { id: 'g', name: 'Rez', elevation: 0, rooms: [living, kitchen, empty] }, top = { id: 't', name: 'Haut', elevation: 3, rooms: [attic] };
const names = (all: ReturnType<typeof reachOf>) => all.map(r => r.name);

test('places follow where one stands, and a step without a choice is skipped', () => {
  const house = reachOf('light', { floors: [top, ground] }, states, words);
  expect(names(house)).toEqual(['Maison', 'Rez', 'Haut']); expect(house[0]!.ids).toEqual(['light.plain', 'light.a', 'light.b', 'light.c']);
  expect(names(house[1]!.into!)).toEqual(['Salon', 'Cuisine']); expect(names(house[1]!.into![0]!.into!)).toEqual(['a', 'b']); expect(house[2]!.into).toBeUndefined();
  // Covers are on one floor alone: its rooms come at once.
  expect(names(reachOf('cover', { floors: [ground, top] }, states, words))).toEqual(['Maison', 'Salon', 'Cuisine']);
  expect(names(reachOf('light', { floors: [ground, top], floor: 'g' }, states, words))).toEqual(['Étage', 'Salon', 'Cuisine', 'Maison']);
  expect(names(reachOf('light', { floors: [ground, top], room: 'Salon' }, states, words))).toEqual(['Pièce', 'a', 'b', 'Maison']);
  // A house of one room goes straight to its devices, and a room without any only reaches the house.
  expect(names(reachOf('light', { floors: [{ ...ground, rooms: [living] }] }, states, words))).toEqual(['Maison', 'a', 'b']);
  expect(names(reachOf('light', { floors: [ground], room: 'Vide' }, states, words))).toEqual(['Maison']); expect(reachOf('sound', { floors: [ground] }, states, words)).toEqual([]);
});
test('groups and garage doors are left out', () => { expect(devicesOf('light', [living], states)).toEqual(['light.a', 'light.b']); expect(devicesOf('cover', [kitchen], states)).toEqual(['cover.b']); });
test('lamps keep their balance; what is dark lights up evenly', () => {
  expect(doseOf('light', ['light.a', 'light.b', 'light.c', 'light.lost'], states)).toMatchObject({ value: 60, on: 2, total: 4, known: true });
  expect(pourOrders('light', ['light.a', 'light.b', 'light.c', 'light.lost'], 30, states)).toEqual([{ domain: 'light', service: 'turn_on', data: { entity_id: 'light.a', brightness_pct: 40 } }, { domain: 'light', service: 'turn_on', data: { entity_id: 'light.b', brightness_pct: 20 } }]);
  expect(pourOrders('light', ['light.c', 'light.plain'], 25, states)).toEqual([{ domain: 'light', service: 'turn_on', data: { entity_id: 'light.c', brightness_pct: 25 } }, { domain: 'light', service: 'turn_on', data: { entity_id: 'light.plain' } }]);
  expect(pourOrders('light', ['light.a', 'light.c'], 0, states)).toEqual([{ domain: 'light', service: 'turn_off', data: { entity_id: 'light.a' } }]);
});
test('covers, heat and music are asked only what each can do', () => {
  expect(pourOrders('cover', ['cover.a', 'cover.b'], 80, states)).toEqual([{ domain: 'cover', service: 'set_cover_position', data: { entity_id: 'cover.a', position: 80 } }, { domain: 'cover', service: 'open_cover', data: { entity_id: 'cover.b' } }]);
  expect(coverOrders('stop_cover', ['cover.a', 'cover.b'], states)).toEqual([{ domain: 'cover', service: 'stop_cover', data: { entity_id: 'cover.a' } }]);
  expect(doseOf('heat', ['climate.a', 'climate.b'], states)).toMatchObject({ value: 20, min: 10, max: 28, on: 1 }); expect(pourOrders('heat', ['climate.a', 'climate.b'], 21, states)).toEqual([{ domain: 'climate', service: 'set_temperature', data: { entity_id: 'climate.a', temperature: 21 } }]);
  expect(flipOrders('heat', ['climate.a'], states)).toEqual([]);
  expect(flipOrders('sound', ['media_player.a', 'media_player.b'], states)).toEqual([{ domain: 'media_player', service: 'media_pause', data: { entity_id: 'media_player.a' } }]); expect(flipOrders('sound', ['media_player.b'], states)[0]!.service).toBe('media_play');
  expect(pourOrders('sound', ['media_player.a'], 0, states)).toEqual([{ domain: 'media_player', service: 'volume_set', data: { entity_id: 'media_player.a', volume_level: 0 } }]);
});
test('the house foretells the orders without sending them', () => {
  expect(foretold([...flipOrders('light', ['light.a'], states), ...coverOrders('close_cover', ['cover.a'], states)])).toEqual([{ entity_id: 'light.a', state: 'off', attributes: {} }, { entity_id: 'cover.a', state: 'closed', attributes: { current_position: 0 } }]);
});
