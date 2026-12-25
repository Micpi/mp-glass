import type { SpatialRoom } from '../../shared/spatial';

type Spot = [number, number];
/** As many lamps as a room shows one by one; beyond, the last ones stand for the others. */
export const MAX_LAMPS = 8;
const inside = (polygon: readonly (readonly [number, number])[], x: number, y: number) => {
  let odd = false;
  polygon.forEach(([ax, ay], i) => { const [bx, by] = polygon[(i + 1) % polygon.length]!; if (ay > y !== by > y && x < ax + (bx - ax) * (y - ay) / (by - ay)) odd = !odd; });
  return odd;
};
const toWall = (polygon: readonly (readonly [number, number])[], x: number, y: number) => Math.min(...polygon.map(([ax, ay], i) => {
  const [bx, by] = polygon[(i + 1) % polygon.length]!, ex = bx - ax, ey = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / Math.max(1e-9, ex * ex + ey * ey)));
  return Math.hypot(x - ax - ex * t, y - ay - ey * t);
}));
/**
 * Where `count` lamps hang in a room. The plan does not know their places: they share the room evenly, always the same way,
 * away from the walls. One lamp alone hangs in the middle.
 */
export function lampSpots(room: Pick<SpatialRoom, 'polygon'>, count: number, middle: Spot): Spot[] {
  const n = Math.min(MAX_LAMPS, count);
  if (n < 1) return [];
  if (n === 1) return [middle];
  const xs = room.polygon.map(p => p[0]), ys = room.polygon.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const cells: { at: Spot; wall: number }[] = [];
  for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { const x = x0 + (i + .5) / 24 * w, y = y0 + (j + .5) / 24 * h; if (inside(room.polygon, x, y)) cells.push({ at: [x, y], wall: toWall(room.polygon, x, y) }); }
  if (!cells.length) return Array.from({ length: n }, () => middle);
  // Spread from the middle, then each lamp takes the middle of what is nearest to it.
  let spots: Spot[] = Array.from({ length: n }, (_, k) => { const a = (k + .5) / n * Math.PI * 2; return [middle[0] + Math.cos(a) * w * .22, middle[1] + Math.sin(a) * h * .22]; });
  for (let round = 0; round < 14; round++) {
    const sums = spots.map(() => [0, 0, 0] as [number, number, number]);
    for (const { at, wall } of cells) { let best = 0, near = Infinity; spots.forEach((s, k) => { const d = (s[0] - at[0]) ** 2 + (s[1] - at[1]) ** 2; if (d < near) { near = d; best = k; } }); const s = sums[best]!, m = .15 + wall; s[0] += at[0] * m; s[1] += at[1] * m; s[2] += m; }
    spots = spots.map((s, k) => sums[k]![2] ? [sums[k]![0] / sums[k]![2], sums[k]![1] / sums[k]![2]] : s);
  }
  return spots;
}
