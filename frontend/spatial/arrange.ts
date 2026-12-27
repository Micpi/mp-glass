import * as T from 'three';
import type { Point } from '../../shared/spatial';
import type { GlassPiece } from './furniture';

/** Something of a room that can be moved, known by its id there. `turns`: by the knob of its ring, unless false; `bar`: marked along its wall. */
export type MovablePiece = Omit<GlassPiece, 'kind'> & { id: string; turns?: boolean; bar?: boolean };
/** A door, a window or a device: `keys` are the objects of the scene that move together. */
export type MovableFixture = MovablePiece & { keys: string[] };
/** Where a piece goes; what stands against a wall turns with it. */
export interface Place { at: Point; rotation?: number }
/** Furniture, or the `fixtures` when given, of one room being arranged by hand; the page keeps it inside the walls and saves where it is let go. */
export interface Arranging {
  room: string; selected: string; fixtures?: MovableFixture[];
  /** The furniture too, beside the `fixtures`. */
  furniture?: boolean;
  /** Nothing moves: a tap only chooses. */
  locked?: boolean;
  /** A wall touched at this point, on the floor or `up` on the wall itself; true when it was one of the room. */
  wall?(at: Point, up: boolean): boolean;
  /** Where it goes when slid to `at`, undefined to stay where it is. */
  slide(piece: MovablePiece, at: Point): Place | undefined;
  turn(degrees: number): number;
  select(id: string): void;
  drop(id: string, at: Point, rotation: number): void;
}
interface Held { pointer: number; piece: MovablePiece; from: { at: Point; rotation: number }; grab: Point; height: number; turning: boolean; x: number; y: number; moved: boolean }

