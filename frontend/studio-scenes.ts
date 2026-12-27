import type { Hass } from './ha/client';
import type { SceneTarget } from './v2/scenes';

let last: { hass: Hass; targets: readonly SceneTarget[]; shown: Hass } | undefined;
/** The house as a scene would leave it: its devices in the state it asks, everything else as it is. For the eye only, nothing is commanded. */
export function lit(hass: Hass, targets: readonly SceneTarget[]): Hass {
  if (!targets.length) return hass;
  if (last?.hass === hass && last.targets === targets) return last.shown;
  const states = { ...hass.states };
  for (const { entity_id, state, attributes } of targets) {
    const now = states[entity_id];
    if (now) states[entity_id] = { ...now, state, attributes: { ...now.attributes, ...attributes } };
  }
  last = { hass, targets, shown: { ...hass, states } };
  return last.shown;
}
