import type { HAState } from './models';

export type ThermalKey = 'single' | 'low' | 'high';
export type ThermalAction = 'heat' | 'cool' | 'idle' | 'off' | 'other';
export type ThermalCommand = { temperature: number } | { target_temp_low: number; target_temp_high: number };
export interface ThermalModel {
  id: string;
  mode: string;
  action: ThermalAction;
  inferredAction?: boolean;
  min: number;
  max: number;
  step: number;
  current?: number;
  targets: Partial<Record<ThermalKey, number>>;
}
const num = (value: unknown) =>
  (typeof value === 'number' || typeof value === 'string' && value.trim() !== '') && Number.isFinite(Number(value)) ? Number(value) : undefined;
const rounded = (n: number) => Number(n.toFixed(5));

export function thermalModel(entity: HAState, unit = '°C'): ThermalModel {
  const a = entity.attributes, mode = entity.state, available = mode !== 'unknown' && mode !== 'unavailable';
  const fallback = unit === '°F' ? [45, 95] as const : [7, 35] as const;
  const min = num(a.min_temp) ?? fallback[0], candidateMax = num(a.max_temp) ?? fallback[1];
  const max = candidateMax > min ? candidateMax : min + fallback[1] - fallback[0];
  const step = num(a.target_temp_step) ?? .5;
  const low = num(a.target_temp_low), high = num(a.target_temp_high), single = num(a.temperature), features = num(a.supported_features);
  const allowSingle = features === undefined || (features & 1) !== 0;
  const allowRange = features === undefined || (features & 2) !== 0;
  const range = allowRange && low !== undefined && high !== undefined && low <= high &&
    (mode === 'heat_cool' || mode === 'auto' || single === undefined && mode !== 'heat' && mode !== 'cool');
  const targets = !available || mode === 'off' ? {} : range ? { low, high } : allowSingle && single !== undefined ? { single } : {};
  const current = available ? num(a.current_temperature) : undefined;
  const reported = a.hvac_action;
  const inferred = reported == null && current !== undefined && targets.single !== undefined
    && ((mode === 'heat' && current < targets.single) || (mode === 'cool' && current > targets.single));
  const action = !available ? 'other' : mode === 'off' || reported === 'off' ? 'off' : reported === 'heating' ? 'heat' :
    reported === 'cooling' ? 'cool' : reported === 'idle' ? 'idle' : inferred && (mode === 'heat' || mode === 'cool') ? mode : 'other';
  return { id: entity.entity_id, mode, action, inferredAction: inferred, min, max, step: step > 0 ? step : .5, current, targets };
}

export function thermalLimits(m: ThermalModel, key: ThermalKey): [number, number] {
  return [key === 'high' ? Math.max(m.min, m.targets.low ?? m.min) : m.min,
    key === 'low' ? Math.min(m.max, m.targets.high ?? m.max) : m.max];
}

export function thermalValue(m: ThermalModel, key: ThermalKey, wanted: number): number | undefined {
  if (m.targets[key] === undefined || !Number.isFinite(wanted)) return undefined;
  const [min, max] = thermalLimits(m, key);
  if (max < min) return undefined;
  return rounded(Math.min(max, Math.max(min, m.min + Math.round((wanted - m.min) / m.step) * m.step)));
}

export function thermalCommand(m: ThermalModel, key: ThermalKey, wanted: number): ThermalCommand | undefined {
  const value = thermalValue(m, key, wanted);
  if (value === undefined || value === m.targets[key]) return undefined;
  if (key === 'single') return { temperature: value };
  const low = key === 'low' ? value : m.targets.low, high = key === 'high' ? value : m.targets.high;
  return low !== undefined && high !== undefined && low <= high ? { target_temp_low: low, target_temp_high: high } : undefined;
}

export const THERMAL_LEFT = 18, THERMAL_RIGHT = 382;
export function thermalX(m: ThermalModel, t: number): number {
  return THERMAL_LEFT + (THERMAL_RIGHT - THERMAL_LEFT) * Math.max(0, Math.min(1, (t - m.min) / (m.max - m.min)));
}
export function thermalAir(m: ThermalModel): { start: number; end: number } | undefined {
  const heat = m.action === 'heat', cool = m.action === 'cool';
  if (!heat && !cool) return undefined;
  const target = m.targets[heat ? 'low' : 'high'] ?? m.targets.single;
  return target === undefined ? undefined : { start: heat ? THERMAL_LEFT : THERMAL_RIGHT, end: thermalX(m, target) };
}