/** Moves the chosen piece under the finger or the mouse, and turns it by the knob of its ring. */
export class FurnitureArranger {
  private held?: Held;
  private body?: { objects: T.Object3D[]; piece: MovablePiece };
  private ray = new T.Raycaster();
  constructor(private camera: T.PerspectiveCamera, private canvas: HTMLElement, private render: () => void) {}
  get holding() { return !!this.held; }
  /** The mark of the chosen piece at its place, with the ring that turns it. It carries the `objects` drawn for it, or leads the `others` already in the scene. */
  seat(piece: MovablePiece, objects: T.Object3D[], ground: number, color: string, others: T.Object3D[] = []): T.Group {
    // Drawn again under the finger, it stays where the finger has it.
    const now = this.held?.piece.id === piece.id ? this.held.piece : { ...piece }, group = new T.Group(), ring = this.reach(piece);
    const flat = (geometry: T.BufferGeometry, opacity: number, z = 0) => {
      const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: T.DoubleSide }));
      mesh.rotation.x = -Math.PI / 2; mesh.position.set(0, .015, z); mesh.renderOrder = 3; mesh.raycast = () => undefined; return mesh;
    };
    if (objects.length) group.add(...objects);
    group.add(piece.bar ? flat(new T.PlaneGeometry(piece.width, .14), .9) : flat(new T.RingGeometry(ring - .012, ring + .012, 72), .55));
    if (piece.turns !== false) {
      group.add(flat(new T.CircleGeometry(.13, 28), .95, ring), flat(new T.CircleGeometry(.05, 20), 1, ring));
      ((group.children.at(-1) as T.Mesh).material as T.MeshBasicMaterial).color.set('#062033');
    }
    group.position.y = ground;
    this.body = { objects: [group, ...others], piece: now }; this.place();
    return group;
  }
  clear() { this.body = undefined; }
  private reach(piece: MovablePiece) { return Math.hypot(piece.width, piece.depth) / 2 + .16; }
  private place() {
    if (!this.body) return;
    const { objects, piece } = this.body;
    for (const object of objects) { object.position.x = piece.at[0]; object.position.z = piece.at[1]; object.rotation.y = -piece.rotation * Math.PI / 180; }
  }
  private aim(x: number, y: number) {
    const box = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new T.Vector2((x - box.left) / box.width * 2 - 1, -(y - box.top) / box.height * 2 + 1), this.camera);
    return this.ray.ray;
  }
  /** The point of the plan under the finger, `height` metres up. */
  under(x: number, y: number, height: number): Point | undefined {
    const hit = this.aim(x, y).intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -height), new T.Vector3());
    return hit ? [hit.x, hit.z] : undefined;
  }
  /** The knob of the ring, or the piece under (x, y), a little wider for a finger. */
  find(pieces: readonly MovablePiece[], ground: number, x: number, y: number, touch: boolean): { piece: MovablePiece; height: number; turning: boolean } | undefined {
    if (this.body && this.body.piece.turns !== false) {
      const { piece, objects: [mark] } = this.body, box = this.canvas.getBoundingClientRect(), knob = new T.Vector3(0, .015, this.reach(piece)).applyMatrix4(mark!.matrixWorld).project(this.camera);
      if (Math.hypot((knob.x + 1) / 2 * box.width + box.left - x, (1 - knob.y) / 2 * box.height + box.top - y) < (touch ? 26 : 15)) return { piece, height: ground, turning: true };
    }
    const { origin, direction } = this.aim(x, y), margin = touch ? .1 : .02;
    let best: { piece: MovablePiece; height: number; turning: boolean } | undefined, nearest = Infinity;
    for (const piece of pieces) {
      const angle = piece.rotation * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle), foot = ground + piece.elevation;
      const seen = (px: number, py: number, pz: number) => new T.Vector3(px * cos + pz * sin, py, pz * cos - px * sin);
      const ray = new T.Ray(seen(origin.x - piece.at[0], origin.y - foot, origin.z - piece.at[1]), seen(direction.x, direction.y, direction.z));
      const w = piece.width / 2 + margin, d = piece.depth / 2 + margin, hit = ray.intersectBox(new T.Box3(new T.Vector3(-w, 0, -d), new T.Vector3(w, Math.max(.35, piece.height), d)), new T.Vector3());
      const far = hit?.distanceTo(ray.origin) ?? Infinity;
      if (far < nearest) { nearest = far; best = { piece, height: foot + hit!.y, turning: false }; }
    }
    return best;
  }
  /** Takes what is under the finger; false leaves the gesture to the house. */
  down(e: PointerEvent, arranging: Arranging, pieces: readonly MovablePiece[], ground: number): boolean {
    if (this.held) return true;
    const found = e.button === 0 ? this.find(pieces, ground, e.clientX, e.clientY, e.pointerType !== 'mouse') : undefined, grab = found && this.under(e.clientX, e.clientY, found.height);
    if (!found || !grab) return false;
    const piece = { ...found.piece };
    this.held = { pointer: e.pointerId, piece, from: { at: piece.at, rotation: piece.rotation }, grab, height: found.height, turning: found.turning, x: e.clientX, y: e.clientY, moved: false };
    if (this.body?.piece.id === piece.id) this.body.piece = piece;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* A pointer already gone. */ }
    if (arranging.selected !== piece.id) arranging.select(piece.id);
    return true;
  }
  move(e: PointerEvent, arranging: Arranging) {
    const held = this.held;
    if (!held || held.pointer !== e.pointerId || (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) <= 5)) return;
    const point = this.under(e.clientX, e.clientY, held.height);
    if (!point) return;
    held.moved = true;
    const { piece, from, grab } = held;
    if (held.turning) {
      const rotation = arranging.turn(Math.atan2(from.at[0] - point[0], point[1] - from.at[1]) * 180 / Math.PI);
      if (rotation === piece.rotation) return;
      const place = arranging.slide({ ...piece, rotation }, from.at);
      if (!place) return;
      Object.assign(piece, { rotation }, place);
    } else Object.assign(piece, arranging.slide(piece, [from.at[0] + point[0] - grab[0], from.at[1] + point[1] - grab[1]]));
    this.place(); this.render();
  }
  /** Lets go; a gesture taken away by the system puts the piece back. */
  up(e: PointerEvent, arranging?: Arranging) {
    const held = this.held;
    if (!held || held.pointer !== e.pointerId) return;
    this.held = undefined;
    if (e.type === 'pointercancel' || !arranging) { Object.assign(held.piece, held.from); this.place(); this.render(); return; }
    const { piece, from } = held;
    if (held.moved && (piece.at[0] !== from.at[0] || piece.at[1] !== from.at[1] || piece.rotation !== from.rotation)) arranging.drop(piece.id, piece.at, piece.rotation);
  }
}
