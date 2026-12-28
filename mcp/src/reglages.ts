import Ajv from 'ajv';
import schema from '../../shared/project.schema.json';
import { MPDiscoveryEngine } from '../../shared/discovery';
import type { HAState, ProjectConfig } from '../../shared/models';
import { migrateProject, parseProject } from '../../shared/project';
import { simple } from './brouillon';
import { Refus } from './erreurs';
import { avec, type Fiche, type Maison } from './ha';
import { lireACote } from './acote';
import { nouvelEcran } from './propositions';

type Sac = Record<string, unknown>;
type Noeud = { type?: string; enum?: unknown[]; minimum?: number; maximum?: number; minLength?: number; maxLength?: number; maxItems?: number; pattern?: string; items?: Noeud; properties?: Record<string, Noeud>; additionalProperties?: Noeud | boolean };
const racine = (schema as unknown as Noeud).properties!;
export const PARTIES = ['maison', 'apparence', 'ecrans', 'personnes', 'equipements', 'scenes', 'nexus', 'invites'] as const;
export type Partie = typeof PARTIES[number];
/** Photos de la bibliothèque de MP Nexus, par leur nom de réglage. */
export const PHOTOS = { villa: 'Villa au crépuscule', loft: 'Loft', yacht: 'Yacht', aurore: 'Aurore boréale', crepuscule: 'Crépuscule', ocean: 'Océan', foret: 'Forêt', dunes: 'Dunes', nuit: 'Nuit étoilée', brume: 'Brume', lagon: 'Lagon', graphite: 'Graphite', ambre: 'Ambre' };
const V1 = '(ancienne interface seulement)';
/** Ce que fait chaque réglage, dit une fois : `lire_reglages` y joint les valeurs permises du contrat et la valeur actuelle. */
export const APPARENCE: Record<string, string> = {
  logoMark: 'Monogramme du logo', preset: `Ambiance de départ ${V1}`, accent: 'Couleur principale', secondaryAccent: 'Couleur chaleureuse', glassTint: 'Teinte du verre', glassOpacity: 'Opacité du verre', glassBlur: 'Flou du verre, en pixels', borderStrength: 'Force des bordures', shadowStrength: 'Profondeur des ombres', radius: 'Arrondis, en pixels',
  backgroundDim: 'Assombrissement de la photo', backgroundPosition: 'Partie de la photo gardée visible', backgroundUrl: 'Photo par un chemin Home Assistant (/local/… ou /api/image/…), à la place de wallpaper', wallpaper: 'Photo de fond : une de la bibliothèque, ou une photo importée', nightWallpaper: 'Photo de fond une fois le soleil couché ; absente : la même que le jour', backgroundBlur: 'Flou de la photo, en pixels', backgroundSaturation: 'Couleurs de la photo, 1 pour les siennes',
  density: 'Densité des pages', fontStyle: `Typographie ${V1}`, iconStyle: 'Style des icônes', cardStyle: 'Style des cartes', cardColumns: 'Colonnes de cartes sur grand écran', cardGap: 'Espace entre les cartes, en pixels', maxWidth: 'Largeur maximale des pages, en pixels', heroHeight: `Hauteur du bandeau ${V1}`, motion: 'Effets animés',
  showHero: `Grand bandeau d’accueil ${V1}`, showClock: 'Horloge', showOverview: `Vue d’ensemble ${V1}`, showFooter: 'Signature en bas de page', showSettingsShortcut: 'Bouton Info', showCardDetails: 'Détails sur les cartes', showBrightness: 'Curseurs de luminosité sur les cartes', eyebrow: 'Accroche courte de l’accueil', subtitle: 'Sous-titre de l’accueil', quote: 'Citation', sectionTitle: 'Titre de la section des lumières', sectionSubtitle: 'Description de cette section',
  planColors: 'Couleurs du plan 3D : lights lampes, selected pièce choisie, room pièces, house murs, open ouvrants, daylight volets ouverts, media audio-vidéo, laundry machines, cold cool mild hot températures. Donner seulement celles à changer', planStyle: 'Dessin de la maison ; absent : plan habituel', photoWeather: 'Météo dessinée sur la photo, avec l’hologramme', houseDrawing: 'La maison se dessine en lumière à l’ouverture', houseArrival: 'Façon dont les points de lumière forment la maison, à l’ouverture et vers l’écran de repos : stars les points descendent et se posent (habituel), rise les murs montent du sol, sweep une vague la révèle d’un côté à l’autre, mist une poussière se resserre', roomTouch: 'Dans une pièce de l’hologramme, toucher une lampe, un volet, un lecteur ou un thermostat là où il se trouve pour le régler ; éteint par défaut', planNorth: 'Direction du nord sur le plan vu de dessus, en degrés dans le sens des aiguilles d’une montre depuis le haut', planGlow: 'Intensité des halos, 1 pour l’intensité prévue', hiddenLayers: 'Calques du plan retirés des boutons', hiddenEntities: 'Entités ni montrées ni comptées', showStats: 'Résumé de la maison sur l’accueil', showScenes: 'Scènes sur l’accueil',
};
export const PRESENCE: Record<string, string> = {
  enabled: 'Afficher les appareils suivis sur le plan', mode: 'Regroupement : par appareil ou par personne', hiddenKinds: 'Types d’appareils masqués', showNames: 'Noms sur les marqueurs', showPhotos: 'Photos des personnes', distance: 'Distance estimée du récepteur : détail, sur le marqueur ou masquée', size: 'Taille des marqueurs', opacity: 'Opacité des marqueurs', motion: 'Animer les déplacements', settle: 'Attente avant de changer de pièce, en secondes', priority: 'Appareil qui situe la personne en priorité',
  identities: 'Afficher les identités ; non : marqueurs anonymes', guest: 'Mode invité : tout anonymiser', audience: 'Comptes qui voient la présence', devices: 'Par appareil suivi : hidden, person (person.…), color', people: 'Par personne (person.…) : hidden, color', receivers: 'Pièce du plan de chaque récepteur Bluetooth',
};
const STYLES = { original: 'plan au centre (habituel)', maison: 'maison', immersion: 'immersion, plein écran', activite: 'activité' };

