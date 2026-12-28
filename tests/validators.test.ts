import Ajv from 'ajv';
import { describe, expect, it } from 'vitest';
import project from '../shared/project.schema.json';
import spatial from '../shared/spatial.schema.json';
import { defaultProject } from '../shared/project';
import { examplePlan } from '../shared/spatial';
import { validProject, validSpatial } from '../shared/validators.generated.js';

/** Every copy of `value` with one thing wrong or missing somewhere. */
function* damaged(value: unknown): Generator<unknown> {
  for (const wrong of [null, -1, 1e9, '', 'x'.repeat(900), {}, []]) yield wrong;
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) { for (let i = 0; i < Math.min(value.length, 2); i++) for (const next of damaged(value[i])) yield value.map((v, k) => k === i ? next : v); yield [...value, 1]; return; }
  yield { ...value, unexpected: 1 };
  for (const key of Object.keys(value)) {
    const { [key]: held, ...rest } = value as Record<string, unknown>;
    yield rest;
    for (const next of damaged(held)) yield { ...rest, [key]: next };
  }
}
describe('checks written from the schemas', () => {
  const rich = examplePlan(), room = rich.floors[0]!.rooms[0]!;
  room.openings = [{ id: 'baie', kind: 'french_window', side: 0, at: .5, width: 2.4, entityIds: ['cover.salon'] }]; room.media = [{ id: 'tv', kind: 'tv', at: [1, 1], entityId: 'media_player.tv' }]; room.furniture = [{ id: 'lit', kind: 'bed', at: [1, 1] }];
  it('answer as the schema of the plan does', () => {
    const reference = new Ajv({ strict: true }).compile(spatial); let refused = 0, count = 0;
    expect(validSpatial(rich)).toBe(true);
    for (const plan of damaged(rich)) { const answer = reference(plan); count++; if (!answer) refused++; if (validSpatial(plan) !== answer) expect(JSON.stringify(plan).slice(0, 300)).toBe(answer); }
    expect(count).toBeGreaterThan(300); expect(refused).toBeGreaterThan(200);
  });
  it('answer as the schema of the project does', () => {
    const reference = new Ajv({ strict: true }).compile(project), whole = { ...defaultProject('Maison'), interface: { version: 2 }, spatial: rich }; let refused = 0;
    const both = (value: unknown) => validProject(value) && (!(value as { spatial?: unknown }).spatial || validSpatial((value as { spatial?: unknown }).spatial));
    expect(both(whole)).toBe(true);
    for (const value of damaged(whole)) { const answer = reference(value); if (!answer) refused++; if (both(value) !== answer) expect(JSON.stringify(value).slice(0, 300)).toBe(answer); }
    expect(refused).toBeGreaterThan(200);
  });
});
