/** Refait les plans d'exemple : `node mcp/exemples/generer.mjs`. Le DWG demande AutoCAD ou AutoCAD LT ; sans lui, l'ancien est gardé. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import { meubles, mursPerces, ouvertures, pieces } from './maison.mjs';

const ici = dirname(fileURLToPath(import.meta.url)), n = v => String(Math.round(v * 1e4) / 1e4), m2 = p => `${(p.l * p.h).toFixed(1).replace('.', ',')} m²`;
const rect = (x, y, l, h) => [[x, y], [x + l, y], [x + l, y + h], [x, y + h]];
/** Traits d'une ouverture : vitrage pour une fenêtre, battant et arc pour une porte. */
function traitsOuverture(o) {
  const long = o.l > o.h, [L, E] = long ? [o.l, o.h] : [o.h, o.l], at = (u, v) => long ? [o.x + u, o.y + v] : [o.x + v, o.y + u];
  if (o.type !== 'door') return [[at(0, 0), at(L, 0)], [at(0, E / 2), at(L, E / 2)], [at(0, E), at(L, E)]];
  return [[at(0, 0), at(0, -L)], Array.from({ length: 13 }, (_, i) => at(Math.sin(i / 12 * Math.PI / 2) * L, -Math.cos(i / 12 * Math.PI / 2) * L))];
}

