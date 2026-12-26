import { crossed, rect } from './furnish';
import { FURNITURE_SIZES, furnitureCorners, insideRoom, nearestSide, openingPlacement, roomOutline, roomSize, sideLength, wallFrame, type MediaKind, type Point, type SpatialFurniture, type SpatialOpening, type SpatialRoom } from './spatial';

type Shape = Pick<SpatialRoom, 'polygon' | 'arcs'>;
/** Left between a piece of furniture and the wall it stands against. */
const GAP = .05;
const crossings = (ring: Point[], item: SpatialFurniture) => {
  const size = FURNITURE_SIZES[item.kind], body = rect(item.at, item.width ?? size.width, item.depth ?? size.depth, (item.rotation ?? 0) * Math.PI / 180);
  return ring.flatMap((a, i) => crossed(body, a, ring[(i + 1) % ring.length]!) ? [i] : []);
};
/** Whether a piece of furniture stands wholly in its room. */
export const stands = (room: Shape, item: SpatialFurniture) => { const ring = roomOutline(room); return insideRoom(room, item.at) && !crossings(ring, item).length; };

/**
 * Where a piece of furniture stands when it is slid to `at`: kept inside the walls, along which it glides, and flush with
 * the one it comes near (`magnet` metres). Undefined when it cannot stand there.
 */
export function slide(room: Shape, item: SpatialFurniture, at: Point, magnet = .15): Point | undefined {
  const ring = roomOutline(room), walls = { polygon: ring };
  const wall = (side: number) => {
    const { inward: n } = wallFrame(walls, side, .5), a = ring[side]!, reach = Math.max(...furnitureCorners({ ...item, at: [0, 0] }).map(c => -(c[0] * n[0] + c[1] * n[1])));
    return { n, a, room: (p: Point) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1] - reach };
  };
  const pushed = (p: Point, side: number): Point => { const { n, room: left } = wall(side), by = GAP - left(p); return [p[0] + n[0] * by, p[1] + n[1] * by]; };
  let p = at;
  for (let turn = 0; turn < 8; turn++) {
    if (!insideRoom(walls, p)) { const near = nearestSide(walls, p); p = pushed(wallFrame(walls, near.side, near.t).point, near.side); continue; }
    const [side] = crossings(ring, { ...item, at: p });
    if (side === undefined) break;
    p = pushed(p, side);
  }
  if (!stands(walls, { ...item, at: p })) return undefined;
  ring.forEach((a, side) => {
    const b = ring[(side + 1) % ring.length]!, along = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), left = wall(side).room(p);
    if (along < 0 || along > 1 || left > magnet || left < -.01) return;
    const flush = pushed(p, side);
    if (stands(walls, { ...item, at: flush })) p = flush;
  });
  return [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
}

/** An angle brought to the nearest step of 15°, counted from the walls of the room. */
export function turned(room: Shape, degrees: number, step = 15): number {
  const base = roomSize(room).angle * 180 / Math.PI;
  return ((Math.round((base + Math.round((degrees - base) / step) * step) * 10) / 10) % 360 + 360) % 360;
}

/** Where a door or a window goes when it is slid to `at`: along the nearest wall that is long enough, beside the others and at the middle when it comes near. */
export function slideOpening(room: SpatialRoom, opening: SpatialOpening, at: Point): { side: number; at: number } | undefined {
  const near = nearestSide(room, at), length = sideLength(room, near.side);
  if (near.side !== opening.side && length < opening.width + .1) return undefined;
  const placed = openingPlacement(room, { ...opening, side: near.side, at: Math.abs(near.t - .5) * length < .1 ? .5 : near.t });
  if (!placed) return undefined;
  const half = placed.width / 2 / length, taken = (room.openings ?? []).flatMap(other => {
    const o = other.id !== opening.id && other.side === near.side ? openingPlacement(room, other) : undefined;
    return o ? [[o.t - o.width / 2 / length - half, o.t + o.width / 2 / length + half] as const] : [];
  });
  const free = (t: number) => t >= half - 1e-9 && t <= 1 - half + 1e-9 && taken.every(([from, to]) => t <= from + 1e-9 || t >= to - 1e-9);
  const best = (free(placed.t) ? [placed.t] : taken.flat().filter(free)).sort((a, b) => Math.abs(a - near.t) - Math.abs(b - near.t))[0];
  return best === undefined ? undefined : { side: near.side, at: Math.round(best * 1e4) / 1e4 };
}

/** Where a television or a speaker goes when it is slid to `at`; a television keeps its back to the nearest wall. */
export function slideMedia(room: Shape, kind: MediaKind, at: Point): Point | undefined {
  const [width, depth] = MEDIA_SIZES[kind];
  let p = at;
  for (let turn = 0; turn < 4; turn++) {
    const rotation = kind === 'tv' ? mediaRotation(room, p) : 0, next = slide(room, { id: '', kind: 'other', at: p, rotation, width, depth }, p);
    if (!next) return undefined;
    p = next;
    if (kind !== 'tv' || Math.abs(((mediaRotation(room, p) - rotation) % 360 + 540) % 360 - 180) < 1) return p;
  }
  return undefined;
}
/** Width and depth of what the plan draws for a player. */
export const MEDIA_SIZES: Record<MediaKind, readonly [number, number]> = { tv: [1.12, .12], speaker: [.28, .28] };
/** The angle of a television facing the room from its nearest wall, as for a piece of furniture. */
export function mediaRotation(room: Shape, at: Point): number { const near = nearestSide(room, at), { inward } = wallFrame(room, near.side, near.t); return Math.atan2(-inward[0], inward[1]) * 180 / Math.PI; }
