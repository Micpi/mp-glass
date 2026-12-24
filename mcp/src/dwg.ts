import { execFile, spawn } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Refus } from './erreurs';

/**
 * DWG est le format fermé d'Autodesk : il est converti en DXF par un programme installé sur l'ordinateur, jamais par un
 * service en ligne. Aucun n'est livré avec cet outil : AutoCAD et ODA File Converter ne sont pas redistribuables, et
 * LibreDWG est sous GPL alors que MP Nexus est sous licence MIT.
 */
export interface Convertisseur { nom: string; programme: string; convertir(dossier: string, delai: number): Promise<void> }
const existe = (path: string) => stat(path).then(s => s.isFile(), () => false);
/** Lance un programme sans fenêtre, entrée fermée ; tué au bout de `delai`. Sa sortie n'est gardée que pour expliquer un échec. */
function lancer(programme: string, args: string[], cwd: string, delai: number) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(programme, args, { cwd, windowsHide: true, stdio: ['ignore', 'ignore', 'ignore'] });
    const timer = setTimeout(() => {
      // Le programme peut avoir lancé des enfants : sous Windows, tout l'arbre est arrêté.
      if (process.platform === 'win32' && child.pid) execFile('taskkill', ['/pid', String(child.pid), '/t', '/f'], () => undefined);
      else child.kill('SIGKILL');
      reject(new Refus('La conversion du DWG a dépassé le délai. Enregistrez le dessin en DXF depuis votre logiciel de dessin, puis ouvrez le DXF.'));
    }, delai);
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.on('exit', () => { clearTimeout(timer); resolve(); });
  });
}
async function sousDossiers(root: string | undefined) {
  if (!root) return [];
  return (await readdir(root, { withFileTypes: true }).catch(() => [])).filter(d => d.isDirectory()).map(d => join(root, d.name)).sort().reverse();
}
/** Les convertisseurs trouvés, le préféré d'abord. Noms courts sans espace dans le dossier de travail : plan.dwg → sortie/plan.dxf. */
export async function convertisseurs(env: NodeJS.ProcessEnv = process.env): Promise<Convertisseur[]> {
  const found: Convertisseur[] = [], programmes = [env.ProgramFiles, env['ProgramFiles(x86)'], env.ProgramW6432].filter((v, i, all): v is string => !!v && all.indexOf(v) === i);
  for (const root of programmes) for (const folder of await sousDossiers(join(root, 'Autodesk'))) {
    const programme = join(folder, 'accoreconsole.exe');
    if (/autocad/i.test(folder) && await existe(programme)) found.push({
      nom: folder.split(/[\\/]/).at(-1)!, programme,
      async convertir(dossier, delai) {
        await writeFile(join(dossier, 'convertir.scr'), `_.DXFOUT\r\n"${join(dossier, 'sortie', 'plan.dxf').replaceAll('\\', '/')}"\r\n16\r\n_.QUIT\r\n_Y\r\n`);
        // /isolate : un profil à part, les réglages d'AutoCAD de la personne ne sont ni lus ni modifiés.
        await lancer(programme, ['/i', join(dossier, 'plan.dwg'), '/s', join(dossier, 'convertir.scr'), '/isolate', 'mpnexus', join(dossier, 'profil')], dossier, delai);
      },
    });
  }
  for (const root of programmes) for (const folder of [...await sousDossiers(join(root, 'ODA'))]) {
    const programme = join(folder, 'ODAFileConverter.exe');
    if (await existe(programme)) found.push({
      nom: 'ODA File Converter', programme,
      convertir: (dossier, delai) => lancer(programme, [join(dossier, 'entree'), join(dossier, 'sortie'), 'ACAD2018', 'DXF', '0', '1', 'plan.dwg'], dossier, delai),
    });
  }
  const libre = env.MP_NEXUS_DWG2DXF;
  if (libre && await existe(libre)) found.push({ nom: 'LibreDWG (dwg2dxf)', programme: libre, convertir: (dossier, delai) => lancer(libre, ['-y', '-o', join(dossier, 'sortie', 'plan.dxf'), join(dossier, 'plan.dwg')], dossier, delai) });
  return found;
}
export const AIDE_DWG = 'Aucun convertisseur DWG n’est installé sur cet ordinateur. Trois solutions : enregistrer le dessin en DXF depuis le logiciel de dessin (le plus simple, rien à installer) ; installer ODA File Converter, gratuit, depuis opendesign.com ; ou installer AutoCAD ou AutoCAD LT.';
export async function dwgVersDxf(fichier: string, options: { delai?: number; liste?: Convertisseur[] } = {}): Promise<{ dxf: Buffer; convertisseur: string }> {
  const liste = options.liste ?? await convertisseurs();
  if (!liste.length) throw new Refus(AIDE_DWG);
  const echecs: string[] = [];
  for (const convertisseur of liste) {
    const dossier = await mkdtemp(join(tmpdir(), 'mp-nexus-dwg-'));
    try {
      await Promise.all(['entree', 'sortie', 'profil'].map(name => mkdir(join(dossier, name))));
      // Une copie : le dessin d'origine n'est jamais ouvert par le convertisseur.
      await copyFile(fichier, join(dossier, 'plan.dwg')); await copyFile(fichier, join(dossier, 'entree', 'plan.dwg'));
      await convertisseur.convertir(dossier, options.delai ?? 90_000);
      const dxf = await readFile(join(dossier, 'sortie', 'plan.dxf')).catch(() => undefined);
      if (dxf?.length) return { dxf, convertisseur: convertisseur.nom };
      echecs.push(`${convertisseur.nom} : aucun fichier produit`);
    } catch (error) { echecs.push(`${convertisseur.nom} : ${(error as Error).message}`); }
    finally { await rm(dossier, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => undefined); }
  }
  throw new Refus(`Le DWG n’a pas pu être converti (${echecs.join(' ; ')}). Enregistrez-le en DXF depuis votre logiciel de dessin, puis ouvrez le DXF.`);
}
