import { roomText } from './rooms';
import { bent, FURNITURE_SIZES, insideRoom, laundryPlacement, nearestSide, openingPlacement, roomArea, roomOutline, roomSize, wallFrame, type FurnitureKind, type Point, type SpatialFurniture, type SpatialRoom } from './spatial';

/** What a room is for, which decides the furniture proposed for it. */
export type RoomUse = 'living' | 'dining' | 'kitchen' | 'bedroom' | 'child' | 'bathroom' | 'toilet' | 'office' | 'hall' | 'laundry' | 'dressing' | 'garage' | 'terrace';
export const ROOM_USES: RoomUse[] = ['living', 'dining', 'kitchen', 'bedroom', 'child', 'bathroom', 'toilet', 'office', 'hall', 'laundry', 'dressing', 'garage', 'terrace'];
/** French, English, German and Italian names, without accents. The first that matches wins, so "Salle de bain parents" is no bedroom. */
const NAMES: [RegExp, RoomUse][] = [
  [/ (salle de bain|douche|bath|shower|bad|badezimmer|bagno|doccia) /, 'bathroom'], [/ (wc|gaste wc|gabinetto) /, 'toilet'],
  [/ (dressing|placard|rangement|storage|ankleide|cabina armadio|ripostiglio) /, 'dressing'], [/ (buanderie|cellier|waschkuche|lavanderia) /, 'laundry'],
  [/ (enfants?|bebe|nursery|kids?|child|children|kinderzimmer|cameretta) /, 'child'],
  [/ (chambres?|suite|parentale?|schlafzimmer|gastezimmer|camera) /, 'bedroom'],
  [/ (bureau|bibliotheque|library|study|arbeitszimmer|buro|studio) /, 'office'], [/ (garage|atelier|workshop|werkstatt) /, 'garage'],
  [/ (terrasse|terrace|balcon|balcony|patio|veranda|balkon|terrazza|balcone) /, 'terrace'], [/ (entree|hall|eingang|ingresso) /, 'hall'],
];
const LIVING = / (salon|sejour|lounge|piece de vie|wohnzimmer|soggiorno|salotto) /, DINING = / (salle a manger|esszimmer|sala da pranzo) /, KITCHEN = / (cuisine|kuche|cucina) /;
/** Passages and stairs stay empty, whatever else their name says. */
const EMPTY = / (escaliers?|stairs?|couloir|corridor|palier|landing|degagement|flur|corridoio|treppe|scale|jardin|garden|garten|giardino|piscine|pool|piscina|exterieur|outdoor|sauna|hammam) /;

/** Whether furniture may be proposed for a room: an empty one, neither a passage, a garden nor a sauna. */
export const furnishable = (room: SpatialRoom) => !room.furniture?.length && !room.sauna && !EMPTY.test(roomText(room.name));
/** The uses told by the name of a room: several for an open kitchen, none when the name says nothing. */
export function roomUses(name: string, neighbours: readonly string[] = []): RoomUse[] {
  const text = roomText(name);
  if (EMPTY.test(text)) return [];
  const living = LIVING.test(text), dining = DINING.test(text), kitchen = KITCHEN.test(text);
  // "Séjour" next to a "Salon" is where one eats.
  if (living && !dining && !kitchen && / sejour /.test(text) && !/ salon /.test(text) && neighbours.some(n => / salon /.test(roomText(n)))) return ['dining'];
  if (living || dining || kitchen) return [...(living ? ['living' as const] : []), ...(kitchen ? ['kitchen' as const] : []), ...(dining ? ['dining' as const] : [])];
  const use = NAMES.find(([pattern]) => pattern.test(text))?.[1];
  return use ? [use] : [];
}

/** A piece of a group, about its middle; its size when it is not the usual one. */
interface Part { kind: FurnitureKind; x: number; y: number; rotation?: number; width?: number; depth?: number }
/**
 * Pieces that stand together, their back on the side of negative y: `w` × `d` metres, `front` and `side` metres left free
 * around them. `by`: a window that suits it, or puts it off.
 */
