import { readdir, readFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { join } from 'node:path';
import WebSocket from 'ws';
import type { HAArea, HADevice, HAEntity, HAFloor, HAState } from '../../shared/models';
import type { Extra } from '../../shared/extras';
import type { SpatialPlan } from '../../shared/spatial';
import { dossierDonnees, ecrire, simple } from './brouillon';
import { Refus } from './erreurs';

/** Une installation Home Assistant, telle que la personne l'a réglée. Le jeton ne sort jamais de ce module. */
export interface Maison { nom: string; adresse: string; jeton: string }
export type Projet = Record<string, unknown> & { spatial?: SpatialPlan };
export interface Fiche { revision: number; project: Projet; version: string; deployed?: boolean }
export const fichierMaisons = () => join(dossierDonnees(), 'maisons.json');

export function adresseValide(value: string) {
  let url: URL; try { url = new URL(/^https?:\/\//i.test(value.trim()) ? value.trim() : `http://${value.trim()}`); } catch { throw new Refus('Adresse de Home Assistant illisible. Exemple : http://homeassistant.local:8123'); }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) throw new Refus('L’adresse de Home Assistant doit commencer par http:// ou https://, sans identifiant.');
  const host = url.hostname.replace(/^\[|\]$/g, ''), prive = isIP(host) === 4 ? /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(host) : isIP(host) === 6 ? /^(::1$|f[cd]|fe80)/i.test(host) : !host.includes('.') || /\.(local|lan|home|internal|localhost|home\.arpa)$/i.test(host);
  // En clair sur Internet, le jeton serait lisible par tous les intermédiaires.
  if (url.protocol === 'http:' && !prive) throw new Refus('Cette adresse passe par Internet sans chiffrement : utilisez https:// pour protéger le jeton.');
  return url.origin;
}
export async function maisons(env: NodeJS.ProcessEnv = process.env): Promise<Maison[]> {
  const found: Maison[] = [];
  if (env.MP_NEXUS_ADRESSE?.trim() && env.MP_NEXUS_JETON?.trim()) found.push({ nom: env.MP_NEXUS_NOM?.trim() || 'Maison', adresse: env.MP_NEXUS_ADRESSE, jeton: env.MP_NEXUS_JETON.trim() });
  const text = await readFile(fichierMaisons(), 'utf8').catch(() => undefined);
  if (text) {
    let value: { maisons?: Partial<Maison>[] }; try { value = JSON.parse(text.replace(/^\uFEFF/, '')) as typeof value; } catch { throw new Refus(`Le fichier ${fichierMaisons()} n’est pas un JSON valide.`); }
    for (const m of value.maisons ?? []) if (m.nom && m.adresse && m.jeton && !found.some(f => simple(f.nom) === simple(m.nom!))) found.push({ nom: m.nom, adresse: m.adresse, jeton: m.jeton });
  }
  return found;
}
export async function maison(nom?: string): Promise<Maison> {
  const all = await maisons();
  if (!all.length) throw new Refus('Aucune maison n’est configurée. L’adresse et le jeton se saisissent dans les réglages de l’extension, ou avec la commande « configurer » (voir la notice). Ne les écrivez jamais dans la conversation.');
  if (!nom) { if (all.length === 1) return all[0]!; throw new Refus(`Précisez la maison : ${all.map(m => m.nom).join(', ')}.`); }
  const found = all.find(m => simple(m.nom) === simple(nom)); if (!found) throw new Refus(`Maison inconnue : ${nom}. Maisons configurées : ${all.map(m => m.nom).join(', ')}.`);
  return found;
}
export async function ajouterMaison(value: Maison) {
  const text = await readFile(fichierMaisons(), 'utf8').catch(() => '{"maisons":[]}'), file = JSON.parse(text.replace(/^\uFEFF/, '')) as { maisons?: Maison[] };
  await ecrire(fichierMaisons(), `${JSON.stringify({ ...file, maisons: [...(file.maisons ?? []).filter(m => simple(m.nom) !== simple(value.nom)), value] }, null, 2)}\n`);
}
const ERREURS: Record<string, string> = {
  not_loaded: 'MP Nexus est installé mais pas démarré dans Home Assistant.', unknown_command: 'MP Nexus n’est pas installé sur cette maison (intégration mp_glass absente).', unauthorized: 'Le jeton n’appartient pas à un administrateur de Home Assistant.',
  conflict: 'Le projet a été modifié dans Home Assistant entre-temps : rien n’a été enregistré. Relancez la préparation.', invalid_project: 'Home Assistant a refusé ce projet : rien n’a été enregistré.',
  unknown_proposal: 'Cette proposition n’existe plus dans la maison.', already_decided: 'Cette proposition a déjà été acceptée ou refusée dans le Studio.', nothing_changed: 'Rien ne changerait dans la maison : aucune proposition n’a été envoyée.', no_title: 'Donnez un titre à la proposition.', too_many_proposals: 'Trop de propositions attendent déjà dans le Studio : la personne doit d’abord décider, ou retirez-en une.',
};
export interface Proposition { id: string; title: string; message?: string; author: string; created: number; decided?: number; status: string; note?: string }
export class Liaison {
  private suivant = 1; private attente = new Map<number, { resolve(v: unknown): void; reject(e: Error): void }>();
  private constructor(private socket: WebSocket, private origine: string, private jeton: string) {
    socket.on('message', data => {
      const m = JSON.parse(String(data)) as { id?: number; type: string; success?: boolean; result?: unknown; error?: { code: string; message: string } }, wait = this.attente.get(m.id ?? -1);
      if (!wait || m.type !== 'result') return;
      this.attente.delete(m.id!); if (m.success) wait.resolve(m.result); else wait.reject(new Refus(ERREURS[m.error?.code ?? ''] ?? this.propre(`Home Assistant a répondu : ${m.error?.message ?? 'erreur inconnue'}`)));
    });
    const fin = () => { for (const w of this.attente.values()) w.reject(new Refus('La liaison avec Home Assistant a été coupée.')); this.attente.clear(); };
    socket.on('close', fin); socket.on('error', fin);
  }
  /** Aucun message ne sort avec le jeton dedans, quelle qu'en soit l'origine. */
  private propre(text: string) { return text.split(this.jeton).join('•••'); }
  static async ouvrir(m: Maison): Promise<Liaison> {
    const origine = adresseValide(m.adresse), socket = new WebSocket(`${origine.replace(/^http/, 'ws')}/api/websocket`, { maxPayload: 128 * 1024 * 1024, handshakeTimeout: 10_000 });
    await new Promise<void>((resolve, reject) => {
      const stop = (text: string) => { clearTimeout(timer); socket.terminate(); reject(new Refus(text)); }, timer = setTimeout(() => stop(`« ${m.nom} » ne répond pas à ${origine}.`), 15_000);
      socket.on('error', () => stop(`Impossible de joindre « ${m.nom} » à ${origine} : vérifiez l’adresse, le réseau et que Home Assistant est allumé.`));
      socket.on('close', () => stop(`« ${m.nom} » a fermé la liaison.`));
      socket.on('message', function auth(data) {
        const type = (JSON.parse(String(data)) as { type: string }).type;
        if (type === 'auth_required') socket.send(JSON.stringify({ type: 'auth', access_token: m.jeton }));
        else if (type === 'auth_invalid') stop(`« ${m.nom} » refuse le jeton : créez-en un nouveau dans Home Assistant et remplacez-le dans vos réglages.`);
        else if (type === 'auth_ok') { clearTimeout(timer); socket.off('message', auth); socket.removeAllListeners('error').removeAllListeners('close'); resolve(); }
      });
    });
    return new Liaison(socket, origine, m.jeton);
  }
  demander<T>(type: string, data: Record<string, unknown> = {}): Promise<T> {
    const id = this.suivant++;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => { this.attente.delete(id); reject(new Refus('Home Assistant met trop de temps à répondre.')); }, 30_000), end = <V>(f: (v: V) => void) => (v: V) => { clearTimeout(timer); f(v); };
      this.attente.set(id, { resolve: end(v => resolve(v as T)), reject: end(reject) }); this.socket.send(JSON.stringify({ id, type, ...data }));
    });
  }
  projet = () => this.demander<Fiche>('mp_glass/project/get');
  enregistrer = (revision: number, project: Projet) => this.demander<{ revision: number; project: Projet }>('mp_glass/project/save', { revision, project });
  proposer = (data: { revision: number; project: Projet; title: string; message: string; author: string; replaces?: string; extras?: Extra[] }) => this.demander<{ id: string }>('mp_glass/proposals/create', data);
  propositions = () => this.demander<{ proposals: Proposition[] }>('mp_glass/proposals/list');
  etats = () => this.demander<HAState[]>('get_states');
  /** Renvoie les images de fond qui ne sont plus dans la maison. */
  async remettreFonds(project: Projet, images: Sauvegarde['fonds']) {
    for (const floor of project.spatial?.floors ?? []) { const image = floor.backdrop && images[floor.backdrop.id]; if (image && floor.backdrop && !await this.fond(floor.backdrop.id)) floor.backdrop.id = await this.envoyerFond(Buffer.from(image.base64, 'base64'), image.type); }
  }
  async registres() {
    const [areas, floors, devices, entities] = await Promise.all([this.demander<HAArea[]>('config/area_registry/list'), this.demander<HAFloor[]>('config/floor_registry/list').catch(() => [] as HAFloor[]), this.demander<HADevice[]>('config/device_registry/list'), this.demander<HAEntity[]>('config/entity_registry/list')]);
    return { areas, floors, devices, entities };
  }
  private async http(path: string, init: RequestInit = {}) {
    // Une redirection emmènerait le jeton ailleurs.
    return fetch(`${this.origine}${path}`, { ...init, redirect: 'error', headers: { ...init.headers, authorization: `Bearer ${this.jeton}` }, signal: AbortSignal.timeout(60_000) }).catch((error: Error) => { throw new Refus(this.propre(`Échange d’image impossible avec Home Assistant (${error.message}).`)); });
  }
  async fond(id: string): Promise<{ data: Buffer; type: string } | undefined> { const r = await this.http(`/api/mp_glass/spatial/backdrop/${id}`); return r.ok ? { data: Buffer.from(await r.arrayBuffer()), type: r.headers.get('content-type')?.split(';')[0] ?? 'image/png' } : undefined; }
  async envoyerFond(data: Buffer, type: string): Promise<string> {
    const r = await this.http('/api/mp_glass/spatial/backdrop', { method: 'POST', headers: { 'content-type': type }, body: new Uint8Array(data) });
    const id = r.status === 201 ? ((await r.json()) as { id?: string }).id : undefined; if (!id || !/^[a-f0-9]{32}$/.test(id)) throw new Refus(`Home Assistant a refusé l’image du plan (code ${r.status}).`);
    return id;
  }
  fermer() { this.socket.close(); }
}
export async function avec<T>(m: Maison, use: (l: Liaison) => Promise<T>): Promise<T> { const liaison = await Liaison.ouvrir(m); try { return await use(liaison); } finally { liaison.fermer(); } }

