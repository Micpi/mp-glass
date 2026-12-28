import { describe, expect, it } from 'vitest';
import { followHass } from '../frontend/i18n';
import { habitAutomation, habitName, habitScene, habitSentence, habitsView, habitTime, type Habit } from '../frontend/v2/habits';
import { automationOf } from '../frontend/v2/plus';

const habit: Habit = { id: 'a', kind: 'light-on', days: 'week', weekdays: [0, 1, 2, 3, 4], minute: 19 * 60 + 2, sunset: null, percent: 40, times: 6, entities: [{ entity_id: 'light.a', state: 'on', attributes: { brightness: 102 } }] };

describe('habits', () => {
  it('says the habit in one sentence, in every language', () => {
    followHass({ language: 'fr' });
    expect(habitSentence(habit, 'Séjour')).toBe('Séjour : en semaine, vers 19:00, vous réglez les lumières à 40 %. En faire une ambiance ?');
    expect(habitSentence({ ...habit, kind: 'cover-closed', days: 'every', sunset: 15, percent: null }, 'Séjour')).toBe('Séjour : chaque jour, peu après le coucher du soleil, vous fermez les volets. En faire une ambiance ?');
    for (const language of ['en', 'ru', 'de', 'it']) { followHass({ language }); expect(habitSentence(habit, 'X')).toMatch(/40/); expect(habitSentence(habit, 'X')).not.toMatch(/[{}]/); }
    followHass({ language: 'fr' });
  });
  it('names the scene without taking the name of another', () => {
    expect(habitName(habit, 'Séjour', new Set())).toBe('Soirée · Séjour');
    expect(habitName(habit, 'Séjour', new Set(['soirée · séjour']))).toBe('Soirée · Séjour 2');
    expect(habitScene(habit, 'N').entities).toEqual(habit.entities);
  });
  it('becomes an automation on its own days', () => {
    expect(habitTime({ ...habit, minute: 1439 })).toBe('00:00');
    expect(habitAutomation(habit, 'N', 'scene.n')).toMatchObject({ triggers: [{ trigger: 'time', at: '19:00:00' }], conditions: [{ condition: 'time', weekday: ['mon', 'tue', 'wed', 'thu', 'fri'] }], actions: [{ action: 'scene.turn_on', target: { entity_id: 'scene.n' } }] });
    expect(habitAutomation({ ...habit, weekdays: [], sunset: -60 }, 'N', 'scene.n')).toMatchObject({ triggers: [{ trigger: 'sun', event: 'sunset', offset: '-00:55:00' }], conditions: [] });
    expect(automationOf({ name: 'x', when: { kind: 'time', at: '07:00' }, then: { kind: 'scene', scene: 'scene.a' } }).conditions).toEqual([]);
  });
  it('proposes nothing when Home Assistant says nothing usable', () => {
    expect(habitsView(undefined)).toBeUndefined();
    expect(habitsView({ enabled: true, habit: null })).toEqual({ enabled: true });
    expect(habitsView({ enabled: true, habit: { ...habit, entities: [] } })).toEqual({ enabled: true });
  });
});
