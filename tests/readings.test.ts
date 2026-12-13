import { describe, expect, it } from 'vitest';
import { accessSummary, tally } from '../shared/readings';
import { accessText, countText } from '../frontend/readings';
import { houseAlerts } from '../frontend/v2/assist';

const entity = (entity_id: string, state: string, device_class = '') => ({ entity_id, state, attributes: { device_class } });

describe('reports based on observed states', () => {
  it('distinguishes open contacts, open gates and locks to check, respecting hidden equipment', () => {
    const states = {
      'cover.gate': entity('cover.gate', 'open', 'gate'),
      'cover.blind': entity('cover.blind', 'open', 'blind'),
      'binary_sensor.window': entity('binary_sensor.window', 'on', 'window'),
      'lock.front': entity('lock.front', 'unlocked'),
      'lock.back': entity('lock.back', 'jammed'),
    };
    const report = accessSummary(states, new Set(['lock.back']));
    expect(accessText(report)).toBe('2 ouverts · 1 serrure à vérifier');
    expect(houseAlerts(states, () => undefined, report).map(a => a.entity)).toEqual(['cover.gate', 'binary_sensor.window', 'lock.front']);
  });

  it('reserves the closed message for a complete and nonempty set', () => {
    expect(accessText(accessSummary({}))).toBe('Aucun accès surveillé');
    const door = (value: string) => accessText(accessSummary({ 'binary_sensor.front': entity('binary_sensor.front', value, 'door') }));
    expect(door('off')).toBe('Tout est fermé');
    expect(door('unknown')).toBe('1 inconnu');
    expect(door('unavailable')).toBe('1 inconnu');
  });

  it('deduplicates devices, counts missing states and ignores stale attributes', () => {
    const states = {
      'cover.a': entity('cover.a', 'open'),
      'cover.b': entity('cover.b', 'closed'),
      'cover.c': { ...entity('cover.c', 'unavailable'), attributes: { current_position: 100 } },
    };
    expect(countText(tally([...Object.keys(states), 'cover.a', 'cover.d'], states), 'covers')).toBe('1 ouvert · 2 inconnus');
    expect(countText(tally(['light.missing'], {}), 'lights')).toBe('1 inconnu');
  });
});
