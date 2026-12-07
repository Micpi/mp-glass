import { describe, expect, it } from 'vitest';
import { thermalAir, thermalCommand, thermalModel, thermalX } from '../shared/thermal-window';
import type { HAState } from '../shared/models';

const state = (mode: string, attributes: HAState['attributes'] = {}): HAState => ({
  entity_id: 'climate.piece', state: mode, attributes: { current_temperature: 21.5, min_temp: 16, max_temp: 30, ...attributes },
});
describe('thermal window', () => {
  it('uses the single setpoint in heating or cooling, ignoring stale range attributes', () => {
    for (const mode of ['heat', 'cool']) {
      const m = thermalModel(state(mode, { temperature: 22, target_temp_low: 20, target_temp_high: 24, supported_features: 3 }));
      expect(m.targets).toEqual({ single: 22 });
      expect(thermalCommand(m, 'single', 22.7)).toEqual({ temperature: 22.5 });
    }
  });
  it('sends both bounds for a reversible system, never crossing them', () => {
    const m = thermalModel(state('heat_cool', { target_temp_low: 20, target_temp_high: 24, temperature: 19, supported_features: 3 }));
    expect(m.targets).toEqual({ low: 20, high: 24 });
    expect(thermalCommand(m, 'low', 29)).toEqual({ target_temp_low: 24, target_temp_high: 24 });
    expect(thermalCommand(m, 'high', 18)).toEqual({ target_temp_low: 20, target_temp_high: 20 });
    expect(thermalCommand(m, 'low', 20)).toBeUndefined();
  });
  it('keeps auto as a single setpoint when the integration does not support a range', () => {
    const m = thermalModel(state('auto', { supported_features: 1, temperature: 22, target_temp_low: 20, target_temp_high: 24 }));
    expect(m.targets).toEqual({ single: 22 });
  });
  it('keeps the room reading but hides stale setpoints and airflow in off mode', () => {
    const m = thermalModel(state('off', { temperature: 24, target_temp_low: 20, target_temp_high: 25, hvac_action: 'heating' }));
    expect(m.current).toBe(21.5);
    expect(m.targets).toEqual({});
    expect(thermalAir(m)).toBeUndefined();
    expect(thermalCommand(m, 'single', 22)).toBeUndefined();
  });
  it('uses the temperature gap for airflow when a manual mode does not report its activity', () => {
    const heat = thermalModel(state('heat', {min_temp: 7, max_temp: 35, current_temperature: 19.1, temperature: 24, supported_features: 393}));
    const cool = thermalModel(state('cool', {current_temperature: 26, temperature: 24}));
    for (const [model, action] of [[heat, 'heat'], [cool, 'cool']] as const) {
      expect(model).toMatchObject({ action, inferredAction: true });
      expect(thermalAir(model)?.end).toBe(thermalX(model, 24));
    }
  });
  it('honors explicit activity and skips inference with no demand, no measurement, or an automatic mode', () => {
    for (const [mode, attributes] of [
      ['heat', { temperature: 24, hvac_action: 'idle' }],
      ['heat', { temperature: 24, hvac_action: 'fan' }],
      ['heat', { temperature: 24, current_temperature: 24 }],
      ['cool', { temperature: 24 }],
      ['heat', { temperature: 24, current_temperature: null }],
      ['auto', { temperature: 24 }],
    ] as const) {
      const model = thermalModel(state(mode, attributes));
      expect(model.inferredAction).toBe(false);
      expect(thermalAir(model)).toBeUndefined();
    }
  });
  it('attaches the running airflow to the active threshold and moves with it', () => {
    for (const [action, key, initial] of [['heating', 'low', 20], ['cooling', 'high', 24]] as const) {
      const m = thermalModel(state('heat_cool', { target_temp_low: 20, target_temp_high: 24, hvac_action: action }));
      const start = thermalAir(m)?.start;
      expect(thermalAir(m)?.end).toBe(thermalX(m, initial));
      m.targets[key] = initial + 2;
      expect(thermalAir(m)).toEqual({ start, end: thermalX(m, initial + 2) });
    }
  });
  it('uses the device step and limits, including °F, and rejects unavailable controls', () => {
    const m = thermalModel(state('cool', { temperature: 74, min_temp: 61, max_temp: 89, target_temp_step: 2 }), '°F');
    expect(thermalCommand(m, 'single', 75.7)).toEqual({ temperature: 75 });
    expect(thermalCommand(m, 'single', 200)).toEqual({ temperature: 89 });
    expect(thermalModel(state('unavailable', { temperature: 20, hvac_action: 'heating' })).targets).toEqual({});
  });
});
