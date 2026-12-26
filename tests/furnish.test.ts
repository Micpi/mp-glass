import { describe, expect, it } from 'vitest';
import { furnishable, furnishRoom, roomUses, ROOM_USES } from '../shared/furnish';
import { examplePlan, FURNITURE_SIZES, furnitureCorners, insideRoom, nearestSide, openingPlacement, parseSpatial, type Point, type SpatialFurniture, type SpatialOpening, type SpatialRoom } from '../shared/spatial';

const box = (name: string, w: number, d: number, more: Partial<SpatialRoom> = {}): SpatialRoom => ({ id: 'r', name, polygon: [[0, 0], [w, 0], [w, d], [0, d]], ...more });
const door = (side: number, at: number, width = .8): SpatialOpening => ({ id: `d${side}`, kind: 'door', side, at, width });
/** Points all over a piece of furniture. */
const cover = (item: SpatialFurniture, inset = .03) => { const [a, b, , d] = furnitureCorners(item), out: Point[] = []; for (let u = inset; u <= 1; u += (1 - 2 * inset) / 8) for (let v = inset; v <= 1; v += (1 - 2 * inset) / 8) out.push([a![0] + (b![0] - a![0]) * u + (d![0] - a![0]) * v, a![1] + (b![1] - a![1]) * u + (d![1] - a![1]) * v]); return out; };
const within = (item: SpatialFurniture, p: Point) => { const [a, b, , d] = furnitureCorners(item), f = (e: Point) => ((p[0] - a![0]) * (e[0] - a![0]) + (p[1] - a![1]) * (e[1] - a![1])) / ((e[0] - a![0]) ** 2 + (e[1] - a![1]) ** 2); return f(b!) > 0 && f(b!) < 1 && f(d!) > 0 && f(d!) < 1; };