interface Group { w: number; d: number; front: number; side?: number; parts: Part[]; where: 'wall' | 'corner' | 'middle'; by?: 'window'; seat?: boolean }
/** What a room needs, from its most comfortable form to its smallest. */
type Need = Group[];

const alone = (kind: FurnitureKind, front: number, where: Group['where'] = 'wall', size: { width?: number; depth?: number } = {}, side = 0): Group => {
  const usual = FURNITURE_SIZES[kind];
  return { w: size.width ?? usual.width, d: size.depth ?? usual.depth, front, side, where, parts: [{ kind, x: 0, y: 0, ...size }] };
};
function sofas(big: boolean): Need {
  const table = (x: number): Part => ({ kind: 'coffee_table', x, y: .67 });
  const corner: Group = { w: 3.3, d: 1.95, front: .35, where: 'wall', seat: true, parts: [{ kind: 'sofa', x: -.45, y: -.5, width: 2.4 }, table(-.45), { kind: 'armchair', x: 1.12, y: .44, rotation: 75 }] };
  const plain = (width: number): Group => ({ w: width, d: 1.95, front: .3, where: 'wall', seat: true, parts: [{ kind: 'sofa', x: 0, y: -.5, width }, table(0)] });
  return [...(big ? [corner] : []), plain(2.1), plain(1.7), { ...alone('sofa', .7, 'wall', { width: 1.7 }), seat: true }];
}
function tables(area: number): Need {
  const chair = (x: number, side: number, depth: number): Part => ({ kind: 'chair', x, y: side * (depth / 2 + .2), ...(side > 0 ? { rotation: 180 } : {}) });
  const long = (width: number, places: number[]): Group => ({ w: width, d: 1.8, front: .3, side: .3, where: 'middle', parts: [{ kind: 'table', x: 0, y: 0, width }, ...places.flatMap(x => [chair(x, -1, .9), chair(x, 1, .9)])] });
  const round: Group = { w: 1, d: 1.9, front: .25, side: .25, where: 'middle', parts: [{ kind: 'round_table', x: 0, y: 0, width: 1, depth: 1 }, chair(0, -1, 1), chair(0, 1, 1)] };
  return [...(area >= 15 ? [long(2, [-.62, 0, .62])] : []), ...(area >= 11 ? [long(1.5, [-.38, .38])] : []), round];
}
function kitchens(): Need {
  return [4.2, 3.6, 3, 2.5, 2].flatMap(length => {
    // From one end: fridge, worktop, sink, worktop, hob, worktop.
    const spare = length - 2, between = Math.min(spare, 1), before = Math.min(spare - between, .6), after = spare - between - before;
    const run: [FurnitureKind, number][] = [['fridge', .6], ['worktop', before], ['sink', .8], ['worktop', between], ['hob', .6], ['worktop', after]];
    let x = -length / 2;
    const parts = run.flatMap(([kind, width]): Part[] => { const at = x + width / 2; x += width; return width < .15 ? [] : [{ kind, x: at, y: 0, width, depth: .62 }]; });
    return [parts, parts.map(p => ({ ...p, x: -p.x }))].map((parts): Group => ({ w: length, d: .62, front: .9, where: 'wall', by: 'window', parts }));
  });
}
const beds = (widths: [number, number][]): Need => widths.map(([width, side]) => alone('bed', .45, side ? 'wall' : 'corner', { width }, side));
const wardrobes = (widths: number[]): Need => widths.map(width => alone('wardrobe', .6, 'corner', { width }));
const desks = (widths: number[]): Need => widths.map(width => ({ w: width, d: 1.2, front: .35, where: 'wall', by: 'window', parts: [{ kind: 'desk', x: 0, y: -.25, width }, { kind: 'chair', x: 0, y: .35, rotation: 180 }] }));
const shelves = (widths: number[]): Need => widths.map(width => alone('shelf', .6, 'corner', { width }));
const plant: Need = [alone('plant', 0, 'corner'), alone('plant', 0, 'corner', { width: .35, depth: .35 })];

