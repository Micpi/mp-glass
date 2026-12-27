import { bent, polygonArea, roomSize, validRoom, type Point, type SpatialRoom } from './spatial';

/** Walls of neighbours closer than this, in metres, are the two faces of one wall and move together. */
const WALL = .3;
/** A corner comes onto a line of the plan this near. */
const MAGNET = .12;
/** Which way the corners of an outline turn. */
const turning = (points: readonly Point[]) => Math.sign(points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]!; return sum + p[0] * q[1] - q[0] * p[1]; }, 0));
const cm = (value: number) => Math.round(value * 100) / 100;

/**
 * The rooms of a floor once a corner of one of them is pulled to `to`. The two walls that meet there slide with it when they
 * are square with the room, so that a rectangle stays one, and the wall a neighbour shares follows; a slanted or curved wall
 * only turns around its other end. The corner is drawn to the lines of the other rooms. Gives the outlines that change, by
 * room, or undefined when a room would lose its shape.
 */
export function moveCorner(rooms: readonly SpatialRoom[], id: string, index: number, to: Point, magnet = MAGNET): Map<string, Point[]> | undefined {
  const room = rooms.find(r => r.id === id), count = room?.polygon.length ?? 0;
  if (!room || !room.polygon[index] || !to.every(Number.isFinite)) return undefined;
  // Along the walls of the room, whatever its angle on the plan.
  const { angle } = roomSize(room), cos = Math.cos(angle), sin = Math.sin(angle);
  const own = (p: Point): Point => [p[0] * cos + p[1] * sin, p[1] * cos - p[0] * sin];
  const back = (p: Point): Point => [cm(p[0] * cos - p[1] * sin), cm(p[1] * cos + p[0] * sin)];
  const shape = room.polygon.map(own), from = shape[index]!, goal = own(to);
  const others = rooms.filter(r => r.id !== id).map(r => ({ room: r, shape: r.polygon.map(own) }));
  const lines = [...others.flatMap(o => o.shape), ...shape.filter((_, i) => i !== index)];
  const target = [0, 1].map(axis => {
    const near = magnet ? lines.map(p => p[axis]!).sort((a, b) => Math.abs(a - goal[axis]!) - Math.abs(b - goal[axis]!))[0] : undefined;
    return near !== undefined && Math.abs(near - goal[axis]!) <= magnet ? near : Math.round(goal[axis]! * 20) / 20;
  }) as unknown as Point;
  const before = (index - 1 + count) % count, after = (index + 1) % count, moved = new Map<string, Point[]>();
  const next = shape.map(p => [...p] as Point);
  next[index] = target;
  for (const [side, far] of [[before, before], [index, after]] as const) {
    // The axis a square wall stands across: it runs along the other one.
    const across = bent(room.arcs?.[side]) ? -1 : Math.abs(from[1] - shape[far]![1]) < .02 ? 1 : Math.abs(from[0] - shape[far]![0]) < .02 ? 0 : -1;
    if (across === -1) continue;
    next[far]![across] = target[across]!;
    const by = target[across]! - from[across]!, along = 1 - across, low = Math.min(from[along]!, shape[far]![along]!), high = Math.max(from[along]!, shape[far]![along]!);
    if (!by) continue;
    for (const other of others) other.shape.forEach((a, i) => {
      const j = (i + 1) % other.shape.length, b = other.shape[j]!;
      if (bent(other.room.arcs?.[i]) || Math.abs(a[across]! - b[across]!) >= .02 || Math.abs(a[across]! - from[across]!) > WALL) return;
      const start = Math.min(a[along]!, b[along]!), end = Math.max(a[along]!, b[along]!), shared = Math.min(end, high) - Math.max(start, low);
      // A long wall shared with other rooms too stays where they need it.
      if (end - start < .05 || shared < (end - start) * .9) return;
      const outline = moved.get(other.room.id) ?? other.shape.map(p => [...p] as Point);
      outline[i]![across] = a[across]! + by; outline[j]![across] = b[across]! + by;
      moved.set(other.room.id, outline);
    });
  }
  moved.set(id, next);
  const outlines = new Map<string, Point[]>();
  for (const [key, outline] of moved) {
    const original = rooms.find(r => r.id === key)!, was = original.polygon.map(own);
    const polygon = outline.map((p, i) => Math.abs(p[0] - was[i]![0]) < 1e-6 && Math.abs(p[1] - was[i]![1]) < 1e-6 ? [...original.polygon[i]!] as Point : back(p));
    if (!validRoom({ polygon, arcs: original.arcs }) || polygonArea(polygon) < .5 || turning(polygon) !== turning(original.polygon)) return undefined;
    outlines.set(key, polygon);
  }
  return outlines;
}

/** The point of a room nearest to the walls of the floor when `at` is close to one, else `at`: what a tape measure catches on. */
export function catchWall(rooms: readonly SpatialRoom[], at: Point, reach = .2): Point {
  let best: Point = at, nearest = reach;
  for (const room of rooms) room.polygon.forEach((a, i) => {
    const b = room.polygon[(i + 1) % room.polygon.length]!, dx = b[0] - a[0], dy = b[1] - a[1], squared = dx * dx + dy * dy;
    if (!squared || bent(room.arcs?.[i])) return;
    const t = Math.min(1, Math.max(0, ((at[0] - a[0]) * dx + (at[1] - a[1]) * dy) / squared)), p: Point = [a[0] + dx * t, a[1] + dy * t], far = Math.hypot(at[0] - p[0], at[1] - p[1]);
    // A corner catches a little farther than a wall.
    const corner = [a, b].find(c => Math.hypot(at[0] - c[0], at[1] - c[1]) < reach);
    if (corner) { const d = Math.hypot(at[0] - corner[0], at[1] - corner[1]) * .5; if (d < nearest) { nearest = d; best = corner; } } else if (far < nearest) { nearest = far; best = p; }
  });
  return [cm(best[0]), cm(best[1])];
}