describe('furniture proposed for a room', () => {
  it('reads what a room is for from its name', () => {
    expect(roomUses('Salon / cuisine')).toEqual(['living', 'kitchen']); expect(roomUses('Ch. 2')).toEqual(['bedroom']); expect(roomUses('SDB parents')).toEqual(['bathroom']);
    expect(roomUses('Chambre enfant')).toEqual(['child']); expect(roomUses('Schlafzimmer')).toEqual(['bedroom']); expect(roomUses('Living room')).toEqual(['living']);
    expect(roomUses('Couloir chambres')).toEqual([]); expect(roomUses('Léo')).toEqual([]);
    expect(roomUses('Séjour')).toEqual(['living']); expect(roomUses('Séjour', ['Salon'])).toEqual(['dining']);
  });
  it('leaves alone passages, gardens, saunas and rooms already furnished', () => {
    expect(furnishable(box('Salon', 5, 4))).toBe(true);
    for (const room of [box('Escalier', 2, 3), box('Jardin', 9, 9), box('Spa', 2, 2, { sauna: true }), box('Salon', 5, 4, { furniture: [{ id: 'a', kind: 'sofa', at: [2, 2] }] })]) expect(furnishable(room), room.name).toBe(false);
  });
  it('stays in the room, off the doors and the tall pieces off the windows, whatever the room', () => {
    const c = Math.cos(.5), s = Math.sin(.5), wrong = new Set<string>();
    for (const use of ROOM_USES) for (const [w, d] of [[1, 1.7], [2, 2.6], [3, 3.4], [4, 4.5], [7, 5]] as const) for (const turned of [false, true]) {
      const room = box('x', w, d, { openings: [door(0, .3, .75), { id: 'w', kind: 'window', side: 2, at: .5, width: Math.min(1.4, w * .6) }] });
      if (turned) room.polygon = room.polygon.map(([x, y]) => [x * c - y * s, x * s + y * c]);
      const layouts = furnishRoom(room, [], [use]), label = `${use} ${w}×${d}${turned ? ' turned' : ''}`;
      expect(layouts.length, label).toBeLessThanOrEqual(4);
      if (w >= 3) expect(layouts.length, label).toBeGreaterThan(0);
      const way = openingPlacement(room, room.openings![0]!)!, light = openingPlacement(room, room.openings![1]!)!;
      for (const layout of layouts) {
        expect(new Set(layout.map(i => i.id)).size).toBe(layout.length);
        for (const item of layout) for (const p of cover(item)) {
          if (!insideRoom(room, p)) wrong.add(`${label}: ${item.kind} through a wall`);
          const at = (o: typeof way) => { const x = p[0] - o.center[0], y = p[1] - o.center[1]; return [Math.abs(x * o.tangent[0] + y * o.tangent[1]), x * o.inward[0] + y * o.inward[1]] as const; };
          const [aside, into] = at(way); if (aside < way.width / 2 && into < .75) wrong.add(`${label}: ${item.kind} in the doorway`);
          if (FURNITURE_SIZES[item.kind].height > 1) { const [along, deep] = at(light); if (along < light.width / 2 && deep < .4) wrong.add(`${label}: ${item.kind} before the window`); }
        }
        // Only chairs go under a table or a desk.
        layout.forEach((a, i) => layout.slice(i + 1).forEach(b => { if (a.kind !== 'chair' && b.kind !== 'chair' && cover(a).some(p => within(b, p))) wrong.add(`${label}: ${a.kind} in ${b.kind}`); }));
      }
    }
    expect([...wrong]).toEqual([]);
  }, 40_000);
  it('sees the door drawn in the neighbouring room', () => {
    const hall: SpatialRoom = { id: 'h', name: 'Entrée', polygon: [[4, 0], [6, 0], [6, 4], [4, 4]], openings: [door(3, .5)] }, room = box('Chambre', 4, 4);
    for (const layout of furnishRoom(room, [room, hall])) for (const item of layout) expect(cover(item).some(p => p[0] > 3.2 && Math.abs(p[1] - 2) < .4), item.kind).toBe(false);
  });
  it('turns the sofa towards the television', () => {
    const tv: Point = [2.5, 3.7];
    for (const layout of furnishRoom(box('Salon', 5, 4, { openings: [door(1, .15)], media: [{ id: 't', kind: 'tv', at: tv }] }))) {
      const sofa = layout.find(i => i.kind === 'sofa')!, turn = (sofa.rotation ?? 0) * Math.PI / 180, to = [tv[0] - sofa.at[0], tv[1] - sofa.at[1]] as const;
      expect((-Math.sin(turn) * to[0] + Math.cos(turn) * to[1]) / Math.hypot(...to)).toBeGreaterThan(.8);
    }
  });
  it('gives each room its essentials, against a wall, in a plan that can be saved', () => {
    const plan = examplePlan(), rooms = plan.floors[0]!.rooms, has = (id: string) => rooms.find(r => r.id === id)!.furniture!.map(i => i.kind);
    for (const room of rooms) room.furniture = furnishRoom(room, rooms)[0]!;
    expect(parseSpatial(plan).floors[0]!.rooms.every(r => r.furniture!.length)).toBe(true);
    expect(has('living')).toEqual(expect.arrayContaining(['sofa', 'coffee_table'])); expect(has('dining')).toEqual(expect.arrayContaining(['table', 'chair'])); expect(has('kitchen')).toEqual(expect.arrayContaining(['fridge', 'sink', 'hob', 'table']));
    expect(has('bedroom')).toEqual(expect.arrayContaining(['bed', 'wardrobe'])); expect(has('office')).toEqual(expect.arrayContaining(['desk', 'chair'])); expect(has('bath')).toEqual(expect.arrayContaining(['bath', 'basin', 'toilet']));
    const bedroom = rooms[3]!, bed = bedroom.furniture!.find(i => i.kind === 'bed')!, [a, b] = furnitureCorners(bed);
    expect(nearestSide(bedroom, [(a![0] + b![0]) / 2, (a![1] + b![1]) / 2]).distance).toBeLessThan(.1);
  });
  it('proposes nothing for a name that says nothing, a cupboard or a room without space', () => { expect(furnishRoom(box('Léo', 4, 4))).toEqual([]); expect(furnishRoom(box('Chambre', .8, .9))).toEqual([]); });
});