/** What is proposed for a use, the piece that commands the others first. */
function needs(use: RoomUse, area: number, shared: boolean, toilet: boolean): Need[] {
  switch (use) {
    case 'living': return [sofas(area >= 16), ...(!shared && area >= 24 ? [tables(area)] : []), ...(area >= 13 ? [shelves([1.2, .9])] : []), ...(area >= 11 ? [plant] : [])];
    case 'dining': return [tables(area), ...(!shared && area >= 11 ? [shelves([1.2, .9])] : []), ...(!shared && area >= 13 ? [plant] : [])];
    case 'kitchen': return [kitchens(), ...(!shared && area >= 9 ? [tables(area)] : [])];
    case 'bedroom': return [beds(area >= 9 ? [[1.6, .55], [1.4, .5], [1.4, 0], [.9, 0]] : [[1.4, .5], [1.4, 0], [.9, 0]]), wardrobes(area >= 11 ? [2, 1.6, 1.2, .9] : [1.4, 1, .8]), ...(area >= 14 ? [desks([1.2, 1])] : []), ...(area >= 16 ? [[alone('armchair', .4, 'corner')]] : [])];
    case 'child': return [beds([[.9, 0], [.8, 0]]), wardrobes([1.2, .9]), ...(area >= 8 ? [desks([1.2, 1])] : []), ...(area >= 10 ? [shelves([.9])] : [])];
    case 'bathroom': {
      const bath = [alone('bath', .5, 'corner'), alone('bath', .5, 'corner', { width: 1.5, depth: .7 })], shower = [alone('shower', .5, 'corner', { width: 1.2 }), alone('shower', .45, 'corner'), alone('shower', .4, 'corner', { width: .8, depth: .8 })];
      return [area >= 5 ? [...bath, ...shower] : shower, ...(area >= 8.5 ? [shower] : []), [...(area >= 6 ? [alone('basin', .6, 'wall', { width: 1.2 })] : []), alone('basin', .5), alone('basin', .4, 'wall', { width: .45, depth: .35 })], ...(toilet ? [[alone('toilet', .5, 'wall', {}, .15)]] : [])];
    }
    case 'toilet': return [[alone('toilet', .4, 'wall', {}, .12)], ...(area >= 1.5 ? [[alone('basin', .3, 'corner', { width: .4, depth: .3 })]] : [])];
    case 'office': return [desks([1.6, 1.4, 1.1]), ...(area >= 7 ? [shelves([1.2, .9])] : []), ...(area >= 11 ? [[alone('armchair', .4, 'corner')]] : []), ...(area >= 9 ? [plant] : [])];
    case 'hall': return [...(area >= 4 ? [[1.4, 1].map(width => alone('wardrobe', .8, 'corner', { width, depth: .45 }))] : []), ...(area >= 6 ? [plant] : [])];
    case 'laundry': return [[1.6, 1.2, .9].map(width => alone('worktop', .7, 'corner', { width })), ...(area >= 4 ? [shelves([.9])] : [])];
    case 'dressing': return [wardrobes([2.4, 1.8, 1.2, .8]), ...(area >= 4 ? [wardrobes([2, 1.4, 1])] : [])];
    case 'garage': return [shelves([1.8, 1.2]), shelves([1.8, 1.2])];
    case 'terrace': return [tables(Math.min(area, 14)), plant, ...(area >= 12 ? [plant] : [])];
  }
}

