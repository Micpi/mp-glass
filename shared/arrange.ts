import { crossed, rect } from './furnish';
import { FURNITURE_SIZES, furnitureCorners, insideRoom, nearestSide, roomOutline, roomSize, wallFrame, type Point, type SpatialFurniture, type SpatialRoom } from './spatial';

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
