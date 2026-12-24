/**
 * Construit le serveur en un dossier autonome, puis l'extension `.mcpb` que Claude Desktop installe d'un double-clic :
 * `node mcp/construire.mjs` (dossier seul) ou `node mcp/construire.mjs --mcpb`.
 */
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..'), sortie = join(racine, 'mcp', 'dist'), { version } = JSON.parse(await readFile(join(racine, 'package.json'), 'utf8'));
await rm(sortie, { recursive: true, force: true }); await mkdir(sortie, { recursive: true });
await build({
  entryPoints: [join(racine, 'mcp', 'src', 'serveur.ts')], outfile: join(sortie, 'serveur.mjs'), bundle: true, platform: 'node', format: 'esm', target: 'node20', minify: true, legalComments: 'none',
  external: ['@napi-rs/canvas', 'pdfjs-dist', 'pdfjs-dist/*'], define: { __MP_VERSION__: JSON.stringify(version) }, banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" }, logLevel: 'warning',
});
// Ce qui ne se regroupe pas : le dessin d'images (code natif par système) et le lecteur PDF avec ses polices.
const modules = join(sortie, 'node_modules'), vient = join(racine, 'node_modules');
await cp(join(vient, '@napi-rs', 'canvas'), join(modules, '@napi-rs', 'canvas'), { recursive: true });
const plateforme = `canvas-${process.platform}-${process.arch}${process.platform === 'win32' ? '-msvc' : process.platform === 'linux' ? '-gnu' : ''}`;
await cp(join(vient, '@napi-rs', plateforme), join(modules, '@napi-rs', plateforme), { recursive: true });
for (const part of ['package.json', 'LICENSE', 'legacy/build/pdf.mjs', 'legacy/build/pdf.worker.mjs', 'cmaps', 'standard_fonts', 'wasm']) await cp(join(vient, 'pdfjs-dist', part), join(modules, 'pdfjs-dist', part), { recursive: true });
const manifest = JSON.parse(await readFile(join(racine, 'mcp', 'manifest.json'), 'utf8'));
await writeFile(join(sortie, 'manifest.json'), `${JSON.stringify({ ...manifest, version, compatibility: { ...manifest.compatibility, platforms: [process.platform] } }, null, 2)}\n`);
await cp(join(racine, 'docs', 'PLAN_3D_MCP.md'), join(sortie, 'LISEZMOI.md')); await cp(join(racine, 'LICENSE'), join(sortie, 'LICENSE'));
if (process.argv.includes('--mcpb')) {
  const fichier = join(racine, 'mcp', `mp-nexus-plan-3d-${process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'mac' : process.platform}.mcpb`);
  await rm(fichier, { force: true });
  // Une archive ZIP ordinaire : tar.exe de Windows 10 et 11 sait l'écrire, zip partout ailleurs.
  if (process.platform === 'win32') { execFileSync(join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-a', '-c', '-f', `${fichier}.zip`, '*'], { cwd: sortie, shell: false }); await cp(`${fichier}.zip`, fichier); await rm(`${fichier}.zip`); }
  else execFileSync('zip', ['-q', '-r', fichier, '.'], { cwd: sortie });
  console.log(`${fichier} — ${((await stat(fichier)).size / 1e6).toFixed(1)} Mo`);
} else console.log(sortie);
