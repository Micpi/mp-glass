import { roomOutline, type Point, type SpatialRoom } from './spatial';

/** Rooms this near one another, in metres, are parted by the thickness of a wall: nothing of the outside comes between them. */
const WALL = .6;

/**
 * Tells what of the walls of `rooms` faces the outside, whether the rooms touch or are drawn with the thickness of their walls
 * between them. The outside is what can be reached from around the house without going through a gap narrower than a wall: a
 * closed shaft between rooms is inside. `(p, along)`: a point of a wall, and the direction of that wall; gives the side of the
 * outside, 1 for (-y, x) of that direction and -1 for the other, or 0 for a partition.
 */
export function outerWalls(rooms: readonly SpatialRoom[]): (p: Point, along: Point) => -1 | 0 | 1 {
  const rings = rooms.map(room => roomOutline(room)), points = rings.flat();
  if (!points.length) return () => 1;
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), wide = Math.max(...xs) - x0, deep = Math.max(...ys) - y0;
  // Ten centimetres, coarser for a very large plan.
  const cell = Math.max(.1, Math.max(wide, deep) / 400), reach = Math.ceil(WALL / 2 / cell - 1e-9), edge = reach * 2 + 3;
  const nx = Math.ceil(wide / cell) + edge * 2, ny = Math.ceil(deep / cell) + edge * 2, left = x0 - edge * cell, top = y0 - edge * cell;
  const room = new Uint8Array(nx * ny), shut = new Uint8Array(nx * ny), open = new Uint8Array(nx * ny);
  for (const ring of rings) {
    for (let j = 0; j < ny; j++) {
      const y = top + (j + .5) * cell, cuts: number[] = [];
      ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]!; if ((a[1] > y) !== (b[1] > y)) cuts.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); });
      cuts.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = Math.max(0, Math.ceil((cuts[k]! - left) / cell - .5)); i < nx && left + (i + .5) * cell <= cuts[k + 1]!; i++) room[j * nx + i] = 1;
    }
  }
  const near: [number, number][] = [];
  for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) if (Math.hypot(i, j) <= reach + .2) near.push([i, j]);
  for (let j = reach; j < ny - reach; j++) for (let i = reach; i < nx - reach; i++) {
    const at = j * nx + i; if (!room[at]) continue;
    // Only the rim of a room reaches out.
    if (room[at - 1] && room[at + 1] && room[at - nx] && room[at + nx]) shut[at] = 1;
    else for (const [di, dj] of near) shut[at + dj * nx + di] = 1;
  }
  const queue = [0]; open[0] = 1;
  for (let at = queue.pop(); at !== undefined; at = queue.pop()) {
    const i = at % nx;
    for (const next of [i ? at - 1 : -1, i < nx - 1 ? at + 1 : -1, at - nx, at + nx]) if (next >= 0 && next < open.length && !open[next] && !shut[next]) { open[next] = 1; queue.push(next); }
  }
  return ([x, y], [dx, dy]) => {
    const length = Math.hypot(dx, dy) || 1, far = (reach + 1.5) * cell;
    return ([-1, 1] as const).find(side => {
      const i = Math.floor((x - dy / length * far * side - left) / cell), j = Math.floor((y + dx / length * far * side - top) / cell);
      for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) if (u >= 0 && v >= 0 && u < nx && v < ny && open[v * nx + u]) return true;
      return false;
    }) ?? 0;
  };
}
/** A wall cut where it stops facing the outside, from its start to its end; pieces too short to be seen join their neighbour. */
export function outerRuns(a: Point, b: Point, outer: (p: Point, along: Point) => number): { a: Point; b: Point; outer: number }[] {
  const along: Point = [b[0] - a[0], b[1] - a[1]], length = Math.hypot(...along), steps = Math.max(1, Math.round(length / .1));
  const at = (t: number): Point => t <= 0 ? a : t >= 1 ? b : [a[0] + along[0] * t, a[1] + along[1] * t];
  const runs: { from: number; to: number; outer: number }[] = [];
  for (let k = 0; k < steps; k++) {
    const seen = outer(at((k + .5) / steps), along), last = runs.at(-1);
    if (last?.outer === seen) last.to = k + 1; else runs.push({ from: k, to: k + 1, outer: seen });
  }
  for (let i = 0; runs.length > 1 && i < runs.length;) {
    const run = runs[i]!;
    // In the corner of two outside walls the outside is too narrow to be reached: that end is outside all the same.
    if ((run.to - run.from) / steps * length >= (run.outer ? .25 : WALL)) { i++; continue; }
    const before = runs[i - 1], after = runs[i + 1];
    if (before) before.to = run.to; else after!.from = run.from;
    runs.splice(i, 1);
    if (before && after && before.outer === after.outer) { before.to = after.to; runs.splice(i, 1); }
    i = 0;
  }
  return runs.map(run => ({ a: at(run.from / steps), b: at(run.to / steps), outer: run.outer }));
}
