import type { Hass } from '../frontend/ha/client';
import type { Habit } from '../frontend/v2/habits';

/** With ?habits, a house whose evening Nexus already knows: an invented habit, for the demonstration only. */
export function installHabitsDemo(hass: Hass, publish: () => void) {
  const lamps = ['light.circuit_0'].filter(id => hass.states[id]);
  let enabled = true, habit: Habit | null = { id: 'demo', kind: 'light-on', days: 'week', weekdays: [0, 1, 2, 3, 4], minute: 19 * 60, sunset: null, percent: 40, times: 8, entities: lamps.map(id => ({ entity_id: id, state: 'on', attributes: { brightness: 102 } })) };
  const requests: Record<string, unknown>[] = [], callWS = hass.callWS, fetchDemo = hass.fetchWithAuth;
  hass.callWS = async <T>(message: Record<string, unknown>): Promise<T> => {
    const type = String(message.type);
    if (!type.startsWith('mp_glass/habits/')) return callWS<T>(message);
    if (type !== 'mp_glass/habits/get') requests.push(structuredClone(message));
    if (type.endsWith('/enable')) { enabled = message.enabled === true; if (!enabled) habit = null; }
    if (type.endsWith('/answer') || type.endsWith('/forget')) habit = null;
    return { enabled, habit } as T;
  };
  hass.fetchWithAuth = async (path, init) => {
    if (!path.startsWith('/api/config/automation/config/') || init?.method !== 'POST') return fetchDemo ? fetchDemo(path, init) : new Response('{}', { status: 404 });
    const automation = JSON.parse(String(init.body)) as { alias: string };
    requests.push({ automation });
    const id = `automation.${path.split('/').pop()}`;
    hass.states = { ...hass.states, [id]: { entity_id: id, state: 'on', attributes: { friendly_name: automation.alias } } }; publish();
    return new Response('{"result":"ok"}', { status: 200 });
  };
  return requests;
}
