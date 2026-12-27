import { proposalChanges, roomChange, type ItemChange, type ProposalChange } from '../../shared/proposal';
import type { ProjectConfig } from '../../shared/models';
import type { SpatialRoom } from '../../shared/spatial';

const n = (count: number, un: string, des = `${un}s`) => `${count} ${count > 1 ? des : un}`;
const parties = (c: ItemChange, un: string, des: string, e = '') => [c.added ? `${n(c.added, un, des)} en plus` : '', c.removed ? `${n(c.removed, un, des)} en moins` : '', c.changed ? `${n(c.changed, un, des)} modifié${e}${c.changed > 1 ? 's' : ''}` : ''].filter(Boolean);
export function direPiece(before: SpatialRoom, after: SpatialRoom) {
  const c = roomChange(before, after);
  return [c.name ? `renommée « ${after.name} »` : '', c.shape ? 'contour' : '', c.link ? 'pièce reliée' : '', c.devices ? 'appareils choisis' : '', c.sauna ? 'sauna' : '', ...(c.openings ? parties(c.openings, 'ouverture', 'ouvertures', 'e') : []), ...(c.placed ? parties(c.placed, 'appareil placé', 'appareils placés') : []), ...(c.furniture ? parties(c.furniture, 'meuble', 'meubles') : [])].filter(Boolean).join(', ') || 'détails';
}
const CHAMPS: Record<string, string> = { name: 'nom', elevation: 'altitude', height: 'hauteur sous plafond', buildingId: 'maison', shift: 'décalage', backdrop: 'image de fond' };
const court = (v: unknown) => { const text = v === undefined ? 'par défaut' : typeof v === 'string' ? v : JSON.stringify(v); return text.length > 60 ? `${text.slice(0, 57)}…` : text; };
/** Ce qui change, une ligne par élément, pour que Claude le redise à la personne. */
export function direChangements(base: ProjectConfig, target: ProjectConfig, current: ProjectConfig = base, nomAppareil: (key: string) => string = k => k): { lignes: string[]; enleve: string[] } {
  const lignes: string[] = [], enleve: string[] = [], changes = proposalChanges(base, target, current);
  const niveaux = new Map([...target.spatial?.floors ?? [], ...current.spatial?.floors ?? []].map(f => [f.id, f.name])), apres = new Set(target.spatial?.floors.map(f => f.id)), avant = new Set(current.spatial?.floors.map(f => f.id));
  const dites = new Set<string>();
  for (const c of changes) {
    const texte = une(c); if (!texte) continue;
    lignes.push(`${texte}${c.conflict ? ' (modifié entre-temps dans la maison : sera remplacé)' : ''}`); if (c.kind === 'remove' && ['floor', 'plan'].includes(c.area)) enleve.push(texte);
  }
  return { lignes, enleve };
  function une({ path, area, kind, before, after }: ProposalChange): string {
    const id = path.at(-1)!;
    if (area === 'floor') {
      const floor = path[2]!, nom = `« ${niveaux.get(floor) ?? floor} »`;
      if (!avant.has(floor) || !apres.has(floor)) { if (dites.has(floor)) return ''; dites.add(floor); const f = (apres.has(floor) ? target : current).spatial!.floors.find(x => x.id === floor)!; return `Niveau ${nom} ${apres.has(floor) ? 'ajouté' : 'retiré'} (${n(f.rooms.length, 'pièce')})`; }
      if (path[3] !== 'rooms') return `${nom} : ${CHAMPS[path[3]!] ?? path[3]}${path[3] === 'backdrop' ? '' : ` ${court(before)} → ${court(after)}`}`;
      return kind === 'add' ? `${nom} : pièce « ${(after as SpatialRoom).name} » ajoutée` : kind === 'remove' ? `${nom} : pièce « ${(before as SpatialRoom).name} » retirée` : `${nom}, « ${(before as SpatialRoom).name} » : ${direPiece(before as SpatialRoom, after as SpatialRoom)}`;
    }
    if (area === 'plan') return ({ enabled: `Plan 3D ${after ? 'affiché' : 'masqué'}`, site: `Plan de masse ${kind === 'remove' ? 'retiré' : 'modifié'}`, buildings: 'Maisons du domaine', order: 'Ordre des niveaux' } as Record<string, string>)[path[1]!] ?? path[1]!;
    if (area === 'devices') return `Équipement ${nomAppareil(id)} : ${court(after)}`;
    if (area === 'interface' && path[1] === 'screens') { const nom = ((after ?? before) as { name?: string }).name ?? id; return `Écran « ${nom} » ${kind === 'add' ? 'ajouté' : kind === 'remove' ? 'retiré' : `: ${court(after)}`}`; }
    if (area === 'interface' && path[1] === 'voice') return `Voix de la maison : ${court(before)} → ${after === undefined ? 'au choix de chaque écran' : court(after)}`;
    return `${area === 'name' ? 'Nom de la maison' : path.join('.').replace(/^appearance\./, 'apparence.')} : ${court(before)} → ${court(after)}`;
  }
}