/** A rectangle on the floor, turned by `angle` radians. */
interface Rect { at: Point; w: number; d: number; cos: number; sin: number }
export const rect = (at: Point, w: number, d: number, angle: number): Rect => ({ at, w, d, cos: Math.cos(angle), sin: Math.sin(angle) });
/** A point seen from a rectangle, and the reverse. */
const local = (r: Rect, p: Point): Point => { const x = p[0] - r.at[0], y = p[1] - r.at[1]; return [x * r.cos + y * r.sin, y * r.cos - x * r.sin]; };
const world = (r: Rect, x: number, y: number): Point => [r.at[0] + x * r.cos - y * r.sin, r.at[1] + x * r.sin + y * r.cos];
const corners = (r: Rect): Point[] => [world(r, -r.w / 2, -r.d / 2), world(r, r.w / 2, -r.d / 2), world(r, r.w / 2, r.d / 2), world(r, -r.w / 2, r.d / 2)];
const apart = (r: Rect, points: Point[]) => {
  const seen = points.map(p => local(r, p)), e = .01;
  return seen.every(p => p[0] >= r.w / 2 - e) || seen.every(p => p[0] <= e - r.w / 2) || seen.every(p => p[1] >= r.d / 2 - e) || seen.every(p => p[1] <= e - r.d / 2);
};
const meet = (a: Rect, b: Rect) => !apart(a, corners(b)) && !apart(b, corners(a));
/** Distance from a point to a rectangle, 0 inside. */
const gap = (r: Rect, p: Point) => { const [x, y] = local(r, p); return Math.hypot(Math.max(0, Math.abs(x) - r.w / 2), Math.max(0, Math.abs(y) - r.d / 2)); };
/** Whether a wall crosses the rectangle. */
export function crossed(r: Rect, a: Point, b: Point): boolean {
  const p = local(r, a), q = local(r, b), half = [r.w / 2 - .01, r.d / 2 - .01];
  let from = 0, to = 1;
  for (const axis of [0, 1] as const) {
    const start = p[axis], move = q[axis] - start, limit = half[axis]!;
    if (Math.abs(move) < 1e-9) { if (Math.abs(start) >= limit) return false; continue; }
    const one = (-limit - start) / move, two = (limit - start) / move;
    from = Math.max(from, Math.min(one, two)); to = Math.min(to, Math.max(one, two));
  }
  return from < to;
}

/** The room as furniture meets it: its walls, what already stands there and what must stay free. */
function survey(room: SpatialRoom, others: readonly SpatialRoom[]) {
  const ring = roomOutline(room), solids: Rect[] = [], doors: Point[] = [], zones: Rect[] = [], windows: { rect: Rect; sill: number; at: Point }[] = [];
  // A small room gives less room to its door.
  const swing = roomArea(room) < 3.5 ? .8 : 1, angleOf = (inward: Point) => Math.atan2(-inward[0], inward[1]);
  const open = (at: Point, inward: Point, width: number) => {
    const angle = angleOf(inward);
    zones.push(rect([at[0] + inward[0] * swing / 2, at[1] + inward[1] * swing / 2], width + .1, swing, angle));
    doors.push([at[0] + inward[0] * .45, at[1] + inward[1] * .45]);
  };
  for (const opening of room.openings ?? []) {
    const placed = openingPlacement(room, opening);
    if (!placed) continue;
    if (opening.kind === 'window') windows.push({ rect: rect(placed.center, placed.width, .9, angleOf(placed.inward)), sill: placed.sill, at: placed.center });
    else open(placed.center, placed.inward, placed.width);
  }
  // A door is often drawn in one of its two rooms only.
  for (const other of others) if (other.id !== room.id) for (const opening of other.openings ?? []) {
    if (opening.kind === 'window') continue;
    const placed = openingPlacement(other, opening), near = placed && nearestSide(room, placed.center);
    if (!placed || !near || near.distance > .35) continue;
    const { point, inward } = wallFrame(room, near.side, near.t);
    if (!doors.some(d => Math.hypot(d[0] - point[0], d[1] - point[1]) < .7)) open(point, inward, placed.width);
  }
  const tv = room.media?.find(item => item.kind === 'tv'), near = tv && nearestSide(room, tv.at);
  const screen = tv && near ? { at: tv.at, facing: wallFrame(room, near.side, near.t).inward } : undefined;
  for (const item of room.media ?? []) solids.push(item === tv && screen ? rect(item.at, 1.2, .35, angleOf(screen.facing)) : rect(item.at, .3, .3, 0));
  for (const item of room.laundry ?? []) { const placed = laundryPlacement(room, item); solids.push(rect(placed.at, item.width ?? .6, item.depth ?? .65, placed.rotation * Math.PI / 180)); }
  for (const item of room.furniture ?? []) solids.push(rect(item.at, item.width ?? FURNITURE_SIZES[item.kind].width, item.depth ?? FURNITURE_SIZES[item.kind].depth, (item.rotation ?? 0) * Math.PI / 180));
  // Where one can stand: squares far enough from the walls.
  const area = roomArea(room), step = Math.max(.12, Math.sqrt(area / 3500)), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const columns = Math.ceil((Math.max(...xs) - x0) / step), rows = Math.ceil((Math.max(...ys) - y0) / step), cells: (Point | undefined)[] = [];
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const p: Point = [x0 + (column + .5) * step, y0 + (row + .5) * step];
    cells.push(insideRoom(room, p) && nearestSide(room, p).distance >= .2 ? p : undefined);
  }
  return { room, ring, area, solids, doors, zones, windows, screen, cells, columns, step };
}
type Survey = ReturnType<typeof survey>;

