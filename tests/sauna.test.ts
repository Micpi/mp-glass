import { describe, expect, it } from 'vitest';
import { HeatEstimate, isSaunaRoom, saunaOf } from '../shared/sauna';
import { roomAmbient, temperatureRange } from '../shared/spatial-state';
import type { HAState } from '../shared/models';
import type { SpatialRoom } from '../shared/spatial';

const st = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): HAState => ({ entity_id, state, attributes, last_changed: '', last_updated: '' } as HAState);
const room = (name: string, entityIds: string[], extra: Partial<SpatialRoom> = {}): SpatialRoom => ({ id: name, name, polygon: [[0, 0], [1, 0], [1, 1]], entityIds, ...extra });
const states = (rows: HAState[]) => Object.fromEntries(rows.map(r => [r.entity_id, r]));

describe('sauna', () => {
  const klafs = states([
    st('switch.klafs_sauna_1_sauna', 'off', { friendly_name: 'Klafs Sauna 1 Sauna' }),
    st('light.klafs_sauna_1_sunset', 'on', { friendly_name: 'Klafs Sauna 1 Sunset' }),
    st('sensor.klafs_sauna_1_temperature', '141', { device_class: 'temperature', unit_of_measurement: '°C' }),
    st('number.klafs_sauna_1_target_temperature', '90', { min: 40, max: 100 }),
  ]);
  const ids = Object.keys(klafs), r = room('Sauna', ids);
  it('recognises a sauna by its name, its Klafs entities or the Studio switch', () => {
    expect(isSaunaRoom(r, klafs)).toBe(true);
    expect(isSaunaRoom(room('Spa', ['switch.klafs_sauna_1_sauna']), klafs)).toBe(true);
    expect(isSaunaRoom(room('Cave', ['light.x'], { sauna: true }))).toBe(true);
    expect(isSaunaRoom(room('Sauna', [], { sauna: false }))).toBe(false);
    expect(isSaunaRoom(room('Salon', ['light.x']), klafs)).toBe(false);
  });
  it('finds its switch, light, thermometer and setpoint', () => {
    const s = saunaOf(r, klafs)!;
    expect(s).toMatchObject({ power: 'switch.klafs_sauna_1_sauna', light: 'light.klafs_sauna_1_sunset', thermometer: 'sensor.klafs_sauna_1_temperature', setpoint: 'number.klafs_sauna_1_target_temperature', status: 'off', target: 90, max: 100 });
  });
  it('is heating, then ready near its setpoint', () => {
    const on = (temp: string) => ({ ...klafs, 'switch.klafs_sauna_1_sauna': st('switch.klafs_sauna_1_sauna', 'on', { friendly_name: 'Klafs Sauna 1 Sauna' }), 'sensor.klafs_sauna_1_temperature': st('sensor.klafs_sauna_1_temperature', temp, { device_class: 'temperature', unit_of_measurement: '°C' }) });
    expect(saunaOf(r, on('60'))!.status).toBe('heating');
    expect(saunaOf(r, on('89'))!.status).toBe('ready');
  });
  it('is kept out of the temperature scale of the plan', () => {
    expect(temperatureRange([r], klafs)).toBeUndefined();
    expect(roomAmbient(r, klafs, 'climate').color).toBe('#ff7a45');
    expect(roomAmbient(r, klafs, 'climate').strength).toBe(0);
  });
  it('estimates the minutes left from the rise so far', () => {
    const e = new HeatEstimate();
    expect(e.update({ status: 'heating', current: 20, target: 90 }, 0)).toBeUndefined();
    expect(e.update({ status: 'heating', current: 40, target: 90 }, 5 * 60_000)).toBe(13);
    expect(e.update({ status: 'off', current: 40, target: 90 }, 6 * 60_000)).toBeUndefined();
  });
});