/** Une copie du projet entier et de ses images, écrite et relue avant toute modification. */
export interface Sauvegarde { id: string; maison: string; date: string; raison: string; revision: number; version: string; project: Projet; fonds: Record<string, { type: string; base64: string }> }
const dossier = (m: Maison) => join(dossierDonnees(), 'sauvegardes', simple(m.nom) || 'maison');
export async function sauvegarder(l: Liaison, m: Maison, fiche: Fiche, raison: string): Promise<{ sauvegarde: Sauvegarde; fichier: string }> {
  const date = new Date().toISOString(), id = `${date.slice(0, 19).replace(/[-:]/g, '').replace('T', '-')}-r${fiche.revision}`, fonds: Sauvegarde['fonds'] = {};
  for (const floor of fiche.project.spatial?.floors ?? []) if (floor.backdrop) { const image = await l.fond(floor.backdrop.id); if (image) fonds[floor.backdrop.id] = { type: image.type, base64: image.data.toString('base64') }; }
  const sauvegarde: Sauvegarde = { id, maison: m.nom, date, raison, revision: fiche.revision, version: fiche.version, project: fiche.project, fonds }, fichier = join(dossier(m), `${id}.json`);
  await ecrire(fichier, JSON.stringify(sauvegarde));
  if (JSON.stringify((JSON.parse(await readFile(fichier, 'utf8')) as Sauvegarde).project) !== JSON.stringify(fiche.project)) throw new Refus('La sauvegarde n’a pas pu être relue : rien n’a été enregistré dans Home Assistant.');
  return { sauvegarde, fichier };
}
export async function sauvegardes(m: Maison): Promise<Sauvegarde[]> {
  const names = (await readdir(dossier(m)).catch(() => [] as string[])).filter(n => n.endsWith('.json')).sort().reverse();
  return (await Promise.all(names.map(n => readFile(join(dossier(m), n), 'utf8').then(t => JSON.parse(t) as Sauvegarde).catch(() => undefined)))).filter(s => !!s);
}