/** `faces`: a sofa turned towards the television. */
interface Standing { group: Group; solid: Rect; clear: Rect; score: number; faces?: boolean }
const partsOf = ({ group, solid }: Standing) => group.parts.map(part => {
  const size = FURNITURE_SIZES[part.kind], angle = Math.atan2(solid.sin, solid.cos) + (part.rotation ?? 0) * Math.PI / 180;
  return { part, height: size.height, rect: rect(world(solid, part.x, part.y), part.width ?? size.width, part.depth ?? size.depth, angle) };
});

/** Whether every door and every group can still be walked to, among those that could before. */
function walkable(place: Survey, standing: readonly Standing[]): boolean {
  const solids = [...place.solids, ...standing.flatMap(s => partsOf(s).map(p => p.rect))], mark = new Int32Array(place.cells.length).fill(-1);
  const free = place.cells.map(p => !!p && solids.every(r => gap(r, p) >= .27));
  let islands = 0;
  free.forEach((ok, start) => {
    if (!ok || mark[start] !== -1) return;
    const queue = [start], island = islands++;
    mark[start] = island;
    for (let cell; (cell = queue.pop()) !== undefined;) {
      const column = cell % place.columns;
      for (const next of [column ? cell - 1 : -1, column < place.columns - 1 ? cell + 1 : -1, cell - place.columns, cell + place.columns]) if (next >= 0 && next < free.length && free[next] && mark[next] === -1) { mark[next] = island; queue.push(next); }
    }
  });
  const around = (points: Point[], reach: number) => { const found = new Set<number>(); place.cells.forEach((p, i) => { if (p && mark[i] !== -1 && points.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) <= reach)) found.add(mark[i]!); }); return found; };
  const reached = [...place.doors.map(door => around([door], .4)), ...standing.filter(s => s.group.front > 0).map(({ solid, group }) => around([world(solid, 0, solid.d / 2 + .35), ...(group.side || group.where === 'middle' ? [world(solid, solid.w / 2 + .3, 0), world(solid, -solid.w / 2 - .3, 0)] : []), ...(group.seat || group.parts[0]!.kind === 'bed' ? [world(solid, solid.w / 2 + .3, .3), world(solid, -solid.w / 2 - .3, .3)] : [])], .4))];
  if (!reached.length) return true;
  for (let island = 0; island < islands; island++) if (reached.every(found => found.has(island))) return true;
  return false;
}