function permis(n: Noeud): string {
  if (n.enum) return n.enum.join(' | ');
  if (n.type === 'boolean') return 'true | false';
  if (n.type === 'array') return `liste de ${n.items ? permis(n.items) : 'valeurs'}`;
  if (n.type === 'object') return n.properties ? `{ ${Object.entries(n.properties).map(([k, v]) => `${k}: ${permis(v)}`).join(', ')} }` : 'par identifiant';
  if (n.pattern?.startsWith('^#')) return 'couleur #rrggbb';
  if (n.minimum !== undefined || n.maximum !== undefined) return `${n.type === 'integer' ? 'entier ' : ''}de ${n.minimum ?? '…'} à ${n.maximum ?? '…'}`;
  return n.maxLength ? `texte, ${n.maxLength} caractères au plus` : 'texte';
}
const table = (noeud: Noeud, dit: Record<string, string>, valeur: Sac) => Object.fromEntries(Object.entries(noeud.properties!).map(([k, n]) => [k, { sert_a: dit[k] ?? k, permis: k === 'wallpaper' || k === 'nightWallpaper' ? `${Object.keys(PHOTOS).join(' | ')} | identifiant d’une photo importée` : permis(n), actuel: valeur[k] ?? null }]));

export interface Lecture { fiche: Fiche; project: ProjectConfig; appareils: Appareil[]; etats?: HAState[] }
export interface Appareil { cle: string; entite: string; nom: string; piece?: string; affiche: boolean; aRanger: boolean; genre: string }
export async function lireProjet(m: Maison): Promise<Lecture & { pieces: { id: string; nom: string }[]; photos: string[]; etats: HAState[] }> {
  return avec(m, async l => {
    const [fiche, r, etats, photos] = await Promise.all([l.projet(), l.registres(), l.etats().catch(() => [] as HAState[]), l.demander<{ wallpapers?: { id: string }[] }>('mp_glass/wallpaper/list').catch(() => ({ wallpapers: [] }))]);
    const project = migrateProject(fiche.project), graph = MPDiscoveryEngine.discover({ ...r, states: Object.fromEntries(etats.map(s => [s.entity_id, s])), warnings: [] }, project), pieces = new Map(r.areas.map(a => [a.area_id, a.name])), caches = new Set(project.appearance.hiddenEntities ?? []);
    const appareils = graph.devices.filter(d => !d.disabled && (d.category !== 'generic' || d.planKind)).map(d => ({ cle: d.entityKey, entite: d.entityId, nom: d.name, ...(d.areaId ? { piece: d.areaId } : {}), affiche: !d.hidden && !caches.has(d.entityId), aRanger: !d.hidden && !(d.areaId && pieces.has(d.areaId)), genre: d.planKind ?? 'light' }));
    return { fiche, project, appareils, pieces: r.areas.map(a => ({ id: a.area_id, nom: a.name })), photos: (photos.wallpapers ?? []).map(p => p.id), etats };
  });
}
export async function lireReglages(m: Maison, parties: readonly Partie[]) {
  const { fiche, project, appareils, pieces, photos, etats } = await lireProjet(m), out: Sac = { maison: m.nom, version_mp_nexus: fiche.version }, veut = (p: Partie) => parties.includes(p);
  if (veut('maison')) out.maison_reglages = { nom: project.project.name, interface: { actuel: project.interface?.version ?? 1, permis: '1 | 2', sert_a: '2 : le nouveau Nexus, 1 : la première interface' }, menu: { actuel: project.navigation, permis: 'items : home, lights, rooms dans l’ordre voulu, au moins un ; showLabels : true | false' } };
  if (veut('apparence')) out.apparence = { reglages: table(racine.appearance!, APPARENCE, project.appearance as unknown as Sac), photos: PHOTOS, photos_importees: photos };
  if (veut('ecrans')) out.ecrans = { styles: STYLES, sert_a: 'Profils que chaque écran peut choisir. piece : identifiant d’une pièce du plan 3D, montrée en premier. tv : pilotage à la télécommande', actuels: Object.entries(project.interface?.screens ?? {}).map(([ecran, v]) => ({ ecran, ...v })), pieces_du_plan: project.spatial?.floors.flatMap(f => f.rooms.map(r => ({ id: r.id, nom: r.name, niveau: f.name }))) ?? [] };
  if (veut('personnes')) out.personnes = { reglages: table(racine.presence!, PRESENCE, (project.presence ?? {}) as Sac), personnes: etats.filter(s => s.entity_id.startsWith('person.')).map(s => ({ id: s.entity_id, nom: s.attributes.friendly_name })) };
  if (veut('equipements')) out.equipements = { a_ranger: appareils.filter(a => a.aRanger).length, liste: appareils.slice(0, 600).map(a => ({ entite: a.entite, nom: a.nom, genre: a.genre, piece: a.piece ?? null, ...(a.affiche ? {} : { masque: true }), ...(a.aRanger ? { a_ranger: true } : {}) })), ...(appareils.length > 600 ? { en_tout: appareils.length } : {}), pieces };
  const aCote = parties.filter(p => p === 'scenes' || p === 'nexus' || p === 'invites');
  if (aCote.length) Object.assign(out, await avec(m, l => lireACote(l, aCote, project, etats)));
  return out;
}

