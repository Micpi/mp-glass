import type { HAState } from './models';
import { available } from './capabilities';
import { contactSensor, coverOpen } from './spatial-state';

export type States = Record<string, HAState>;
export function reading(s?: HAState): boolean | undefined {
  if (!available(s) || !s) return undefined;
  if (s.entity_id.startsWith('cover.')) return coverOpen(s);
  return s.state === 'on' ? true : s.state === 'off' ? false : undefined;
}

/** Missing, unavailable and indeterminate readings are never counted as off. */
export function tally(ids: string[], states: States, read = reading) {
  const unique = new Set(ids);
  let active = 0, unknown = 0;
  for (const id of unique) {
    const value = read(states[id]);
    if (value === undefined) unknown++;
    else if (value) active++;
  }
  return { active, unknown, total: unique.size };
}

/** One access report per house, independent of the current building or selected floor. */
export function accessSummary(states: States, hidden?: ReadonlySet<string>) {
  const contacts: string[] = [], gates: string[] = [], locks: string[] = [], unknown: string[] = [];
  let total = 0;
  for (const s of Object.values(states)) {
    const id = s.entity_id;
    if (hidden?.has(id)) continue;
    if (id.startsWith('lock.')) {
      if (['unlocked', 'open', 'jammed'].includes(s.state)) locks.push(id);
      else if (s.state !== 'locked') unknown.push(id);
    } else {
      const contact = id.startsWith('binary_sensor.') && contactSensor(s);
      if (!contact && !(id.startsWith('cover.') && ['garage', 'gate', 'door'].includes(String(s.attributes.device_class)))) continue;
      const value = reading(s);
      if (value === undefined) unknown.push(id);
      else if (value) (contact ? contacts : gates).push(id);
    }
    total++;
  }
  return { total, contacts, gates, locks, unknown, open: [...contacts, ...gates] };
}