/** Places a group may take, the best first. */
function places(group: Group, place: Survey, standing: readonly Standing[]): Standing[] {
  const { room, ring } = place, found: Standing[] = [], side = group.side ?? 0;
  const taken = [...place.solids, ...standing.map(s => s.solid)], kept = standing.map(s => s.clear);
  const centre: Point = [ring.reduce((sum, p) => sum + p[0], 0) / ring.length, ring.reduce((sum, p) => sum + p[1], 0) / ring.length];
  const doorway = (p: Point) => place.doors.length ? Math.min(3, ...place.doors.map(d => Math.hypot(d[0] - p[0], d[1] - p[1]))) : 3;
  const consider = (at: Point, angle: number, score: number) => {
    const solid = rect(at, group.w, group.d, angle), clear = rect(world(solid, 0, group.front / 2), group.w + side * 2, group.d + group.front, angle);
    if (!insideRoom(room, at) || ring.some((a, i) => crossed(clear, a, ring[(i + 1) % ring.length]!))) return;
    if (taken.some(r => meet(clear, r)) || kept.some(r => meet(r, solid)) || place.zones.some(z => meet(z, solid))) return;
    const here: Standing = { group, solid, clear, score: 0 };
    let before = 0;
    for (const w of place.windows) for (const p of partsOf(here)) if (meet(w.rect, p.rect)) { if (p.height > w.sill + .05) return; before = 1; }
    here.score = score + doorway(at) * .25;
    if (group.by === 'window') here.score += before * .8;
    else here.score -= before * .7;
    if (group.seat && place.screen) {
      const to: Point = [place.screen.at[0] - at[0], place.screen.at[1] - at[1]], distance = Math.hypot(...to) || 1, front: Point = [-solid.sin, solid.cos];
      here.faces = (front[0] * to[0] + front[1] * to[1]) / distance > .85;
      here.score += 6 * (front[0] * to[0] + front[1] * to[1]) / distance + 3 * -(place.screen.facing[0] * to[0] + place.screen.facing[1] * to[1]) / distance - Math.abs(distance - 2.6) * .7;
    }
    found.push(here);
  };
  if (group.where === 'middle') {
    const { angle } = roomSize(room), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    for (let x = Math.min(...xs) + .5; x < Math.max(...xs); x += .2) for (let y = Math.min(...ys) + .5; y < Math.max(...ys); y += .2) for (const turn of [angle, angle + Math.PI / 2]) {
      const solid = rect([x, y], group.w, group.d, turn), air = Math.min(1, ...corners(solid).map(p => nearestSide(room, p).distance), ...taken.map(r => Math.min(...corners(solid).map(p => gap(r, p)))));
      consider([x, y], turn, air * 2 - Math.hypot(x - centre[0], y - centre[1]) * .2);
    }
  } else {
    room.polygon.forEach((a, index) => {
      const b = room.polygon[(index + 1) % room.polygon.length]!, length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (bent(room.arcs?.[index]) || length < .3) return;
      const { inward, tangent } = wallFrame(room, index, .5), angle = Math.atan2(-inward[0], inward[1]), half = group.w / 2 + side, off = group.d / 2 + .05;
      const spots = [half + .04, length - half - .04, length / 2];
      for (let t = .2; t < length; t += .2) spots.push(t);
      for (const t of spots) {
        if (t < 0 || t > length) continue;
        const at: Point = [a[0] + tangent[0] * t + inward[0] * off, a[1] + tangent[1] * t + inward[1] * off], solid = rect(at, group.w, group.d, angle);
        // Its whole back against a wall, not past the end of it.
        if ([-1, 1].some(s => nearestSide(room, world(solid, s * (group.w / 2 - .05), -group.d / 2)).distance > .12)) continue;
        const end = Math.min(t - half, length - t - half);
        consider(at, angle, group.where === 'corner' ? -Math.max(0, end) * .6 : -Math.abs(t - length / 2) * .3 + Math.min(length, 5) * .1);
      }
    });
    // A sofa may also stand free, facing a television too far from the wall opposite.
    if (group.seat && place.screen) {
      const { at, facing } = place.screen, angle = Math.atan2(facing[0], -facing[1]);
      for (let far = 1.4; far <= 3.6; far += .1) for (const aside of [0, -.4, .4, -.8, .8]) consider([at[0] + facing[0] * far - facing[1] * aside, at[1] + facing[1] * far + facing[0] * aside], angle, -Math.abs(aside) * .5 - 1);
    }
  }
  return found.sort((p, q) => q.score - p.score);
}
/** Whether two groups stand at the same place, turned the same way. */
const alike = (a: Standing, b: Standing) => Math.hypot(a.solid.at[0] - b.solid.at[0], a.solid.at[1] - b.solid.at[1]) < .9 && a.solid.cos * b.solid.cos + a.solid.sin * b.solid.sin > .9;
/** The first `count` places of a group that leave a way to every door, far enough from each other to look different. */
function choose(group: Group, place: Survey, standing: readonly Standing[], count = 1, facing = false): Standing[] {
  const chosen: Standing[] = [];
  let tries = 0;
  for (const spot of places(group, place, standing)) {
    if ((facing && !spot.faces) || chosen.some(c => alike(c, spot))) continue;
    if (tries++ > 14) break;
    if (!walkable(place, [...standing, spot])) continue;
    chosen.push(spot);
    if (chosen.length >= count) break;
  }
  return chosen;
}