// ——— DXF (R12, en mètres ; y vers le haut)
{
  const out = [], put = (...pairs) => { for (let i = 0; i < pairs.length; i += 2) out.push(String(pairs[i]), String(pairs[i + 1])); }, H = 8.3, ascii = t => [...t].map(c => c.charCodeAt(0) < 128 ? c : `\\U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`).join('');
  const poly = (layer, points, closed) => { put(0, 'POLYLINE', 8, layer, 66, 1, 70, closed ? 1 : 0, 10, 0, 20, 0, 30, 0); for (const [x, y] of points) put(0, 'VERTEX', 8, layer, 10, n(x), 20, n(y), 30, 0); put(0, 'SEQEND', 8, layer); };
  const calques = ['MURS', 'PORTES', 'FENETRES', 'MOBILIER', 'TEXTES', 'COTES'], blocs = new Map();
  for (const m of meubles) blocs.set(m.bloc, () => { poly('0', rect(-m.l / 2, -m.p / 2, m.l, m.p), true); poly('0', [[-m.l / 2, m.p / 2 - .12], [m.l / 2, m.p / 2 - .12]], false); });
  for (const o of ouvertures) { const L = Math.max(o.l, o.h), E = Math.min(o.l, o.h), nom = `${{ door: 'PORTE', window: 'FENETRE', french_window: 'BAIE_COULISSANTE' }[o.type]}_${Math.round(L * 100)}_${Math.round(E * 100)}`; o.bloc = nom; blocs.set(nom, () => { for (const t of traitsOuverture({ ...o, x: -L / 2, y: -E / 2, l: L, h: E })) poly('0', t, false); }); }
  put(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$INSUNITS', 70, 6, 0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LAYER', 70, calques.length);
  calques.forEach((c, i) => put(0, 'LAYER', 2, c, 70, 0, 62, i + 1, 6, 'CONTINUOUS')); put(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'BLOCKS');
  for (const [nom, draw] of blocs) { put(0, 'BLOCK', 8, '0', 2, nom, 70, 0, 10, 0, 20, 0, 30, 0, 3, nom); draw(); put(0, 'ENDBLK', 8, '0'); }
  put(0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  for (const [x, y, l, h] of mursPerces()) poly('MURS', rect(x, H - y - h, l, h), true);
  for (const o of ouvertures) put(0, 'INSERT', 8, o.type === 'door' ? 'PORTES' : 'FENETRES', 2, o.bloc, 10, n(o.x + o.l / 2), 20, n(H - o.y - o.h / 2), 30, 0, 50, o.l > o.h ? 0 : 90);
  for (const m of meubles) put(0, 'INSERT', 8, 'MOBILIER', 2, m.bloc, 10, n(m.x), 20, n(H - m.y), 30, 0, 50, (360 - m.r) % 360);
  for (const p of pieces) { put(0, 'TEXT', 8, 'TEXTES', 10, n(p.x + .3), 20, n(H - p.y - p.h * .62), 30, 0, 40, .2, 1, ascii(p.nom)); put(0, 'TEXT', 8, 'TEXTES', 10, n(p.x + .3), 20, n(H - p.y - p.h * .62 - .3), 30, 0, 40, .15, 1, ascii(m2(p))); }
  poly('COTES', [[-.3, H + .8], [10.3, H + .8]], false); put(0, 'TEXT', 8, 'COTES', 10, 5, 20, n(H + .9), 30, 0, 40, .2, 1, '10.60');
  put(0, 'ENDSEC', 0, 'EOF'); writeFileSync(join(ici, 'maison.dxf'), out.join('\r\n') + '\r\n');
}
// ——— DWG, à partir du DXF
{
  const racine = join(process.env.ProgramFiles ?? '', 'Autodesk'), acad = existsSync(racine) && readdirSync(racine).filter(d => /autocad/i.test(d)).map(d => join(racine, d, 'accoreconsole.exe')).find(existsSync);
  if (acad) {
    const dir = mkdtempSync(join(tmpdir(), 'mp-exemple-')), scr = join(dir, 'a.scr'), dwg = join(dir, 'maison.dwg'), p = f => f.replaceAll('\\', '/');
    copyFileSync(join(ici, 'maison.dxf'), join(dir, 'maison.dxf'));
    writeFileSync(scr, `_.DXFIN\r\n"${p(join(dir, 'maison.dxf'))}"\r\n_.INSUNITS\r\n6\r\n_.SAVEAS\r\n2018\r\n"${p(dwg)}"\r\n_.QUIT\r\n_Y\r\n`);
    try { execFileSync(acad, ['/s', scr], { cwd: dir, timeout: 60_000, windowsHide: true, stdio: ['ignore', 'ignore', 'ignore'] }); } catch { /* jugé sur le fichier produit */ }
    if (existsSync(dwg)) copyFileSync(dwg, join(ici, 'maison.dwg')); else console.error('DWG non produit'); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}
// ——— PDF vectoriel au 1:50, sur une page A3
{
  const k = 72 / .0254 / 50, W = 1190.55, Ht = 841.89, X = v => n(120 + (v + .3) * k), Y = v => n(Ht - 130 - (v + .3) * k), line = (pts, end) => `${pts.map(([x, y], i) => `${X(x)} ${Y(y)} ${i ? 'l' : 'm'}`).join(' ')} ${end}`, c = [];
  c.push('0 g', ...mursPerces().map(m => line(rect(...m), 'h f')), '0.25 w 0.35 G', ...ouvertures.flatMap(traitsOuverture).map(t => line(t, 'S')));
  for (const m of meubles) { const a = m.r * Math.PI / 180, at = ([x, y]) => [m.x + x * Math.cos(a) - y * Math.sin(a), m.y + x * Math.sin(a) + y * Math.cos(a)]; c.push(line(rect(-m.l / 2, -m.p / 2, m.l, m.p).map(at), 'h S'), line([[-m.l / 2, .12 - m.p / 2], [m.l / 2, .12 - m.p / 2]].map(at), 'S')); }
  const text = (t, x, y, size) => c.push(`BT /F1 ${size} Tf ${x} ${y} Td (${t.replace(/[()\\]/g, '\\$&')}) Tj ET`);
  c.push('0 g'); for (const p of pieces) { text(p.nom, X(p.x + .3), Y(p.y + p.h * .62), 11); text(m2(p), X(p.x + .3), Y(p.y + p.h * .62 + .3), 8); }
  text('Maison d\'exemple - Échelle 1:50', 120, 60, 14); c.push(line([[-.3, -1], [10.3, -1]], 'S')); text('10,60', X(4.8), Y(-1.1), 9);
  const stream = c.join('\n'), objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${Ht}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`, `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  let pdf = '%PDF-1.4\n'; const at = objects.map((o, i) => { const start = Buffer.byteLength(pdf, 'latin1'); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return start; }), xref = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map(a => `${String(a).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  writeFileSync(join(ici, 'maison.pdf'), Buffer.from(pdf, 'latin1'));
}
// ——— Images : nette en PNG, grisée et salie comme un scan en JPEG
{
  const dessin = (k, scan) => {
    const canvas = createCanvas(Math.round(12.6 * k), Math.round(11 * k)), ctx = canvas.getContext('2d'), X = v => (v + 1.3) * k, Y = v => (v + 1.8) * k;
    ctx.fillStyle = scan ? '#ece7dc' : '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = scan ? '#3a3835' : '#000'; ctx.strokeStyle = scan ? '#6b6761' : '#333';
    for (const [x, y, l, h] of mursPerces()) ctx.fillRect(X(x), Y(y), l * k, h * k);
    const line = (pts, close) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); if (close) ctx.closePath(); ctx.stroke(); };
    ctx.lineWidth = 1.4; for (const t of ouvertures.flatMap(traitsOuverture)) line(t);
    for (const m of meubles) { const a = m.r * Math.PI / 180; line(rect(-m.l / 2, -m.p / 2, m.l, m.p).map(([x, y]) => [m.x + x * Math.cos(a) - y * Math.sin(a), m.y + x * Math.sin(a) + y * Math.cos(a)]), true); }
    for (const p of pieces) { ctx.font = `${.22 * k}px sans-serif`; ctx.fillText(p.nom, X(p.x + .3), Y(p.y + p.h * .62)); ctx.font = `${.16 * k}px sans-serif`; ctx.fillText(m2(p), X(p.x + .3), Y(p.y + p.h * .62 + .3)); }
    line([[-.3, -1], [10.3, -1]]); for (const x of [-.3, 10.3]) line([[x, -1.15], [x, -.85]]); ctx.font = `${.22 * k}px sans-serif`; ctx.fillText('10,60', X(4.7), Y(-1.12));
    if (scan) { const d = ctx.getImageData(0, 0, canvas.width, canvas.height); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 48271) % 2147483647; const noise = s % 37 - 18; for (let j = 0; j < 3; j++) d.data[i + j] += noise; } ctx.putImageData(d, 0, 0); }
    return canvas;
  };
  writeFileSync(join(ici, 'maison.png'), dessin(100).toBuffer('image/png')); writeFileSync(join(ici, 'maison.jpg'), dessin(80, true).toBuffer('image/jpeg', 70));
}
