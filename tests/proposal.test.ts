import { describe, expect, it } from 'vitest';
import type { ProjectConfig } from '../shared/models';
import { applyProposal, proposalChanges, roomChange, same } from '../shared/proposal';
import { defaultProject, parseProject } from '../shared/project';
import { examplePlan } from '../shared/spatial';

const home = (): ProjectConfig => ({ ...defaultProject('Maison'), interface: { version: 2, screens: { screen_a: { name: 'Mur', style: 'maison' } } }, spatial: examplePlan() });
const change = (edit: (p: ProjectConfig) => void, from = home()) => { const next = structuredClone(from); edit(next); return next; };
const paths = (a: ProjectConfig, b: ProjectConfig, c?: ProjectConfig) => proposalChanges(a, b, c).map(x => x.path.join('.'));

describe('proposals', () => {
  it('names what changes, setting by setting and room by room', () => {
    const base = home(), floor = base.spatial!.floors[0]!, room = floor.rooms[0]!;
    const target = change(p => { p.appearance.accent = '#ffffff'; delete p.appearance.quote; p.spatial!.floors[0]!.rooms[0]!.name = 'Grand salon'; p.overrides.x = { hidden: true }; p.interface!.screens!.screen_b = { name: 'TV', style: 'immersion' }; });
    expect(paths(base, target).sort()).toEqual(['appearance.accent', ...(base.appearance.quote ? ['appearance.quote'] : []), 'interface.screens.screen_b', 'overrides.x', `spatial.floors.${floor.id}.rooms.${room.id}`].sort());
    expect(applyProposal(base, base, target)).toEqual(target); expect(proposalChanges(base, structuredClone(base))).toEqual([]);
    expect(same({ a: 1, b: undefined, c: [1, 2] }, { c: [1, 2], a: 1 })).toBe(true); expect(same([1, 2], [2, 1])).toBe(false);
  });
  it('keeps what was changed since, and says where both touched the same thing', () => {
    const base = home(), target = change(p => { p.appearance.accent = '#ffffff'; p.spatial!.floors[0]!.rooms[0]!.name = 'Grand salon'; });
    const now = change(p => { p.project.name = 'Villa'; p.appearance.accent = '#000000'; p.spatial!.floors[0]!.rooms[1]!.name = 'Coin repas'; });
    const found = proposalChanges(base, target, now); expect(found.filter(c => c.conflict).map(c => c.path.join('.'))).toEqual(['appearance.accent']); expect(found[0]!.before).toBe('#000000');
    const merged = applyProposal(now, base, target);
    expect([merged.project.name, merged.appearance.accent, merged.spatial!.floors[0]!.rooms[0]!.name, merged.spatial!.floors[0]!.rooms[1]!.name]).toEqual(['Villa', '#ffffff', 'Grand salon', 'Coin repas']);
    // Taken back afterwards: only what the proposal had brought.
    const later = change(p => { p.project.name = 'Mas'; }, merged), back = applyProposal(later, merged, now); expect(back).toEqual(change(p => { p.project.name = 'Mas'; }, now));
    // Already so: nothing left to accept.
    expect(proposalChanges(base, target, merged)).toEqual([]);
  });
  it('takes a part only, and adds, removes and reorders levels', () => {
    const base = home(), level = { id: 'attic', name: 'Combles', elevation: 6, height: 2.4, rooms: [{ id: 'loft', name: 'Grenier', polygon: [[0, 0], [4, 0], [4, 4], [0, 4]] as [number, number][] }] };
    const target = change(p => { p.appearance.accent = '#ffffff'; p.spatial!.floors.unshift(level); });
    expect([...new Set(proposalChanges(base, target).map(c => c.group))]).toEqual(['appearance', 'floor:attic']);
    const part = applyProposal(base, base, target, c => c.area === 'floor'); expect(part.appearance).toEqual(base.appearance); expect(parseProject(part).spatial!.floors.map(f => f.id)).toEqual(target.spatial!.floors.map(f => f.id));
    expect(applyProposal(target, target, base)).toEqual(base);
    const turned = change(p => { p.spatial!.floors.reverse(); }, target); expect(paths(target, turned)).toEqual(['spatial.order']); expect(applyProposal(target, target, turned)).toEqual(turned);
    const none = change(p => { delete p.spatial; delete p.interface!.screens; }); expect(applyProposal(base, base, none)).toEqual(none); expect(applyProposal(none, none, base)).toEqual(base);
    const seen = change(p => { p.presence = { enabled: true, people: { 'person.a': { color: '#ffffff' } } }; }); expect(applyProposal(base, base, seen)).toEqual(seen); expect(applyProposal(seen, seen, base)).toEqual(base);
  });
  it('counts what differs in a room', () => {
    const room = examplePlan().floors[0]!.rooms[0]!, after = structuredClone(room);
    after.furniture = [...after.furniture ?? [], { id: 'neuf', kind: 'plant', at: [1, 1] }]; after.areaId = 'autre'; after.polygon[0] = [after.polygon[0]![0] - .5, after.polygon[0]![1]];
    expect(roomChange(room, after)).toEqual({ shape: true, link: true, furniture: { added: 1, removed: 0, changed: 0 } });
  });
});