const round = (value: number) => Math.round(value * 100) / 100;
/**
 * Furniture proposed for a room, up to four arrangements, the best first; none when nothing fits. It stands clear of the
 * doors (those of the neighbouring rooms too), keeps tall pieces away from windows and leaves a way between the doors.
 * `others`: the rooms of the same level.
 */
export function furnishRoom(room: SpatialRoom, others: readonly SpatialRoom[] = [], uses = roomUses(room.name, others.map(r => r.name))): SpatialFurniture[][] {
  const place = survey(room, others);
  if (!uses.length || place.area < .8 || place.area > 400) return [];
  const toilet = !others.some(r => r.id !== room.id && roomUses(r.name).includes('toilet')), shared = uses.length > 1;
  const wanted = uses.map(use => needs(use, place.area, shared, toilet)), list = wanted.length > 1 ? [...wanted.map(w => w[0]!), ...wanted.flatMap(w => w.slice(1))] : wanted[0]!;
  // An open kitchen without a dining room of its own still has a table.
  if (shared && !uses.includes('dining') && place.area >= 20) list.splice(uses.length, 0, tables(Math.min(place.area, 24)));
  const first = list[0];
  if (!first) return [];
  // The first group in several places, and smaller when that leaves room for the others. A sofa faces the television if it can.
  const start = (facing: boolean) => first.flatMap((group, size) => choose(group, place, [], 3, facing).map(spot => ({ spot, size }))).slice(0, 8);
  const facing = place.screen && first[0]?.seat ? start(true) : [], starts = facing.length ? facing : start(false);
  const layouts = starts.map(({ spot, size }, index) => {
    const standing = [spot];
    let main = 1;
    list.slice(1).forEach((need, n) => {
      for (const group of need) { const [next] = choose(group, place, standing); if (next) { standing.push(next); if (n < 3) main++; break; } }
    });
    return { spot, standing, main, rank: main * 10 + standing.length * 2 - size * 1.5 - index * .2 };
  }).sort((p, q) => q.rank - p.rank);
  // The others keep the main pieces of the best one, and differ from it by more than a size.
  const kept = layouts.filter((layout, i) => layout.main === layouts[0]!.main && !layouts.slice(0, i).some(better => alike(better.spot, layout.spot))).slice(0, 4);
  return kept.map(({ standing }) => {
    const count = new Map<string, number>();
    return standing.flatMap(partsOf).map(({ part, rect: r }): SpatialFurniture => {
      const n = (count.get(part.kind) ?? 0) + 1, rotation = (Math.round(Math.atan2(r.sin, r.cos) * 1800 / Math.PI) / 10 + 360) % 360, usual = FURNITURE_SIZES[part.kind];
      count.set(part.kind, n);
      return { id: `auto-${part.kind}-${n}`, kind: part.kind, at: [round(r.at[0]), round(r.at[1])], ...(rotation ? { rotation } : {}), ...(Math.abs(r.w - usual.width) > .005 ? { width: round(r.w) } : {}), ...(Math.abs(r.d - usual.depth) > .005 ? { depth: round(r.d) } : {}) };
    });
  });
}
