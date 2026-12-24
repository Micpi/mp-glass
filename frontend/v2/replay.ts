import type { HAState } from '../../shared/models';
import type { SpatialRoom } from '../../shared/spatial';
import { finite, roomContacts, roomEntityIds, roomTemperature } from '../../shared/spatial-state';
import { historyRows, type HistoryRow } from '../history';

export type ReplayRows = Record<string, HistoryRow[]>;
/** Recorded states only. A missing reading stays unknown, rather than borrowing today's state. */
export function replayRows(answer: unknown, ids: string[]): ReplayRows {
  return Object.fromEntries(ids.map(id => [id, historyRows(answer, id)]));
}
/** The last row at or before a moment, rows being in order. */
export function rowAt(rows: HistoryRow[] | undefined, at: number): HistoryRow | undefined {
  let low = 0, high = rows?.length ?? 0;
  while (low < high) { const middle = low + high >> 1; if (rows![middle]!.at <= at) low = middle + 1; else high = middle; }
  return rows?.[low - 1];
}
export function replayStates(rows: ReplayRows, at: number): Record<string, HAState> {
  return Object.fromEntries(Object.entries(rows).map(([id, history]) => {
    const row = rowAt(history, at);
    return [id, { entity_id: id, state: row?.state ?? 'unknown', attributes: row?.attributes ?? {}, ...(row ? { last_changed: new Date(row.at).toISOString() } : {}) }];
  }));
}

export interface Span { start: number; end: number }
/** While `test` holds, `end` closing the last one. */
export function spans(rows: HistoryRow[] | undefined, from: number, until: number, test: (row: HistoryRow) => boolean): Span[] {
  const found: Span[] = []; let start: number | undefined;
  for (const row of rows ?? []) {
    if (row.at > until) break;
    const at = Math.max(row.at, from);
    if (test(row)) start ??= at; else if (start !== undefined) { if (at > start) found.push({ start, end: at }); start = undefined; }
  }
  if (start !== undefined && until > start) found.push({ start, end: until });
  return found;
}
const TWILIGHT = 40 * 60_000;
/** How dark it was: 0 by day, 1 at night, sliding around each sunrise and sunset kept by Home Assistant. Unknown without them. */
export function duskAt(sun: HistoryRow[] | undefined, at: number): number | undefined {
  const now = rowAt(sun, at);
  if (now?.state !== 'above_horizon' && now?.state !== 'below_horizon') return undefined;
  const night = now.state === 'below_horizon' ? 1 : 0;
  let near = Infinity;
  sun!.forEach((row, i) => { if (i && row.state !== sun![i - 1]!.state) near = Math.min(near, Math.abs(row.at - at)); });
  const half = near < TWILIGHT ? .5 * (1 - near / TWILIGHT) : 0;
  return night ? 1 - half : half;
}

export type DayMark = { at: number; kind: 'home' | 'away' | 'scene' | 'sunrise' | 'sunset'; id: string };
export interface Day {
  from: number; until: number;
  /** Darkness of each slice of the day; empty when the sun was not recorded. */
  sky: number[];
  people: { id: string; home: Span[] }[];
  /** Share of the lights on, per slice. */
  lights: number[];
  /** Mean of the rooms, in Celsius, per slice. */
  warmth: (number | undefined)[];
  open: Span[];
  marks: DayMark[];
}
export const SLICES = 144;
/** The day in five lines, from what was recorded and nothing else: a line without records stays empty. */
export function readDay(rows: ReplayRows, rooms: SpatialRoom[], states: Record<string, HAState>, from: number, until: number, unit = '°C'): Day {
  const slice = (until - from) / SLICES, moments = Array.from({ length: SLICES }, (_, i) => from + (i + .5) * slice);
  const known = (domain: string) => Object.keys(rows).filter(id => id.startsWith(`${domain}.`) && rows[id]!.length);
  const lights = known('light'), warm = rooms.map(room => ({ ...room, entityIds: roomEntityIds(room).filter(id => /^(climate|sensor)\./.test(id)) })).filter(room => room.entityIds.some(id => rows[id]?.length));
  const thermal = Object.fromEntries(warm.flatMap(room => room.entityIds).map(id => [id, rows[id] ?? []]));
  // A door open in one room or in three: the line only tells that something is open.
  const contacts = [...new Set(rooms.flatMap(room => roomContacts(room, states)))].filter(id => rows[id]?.length);
  const open = contacts.flatMap(id => spans(rows[id], from, until, row => row.state === 'on')).sort((a, b) => a.start - b.start)
    .reduce<Span[]>((all, span) => { const last = all.at(-1); if (last && span.start <= last.end) last.end = Math.max(last.end, span.end); else all.push({ ...span }); return all; }, []);
  const marks: DayMark[] = [];
  const turns = (id: string, kind: (row: HistoryRow, before: HistoryRow) => DayMark['kind'] | undefined) => rows[id]!.forEach((row, i, all) => { const before = all[i - 1], found = before && row.at > from && row.at <= until && row.state !== before.state ? kind(row, before) : undefined; if (found) marks.push({ at: row.at, kind: found, id }); });
  for (const id of known('person')) turns(id, (row, before) => row.state === 'home' && before.state !== 'unknown' && before.state !== 'unavailable' ? 'home' : before.state === 'home' && row.state !== 'unknown' && row.state !== 'unavailable' ? 'away' : undefined);
  for (const id of known('scene')) turns(id, row => Number.isNaN(Date.parse(row.state)) || Math.abs(Date.parse(row.state) - row.at) > 60_000 ? undefined : 'scene');
  if (rows['sun.sun']) turns('sun.sun', row => row.state === 'above_horizon' ? 'sunrise' : row.state === 'below_horizon' ? 'sunset' : undefined);
  return {
    from, until, open, marks: marks.sort((a, b) => a.at - b.at),
    sky: duskAt(rows['sun.sun'], until) === undefined ? [] : moments.map(at => duskAt(rows['sun.sun'], at) ?? 0),
    people: known('person').map(id => ({ id, home: spans(rows[id], from, until, row => row.state === 'home') })),
    lights: lights.length ? moments.map(at => lights.filter(id => rowAt(rows[id], at)?.state === 'on').length / lights.length) : [],
    warmth: warm.length ? moments.map(at => {
      const then = replayStates(thermal, at);
      // The unit and class of a sensor do not change over the day; older records may not repeat them.
      for (const id in then) then[id]!.attributes = { ...Object.fromEntries(['device_class', 'unit_of_measurement'].filter(key => states[id]?.attributes[key] !== undefined).map(key => [key, states[id]!.attributes[key]])), ...then[id]!.attributes };
      const read = warm.map(room => finite(roomTemperature(room, then, unit)?.celsius)).filter((v): v is number => v !== undefined);
      return read.length ? read.reduce((a, b) => a + b, 0) / read.length : undefined;
    }) : [],
  };
}
