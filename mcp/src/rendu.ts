import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';
import { furnitureParts } from '../../shared/furniture';
import { alignRooms, FURNITURE_SIZES, furnitureCorners, openingPlacement, roomArea, roomOutline, wallSegments, type FurnitureKind, type Point, type SpatialFloor } from '../../shared/spatial';
import { arrondi } from './erreurs';

const TEINTES = ['#5b8fb9', '#7aa88f', '#b39a6b', '#8d83b5', '#6fa3a8', '#b0848c'];
const MEUBLES: Record<FurnitureKind, string> = { bed: 'lit', sofa: 'canapé', armchair: 'fauteuil', chair: 'chaise', table: 'table', round_table: 'table ronde', coffee_table: 'table basse', desk: 'bureau', wardrobe: 'armoire', shelf: 'étagère', worktop: 'plan de travail', sink: 'évier', hob: 'cuisson', fridge: 'frigo', toilet: 'WC', basin: 'lavabo', shower: 'douche', bath: 'baignoire', fireplace: 'cheminée', stairs: 'escalier', plant: 'plante', other: 'meuble' };
const NOMS = { door: '#d08a3c', window: '#2f7fc2', french_window: '#2b9c8f' };
/** Bornes d'un niveau, en mètres. */
function bornes(floors: SpatialFloor[]) {
  const points = floors.flatMap(f => f.rooms.flatMap(r => roomOutline(r))), xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  return points.length ? { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } : { x0: 0, y0: 0, x1: 1, y1: 1 };
}
/** Les pièces, ouvertures et meubles d'un niveau, avec `at` : mètres → pixels. Sert à l'aperçu et au calque posé sur le plan source. */
export function dessinerNiveau(ctx: SKRSContext2D, floor: SpatialFloor, at: (p: Point) => Point, parMetre: number, options: { fond?: number; doutes?: ReadonlySet<string>; cotes?: boolean } = {}) {
  const chemin = (points: Point[]) => { ctx.beginPath(); points.forEach((p, i) => { const [x, y] = at(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); };
  floor.rooms.forEach((room, i) => {
    chemin(roomOutline(room)); ctx.closePath(); ctx.globalAlpha = options.fond ?? .2; ctx.fillStyle = TEINTES[i % TEINTES.length]!; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#1f3447'; ctx.lineWidth = 2; ctx.stroke();
  });
  for (const room of floor.rooms) {
    for (const item of room.furniture ?? []) {
      const corners = furnitureCorners(item); chemin(corners); ctx.closePath(); ctx.strokeStyle = '#5d6b78'; ctx.lineWidth = 1; ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fill(); ctx.stroke();
      // Le dos du meuble en trait épais.
      chemin(corners.slice(0, 2)); ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#46535f'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; const [x, y] = at(item.at); ctx.fillText((item.name ?? MEUBLES[item.kind]).slice(0, 18), x, y + 3);
    }
    for (const opening of room.openings ?? []) {
      const p = openingPlacement(room, opening); if (!p) continue;
      const end = (s: number): Point => [p.center[0] + p.tangent[0] * p.width / 2 * s, p.center[1] + p.tangent[1] * p.width / 2 * s];
      chemin([end(-1), end(1)]); ctx.strokeStyle = NOMS[opening.kind]; ctx.lineWidth = 6; ctx.stroke();
      if (options.doutes?.has(`${room.id}/${opening.id}`)) { const [x, y] = at([p.center[0] + p.inward[0] * .3, p.center[1] + p.inward[1] * .3]); ctx.fillStyle = '#c2410c'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', x, y + 5); }
    }
    for (const item of [...room.media ?? [], ...room.laundry ?? []]) { const [x, y] = at(item.at); ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fillStyle = '#6d28d9'; ctx.fill(); }
  }
  ctx.textAlign = 'center';
  for (const room of floor.rooms) {
    const [cx, cy] = at(milieu(roomOutline(room))), doute = options.doutes?.has(room.id);
    const size = Math.max(10, Math.min(17, parMetre * .3)); ctx.font = `600 ${size}px sans-serif`;
    const nom = `${room.name}${doute ? ' ?' : ''}`, w = ctx.measureText(nom).width; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(cx - w / 2 - 4, cy - size, w + 8, size * 2.1);
    ctx.fillStyle = doute ? '#c2410c' : '#14212d'; ctx.fillText(nom, cx, cy); ctx.font = `${size * .8}px sans-serif`; ctx.fillStyle = '#425466'; ctx.fillText(`${arrondi(roomArea(room), 1)} m²`, cx, cy + size * .9);
  }
}
function milieu(ring: Point[]): Point {
  let a = 0, x = 0, y = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]!, c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; });
  return a ? [x / 3 / a, y / 3 / a] : ring[0]!;
}
export function apercuPlan(floor: SpatialFloor, doutes: ReadonlySet<string>, largeur = 1200) {
  const b = bornes([floor]), w = b.x1 - b.x0, h = b.y1 - b.y0, bord = 50, k = (largeur - 2 * bord) / Math.max(w, h), canvas = createCanvas(Math.round(Math.max(w * k + 2 * bord, 420)), Math.round(h * k + 2 * bord + 50)), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fbfcfd'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  dessinerNiveau(ctx, floor, p => [bord + (p[0] - b.x0) * k, bord + 24 + (p[1] - b.y0) * k], k, { doutes });
  ctx.textAlign = 'left'; ctx.fillStyle = '#14212d'; ctx.font = '600 18px sans-serif'; ctx.fillText(`${floor.name} — ${arrondi(w, 1)} × ${arrondi(h, 1)} m`, 16, 26);
  ctx.font = '12px sans-serif'; let x = 16; const y = canvas.height - 14;
  for (const [text, colour] of [['porte', NOMS.door], ['fenêtre', NOMS.window], ['porte-fenêtre', NOMS.french_window]] as const) { ctx.fillStyle = colour; ctx.fillRect(x, y - 9, 16, 6); ctx.fillStyle = '#425466'; ctx.fillText(text, x + 21, y); x += ctx.measureText(text).width + 42; }
  ctx.fillStyle = '#14212d'; ctx.fillRect(x, y - 6, k, 3); ctx.fillText('1 m', x + k + 6, y); x += k + 40; ctx.fillStyle = '#c2410c'; if ([floor.id, ...floor.rooms.flatMap(r => [r.id, ...(r.openings ?? []).map(o => `${r.id}/${o.id}`)])].some(id => doutes.has(id))) ctx.fillText('? à confirmer', x, y);
  return canvas;
}
interface Face { points: [number, number, number][]; fill: string; stroke: string; profondeur: number }
/** Vue en volume, sans carte graphique : les faces sont peintes de la plus lointaine à la plus proche. */
export function apercu3d(floors: SpatialFloor[], largeur = 1300) {
  const faces: Face[] = [], b = bornes(floors), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, tour = -.62, penche = .62, cos = Math.cos(tour), sin = Math.sin(tour);
  const tourne = (x: number, y: number) => [(x - cx) * cos - (y - cy) * sin, (x - cx) * sin + (y - cy) * cos] as const;
  const add = (points: [number, number, number][], fill: string, stroke: string, avance = 0) => faces.push({ points, fill, stroke, profondeur: points.reduce((s, p) => s + tourne(p[0], p[1])[1] * Math.cos(penche) + p[2] * Math.sin(penche), 0) / points.length + avance });
  const ordre = [...floors].sort((p, q) => p.elevation - q.elevation), etage = Math.max(...floors.map(f => f.height), 2.5) + (floors.length > 1 ? Math.hypot(b.x1 - b.x0, b.y1 - b.y0) * .3 : 0);
  ordre.forEach((floor, level) => {
    const z = level * etage, rooms = alignRooms(floor.rooms), haut = Math.min(floor.height, 2.6);
    floor.rooms.forEach((_, i) => add(roomOutline(rooms[i]!).map(p => [p[0], p[1], z]), `${TEINTES[i % TEINTES.length]}55`, '#9ec7e8', -1000 + level * 1e5));
    const devant = level * 1e5;
    for (const wall of wallSegments(rooms)) { const line = wall.path ?? [wall.a, wall.b]; line.slice(1).forEach((q, i) => { const p = line[i]!; add([[p[0], p[1], z], [q[0], q[1], z], [q[0], q[1], z + haut], [p[0], p[1], z + haut]], 'rgba(150,196,230,.10)', 'rgba(190,222,245,.75)', devant); }); }
    rooms.forEach((room, i) => {
      const source = floor.rooms[i]!;
      for (const opening of source.openings ?? []) {
        const p = openingPlacement(source, opening); if (!p) continue;
        const q = (s: number, up: number): [number, number, number] => [p.center[0] + p.tangent[0] * p.width / 2 * s, p.center[1] + p.tangent[1] * p.width / 2 * s, z + up], top = Math.min(haut, p.sill + p.height);
        add([q(-1, p.sill), q(1, p.sill), q(1, top), q(-1, top)], opening.kind === 'door' ? 'rgba(224,160,88,.45)' : 'rgba(110,200,255,.45)', opening.kind === 'door' ? '#e7b67a' : '#a5dcff', devant + .02);
      }
      for (const item of source.furniture ?? []) {
        const usual = FURNITURE_SIZES[item.kind], angle = (item.rotation ?? 0) * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle), foot = z + (item.elevation ?? 0);
        for (const part of furnitureParts({ kind: item.kind, width: item.width ?? usual.width, depth: item.depth ?? usual.depth, height: item.height ?? usual.height })) {
          const ring = part.points.map(([x, y]): Point => [item.at[0] + x * c - y * s, item.at[1] + x * s + y * c]);
          add(ring.map(p => [p[0], p[1], foot + part.to]), '#cfdae4', '#51677a', devant);
          ring.forEach((p, n) => { const r = ring[(n + 1) % ring.length]!; add([[p[0], p[1], foot + part.from], [r[0], r[1], foot + part.from], [r[0], r[1], foot + part.to], [p[0], p[1], foot + part.to]], '#9fb2c3', '#647a8d', devant); });
        }
      }
      void room;
    });
  });
  const pose = ([x, y, z]: [number, number, number]): Point => { const [u, v] = tourne(x, y); return [u, v * Math.sin(penche) - z * Math.cos(penche)]; };
  const all = faces.flatMap(f => f.points.map(pose)), u0 = Math.min(...all.map(p => p[0])), u1 = Math.max(...all.map(p => p[0])), v0 = Math.min(...all.map(p => p[1])), v1 = Math.max(...all.map(p => p[1])), bord = 50;
  const k = Math.min((largeur - 2 * bord) / (u1 - u0), 1500 / (v1 - v0)), canvas = createCanvas(Math.round((u1 - u0) * k + 2 * bord), Math.round((v1 - v0) * k + 2 * bord)), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d1b29'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.lineJoin = 'round';
  for (const face of faces.sort((p, q) => p.profondeur - q.profondeur)) {
    ctx.beginPath(); face.points.forEach((p, i) => { const [u, v] = pose(p), x = bord + (u - u0) * k, y = bord + (v - v0) * k; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath();
    ctx.fillStyle = face.fill; ctx.fill(); ctx.strokeStyle = face.stroke; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.textAlign = 'center'; ctx.shadowColor = '#0d1b29'; ctx.shadowBlur = 5;
  ordre.forEach((floor, level) => { for (const room of floor.rooms) { const c = milieu(roomOutline(room)), [u, v] = pose([c[0], c[1], level * etage]); ctx.font = '600 14px sans-serif'; ctx.fillStyle = '#f2f7fb'; ctx.fillText(room.name, bord + (u - u0) * k, bord + (v - v0) * k); } });
  return canvas;
}
