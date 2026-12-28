import type { Hass } from '../ha/client';
import { locale, tr } from '../i18n';
import { automationId, automationOf } from './plus';
import type { SceneIcon, SceneTarget, SceneValue } from './scenes';

/** What the house does by hand day after day, read by Home Assistant (custom_components/mp_glass/habits.py). */
export type HabitKind = 'light-on' | 'light-off' | 'cover-open' | 'cover-closed';
export interface Habit {
  id: string; kind: HabitKind; days: 'every' | 'week' | 'weekend'; weekdays: number[];
  /** Minutes after midnight, and minutes after sunset when it follows the sun. */
  minute: number; sunset: number | null; percent: number | null; times: number; entities: SceneTarget[];
}
export interface HabitsView { enabled: boolean; habit?: Habit }

const KINDS: readonly string[] = ['light-on', 'light-off', 'cover-open', 'cover-closed'];
/** The answer of Home Assistant; nothing when this installation does not watch habits. */
export function habitsView(raw: unknown): HabitsView | undefined {
  const view = raw as { enabled?: unknown; habit?: Habit | null } | undefined;
  if (typeof view?.enabled !== 'boolean') return undefined;
  const habit = view.habit;
  return { enabled: view.enabled, ...(habit && KINDS.includes(habit.kind) && Array.isArray(habit.entities) && habit.entities.length ? { habit } : {}) };
}
const ask = (hass: Hass, type: string, data: Record<string, unknown> = {}) => hass.callWS<unknown>({ type: `mp_glass/habits/${type}`, ...data }).then(habitsView);
export const loadHabits = (hass: Hass) => ask(hass, 'get');
export const answerHabit = (hass: Hass, habit: Habit, reply: 'scene' | 'routine' | 'no') => ask(hass, 'answer', { habit: habit.id, reply });
export const enableHabits = (hass: Hass, enabled: boolean) => ask(hass, 'enable', { enabled });
export const forgetHabits = (hass: Hass) => ask(hass, 'forget');

/** The hour told and used by the routine: to the nearest five minutes, nobody lives to the minute. */
export function habitTime(habit: Habit): string {
  const minute = Math.round(habit.minute / 5) * 5 % 1440;
  return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}
export function habitWhen(habit: Habit): string {
  const [hour, minute] = habitTime(habit).split(':').map(Number);
  const time = new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(new Date(2026, 0, 5, hour, minute));
  const moment = habit.sunset === null ? tr('vers {time}', { time }) : habit.sunset > 10 ? tr('peu après le coucher du soleil') : habit.sunset < -10 ? tr('peu avant le coucher du soleil') : tr('au coucher du soleil');
  return habit.days === 'week' ? tr('en semaine, {when}', { when: moment }) : habit.days === 'weekend' ? tr('le week-end, {when}', { when: moment }) : tr('chaque jour, {when}', { when: moment });
}
export function habitWhat(habit: Habit): string {
  const n = habit.percent;
  switch (habit.kind) {
    case 'light-off': return tr('éteignez les lumières');
    case 'light-on': return n === null ? tr('réglez les lumières') : tr('réglez les lumières à {n} %', { n });
    case 'cover-closed': return tr('fermez les volets');
    case 'cover-open': return n === null ? tr('ouvrez les volets') : tr('réglez les volets à {n} %', { n });
  }
}
export const habitSentence = (habit: Habit, place: string) => tr('{place} : {when}, vous {what}. En faire une ambiance ?', { place, when: habitWhen(habit), what: habitWhat(habit) });

/** « Soirée · Séjour », and a number when the house already has one. */
export function habitName(habit: Habit, place: string, taken: ReadonlySet<string>): string {
  const hour = habit.minute / 60;
  const part = hour >= 5 && hour < 11 ? tr('Matin') : hour >= 11 && hour < 17 ? tr('Journée') : hour >= 17 && hour < 22 ? tr('Soirée') : tr('Nuit');
  const base = `${part} · ${place}`.slice(0, 74);
  let name = base;
  for (let i = 2; taken.has(name.toLocaleLowerCase(locale())); i++) name = `${base} ${i}`;
  return name;
}
export function habitScene(habit: Habit, name: string): SceneValue {
  const icon: SceneIcon = habit.kind.startsWith('cover') ? 'shutter' : habit.kind === 'light-off' ? 'moon' : 'bulb';
  return { name, icon, transition: habit.kind === 'light-on' ? 2 : 1, entities: habit.entities };
}
/** The scene at its usual moment, as an automation anyone finds again in Home Assistant. */
export function habitAutomation(habit: Habit, name: string, scene: string) {
  return automationOf({
    name, days: habit.weekdays,
    when: habit.sunset === null ? { kind: 'time', at: habitTime(habit) } : { kind: 'sunset', offsetMinutes: Math.max(-55, Math.min(55, habit.sunset)) },
    then: { kind: 'scene', scene },
  });
}
export async function saveHabitRoutine(hass: Hass, habit: Habit, name: string, scene: string): Promise<boolean> {
  if (!hass.fetchWithAuth) return false;
  try {
    const response = await hass.fetchWithAuth(`/api/config/automation/config/${automationId()}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(habitAutomation(habit, name, scene)) });
    return response.ok;
  } catch { return false; }
}