export interface Changements {
  voix?: { parle: 'appareil' | 'home_assistant' | 'muette'; moteur?: string; timbre?: string; hologramme?: boolean } | null;
  nom?: string; interface?: 1 | 2; menu?: { items?: string[]; showLabels?: boolean }; apparence?: Sac; presence?: Sac;
  ecrans?: { ecran?: string; nom?: string; style?: string; piece?: string | null; tv?: boolean | null; presence?: Sac | null; supprimer?: boolean }[];
  equipements?: { entite: string; nom?: string | null; piece?: string | null; affiche?: boolean | null }[];
}
/** Pose `patch` sur `cible` : null retire et rend sa valeur habituelle. Les noms inconnus du contrat sont refusés. */
function poser(cible: Sac, patch: Sac, noeud: Noeud, ou: string) {
  for (const [k, v] of Object.entries(patch)) {
    if (!noeud.properties?.[k]) throw new Refus(`Réglage inconnu : ${ou}.${k}. Réglages : ${Object.keys(noeud.properties ?? {}).join(', ')}.`);
    if (v === null) delete cible[k]; else cible[k] = v;
  }
}
const garder = (sac: Sac) => Object.fromEntries(Object.entries(sac).filter(([, v]) => v !== null));
export function appliquerReglages(lecture: Lecture, pieces: { id: string; nom: string }[], c: Changements): ProjectConfig {
  const p = structuredClone(lecture.project);
  if (c.nom) p.project.name = c.nom;
  if (c.menu) p.navigation = { ...p.navigation, ...c.menu } as ProjectConfig['navigation'];
  if (c.interface) p.interface = { ...p.interface, version: c.interface };
  if (c.voix !== undefined) {
    if ((p.interface?.version ?? 1) !== 2) throw new Refus('La voix demande le nouveau Nexus : ajoutez interface: 2.');
    if (c.voix === null) delete p.interface!.voice;
    else {
      const { parle, moteur, timbre, hologramme } = c.voix;
      if ((parle === 'home_assistant') !== !!moteur) throw new Refus('moteur (tts.…) va avec parle: home_assistant, et seulement avec lui. Voir lire_reglages, partie nexus.');
      if (moteur && lecture.etats && !lecture.etats.some(s => s.entity_id === moteur)) throw new Refus(`Voix inconnue de Home Assistant : ${moteur}. Voir lire_reglages, partie nexus.`);
      p.interface!.voice = parle === 'home_assistant' ? { speak: 'ha', engine: moteur!, ...(timbre ? { voice: timbre } : {}), ...(hologramme ? { effect: 'holo' as const } : {}) } : { speak: parle === 'muette' ? 'off' : 'device' };
    }
  }
  if (c.apparence) {
    const { planColors, ...reste } = c.apparence, a = p.appearance as unknown as Sac; poser(a, reste, racine.appearance!, 'apparence');
    if (planColors === null) delete a.planColors; else if (planColors) { const couleurs = { ...a.planColors as Sac }; poser(couleurs, planColors as Sac, racine.appearance!.properties!.planColors!, 'apparence.planColors'); if (Object.keys(couleurs).length) a.planColors = couleurs; else delete a.planColors; }
    // Un chemin et une photo de la bibliothèque s'excluent, comme dans le Studio.
    if (reste.backgroundUrl) { delete a.wallpaper; delete a.nightWallpaper; } else if (reste.wallpaper) delete a.backgroundUrl;
  }
  if (c.presence) {
    const sac = { ...p.presence as unknown as Sac }, { devices, people, receivers, ...reste } = c.presence; poser(sac, reste, racine.presence!, 'presence');
    for (const [k, v] of Object.entries({ devices, people, receivers })) { if (v === undefined) continue; if (v === null) { delete sac[k]; continue; } const avant = (sac[k] ?? {}) as Sac, neuf = garder({ ...avant, ...Object.fromEntries(Object.entries(v as Sac).map(([id, x]) => [id, x && typeof x === 'object' ? garder({ ...avant[id] as Sac, ...x }) : x])) }); if (Object.keys(neuf).length) sac[k] = neuf; else delete sac[k]; }
    if (Object.keys(sac).length) p.presence = sac as ProjectConfig['presence']; else delete p.presence;
  }
  if (c.ecrans?.length) {
    if ((p.interface?.version ?? 1) !== 2) throw new Refus('Les écrans demandent le nouveau Nexus : ajoutez interface: 2.');
    const screens = { ...p.interface!.screens } as unknown as Record<string, Sac>;
    for (const e of c.ecrans) {
      const id = e.ecran && (screens[e.ecran] ? e.ecran : Object.keys(screens).find(k => simple(String(screens[k]!.name)) === simple(e.ecran!)));
      if (e.ecran && !id) throw new Refus(`Écran inconnu : ${e.ecran}. Écrans : ${Object.values(screens).map(s => s.name as string).join(', ') || 'aucun'}.`);
      if (e.supprimer) { if (!id) throw new Refus('Donnez l’écran à retirer.'); delete screens[id]; continue; }
      if (!id && !e.nom) throw new Refus('Un nouvel écran demande un nom.');
      const plan = p.spatial?.floors.flatMap(f => f.rooms) ?? []; let piece = e.piece;
      if (piece) { const trouve = plan.find(r => r.id === piece) ?? plan.find(r => simple(r.name) === simple(piece!)); if (!trouve) throw new Refus(`Pièce du plan inconnue : ${piece}.`); piece = trouve.id; }
      const avant = id ? screens[id]! : { style: 'original' }, presence = e.presence === null ? null : e.presence ? garder({ ...avant.presence as Sac, ...e.presence }) : avant.presence;
      screens[id ?? nouvelEcran()] = Object.fromEntries(Object.entries(garder({ ...avant, name: e.nom ?? avant.name, style: e.style ?? avant.style, roomId: piece === undefined ? avant.roomId : piece, tv: e.tv === undefined ? avant.tv : e.tv, presence })).filter(([, v]) => v !== undefined));
    }
    if (Object.keys(screens).length) p.interface!.screens = screens as never; else delete p.interface!.screens;
  }
  for (const e of c.equipements ?? []) {
    const d = lecture.appareils.find(a => a.entite === e.entite); if (!d) throw new Refus(`Équipement inconnu de MP Nexus : ${e.entite}.`);
    const o = { ...p.overrides[d.cle] } as Sac;
    if (e.nom === null) delete o.name; else if (e.nom) o.name = e.nom;
    if (e.piece === null) delete o.areaId; else if (e.piece) { const piece = pieces.find(a => a.id === e.piece) ?? pieces.find(a => simple(a.nom) === simple(e.piece!)); if (!piece) throw new Refus(`Home Assistant n’a pas de pièce ${e.piece}. Pièces : ${pieces.map(a => a.nom).join(', ')}.`); o.areaId = piece.id; }
    if (e.affiche === null) delete o.hidden; else if (e.affiche !== undefined) o.hidden = !e.affiche;
    if (e.affiche && p.appearance.hiddenEntities?.includes(e.entite)) { const reste = p.appearance.hiddenEntities.filter(x => x !== e.entite); if (reste.length) p.appearance.hiddenEntities = reste; else delete p.appearance.hiddenEntities; }
    if (Object.keys(o).length) p.overrides[d.cle] = o; else delete p.overrides[d.cle];
  }
  verifier(p); return p;
}
const controle = new Ajv({ allErrors: true, strict: true }).compile(schema);
/** Le même contrat que le Studio et Home Assistant, avec la raison du refus. */
function verifier(p: ProjectConfig) {
  if (!controle(p)) throw new Refus(`Valeur refusée : ${controle.errors!.slice(0, 6).map(e => `${e.instancePath.slice(1).replaceAll('/', '.') || 'projet'} ${raison(e.keyword, e.params as Sac)}`).join(' ; ')}. Voir lire_reglages pour les valeurs permises.`);
  try { parseProject(p); } catch (error) { throw new Refus((error as Error).message); }
}
const raison = (keyword: string, params: Sac) => keyword === 'enum' ? `doit être ${(params.allowedValues as unknown[]).join(' ou ')}` : keyword === 'minimum' || keyword === 'maximum' ? `doit être ${keyword === 'minimum' ? 'au moins' : 'au plus'} ${String(params.limit)}` : keyword === 'additionalProperties' ? `ne connaît pas ${String(params.additionalProperty)}` : keyword === 'type' ? `doit être du type ${String(params.type)}` : keyword === 'maxLength' ? `a plus de ${String(params.limit)} caractères` : keyword === 'pattern' ? 'n’a pas la bonne forme' : `ne convient pas (${keyword})`;
