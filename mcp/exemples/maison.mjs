/**
 * La maison d'exemple, en mètres, depuis l'angle intérieur nord-ouest : 10 × 8 m dans des murs de 30 cm, cloisons de 10 cm.
 * Inventée pour les essais : ce n'est le plan d'aucune vraie maison. Tous les fichiers d'exemple en sont tirés par generer.mjs.
 */
export const pieces = [
  { nom: 'Salon', x: 0, y: 0, l: 6, h: 5 }, { nom: 'Cuisine', x: 6.1, y: 0, l: 3.9, h: 4 }, { nom: 'Chambre', x: 0, y: 5.1, l: 3.5, h: 2.9 },
  { nom: 'Entrée', x: 3.6, y: 5.1, l: 2.4, h: 2.9 }, { nom: 'Salle de bain', x: 6.1, y: 4.1, l: 2.3, h: 3.9 }, { nom: 'Dressing', x: 8.5, y: 4.1, l: 1.5, h: 3.9 },
];
/** [x, y, largeur, hauteur], avant de percer les ouvertures. */
export const murs = [[-.3, -.3, 10.6, .3], [-.3, 8, 10.6, .3], [-.3, 0, .3, 8], [10, 0, .3, 8], [6, 0, .1, 8], [0, 5, 6, .1], [3.5, 5.1, .1, 2.9], [6.1, 4, 3.9, .1], [8.4, 4.1, .1, 3.9]];
/** Le vide laissé dans le mur. */
export const ouvertures = [
  { type: 'door', x: 4.4, y: 8, l: .9, h: .3, piece: 'Entrée' }, { type: 'door', x: 4.4, y: 5, l: .83, h: .1, piece: 'Entrée' }, { type: 'door', x: 6, y: 2, l: .1, h: .83, piece: 'Salon' },
  { type: 'door', x: 3.5, y: 6, l: .1, h: .83, piece: 'Chambre' }, { type: 'door', x: 6, y: 6, l: .1, h: .73, piece: 'Entrée' }, { type: 'door', x: 8.4, y: 6, l: .1, h: .73, piece: 'Dressing' },
  { type: 'french_window', x: -.3, y: 1.2, l: .3, h: 2.4, piece: 'Salon' }, { type: 'window', x: 2, y: -.3, l: 1.2, h: .3, piece: 'Salon' }, { type: 'window', x: 7.4, y: -.3, l: 1.2, h: .3, piece: 'Cuisine' },
  { type: 'window', x: -.3, y: 6, l: .3, h: 1.2, piece: 'Chambre' }, { type: 'window', x: 7, y: 8, l: .6, h: .3, piece: 'Salle de bain' },
];
/** Milieu, largeur × profondeur, rotation (dos au nord à 0, sens des aiguilles d'une montre). */
export const meubles = [
  { bloc: 'CANAPE_3P', type: 'sofa', x: 3, y: 4.45, l: 2.2, p: .9, r: 180, piece: 'Salon' }, { bloc: 'TABLE_BASSE', type: 'coffee_table', x: 3, y: 3.2, l: 1.1, p: .6, r: 0, piece: 'Salon' },
  { bloc: 'LIT_160', type: 'bed', x: 1.75, y: 6.95, l: 1.6, p: 2, r: 180, piece: 'Chambre' }, { bloc: 'EVIER', type: 'sink', x: 8, y: .35, l: .8, p: .6, r: 0, piece: 'Cuisine' },
  { bloc: 'BAIGNOIRE', type: 'bath', x: 7.25, y: 4.5, l: 1.7, p: .75, r: 0, piece: 'Salle de bain' }, { bloc: 'WC', type: 'toilet', x: 8.05, y: 7.4, l: .38, p: .65, r: 90, piece: 'Salle de bain' },
];
/** Les morceaux de mur qui restent une fois les ouvertures percées. */
export function mursPerces() {
  return murs.flatMap(([x, y, l, h]) => {
    const long = l > h, debut = long ? x : y, fin = debut + (long ? l : h);
    const vides = ouvertures.filter(o => o.x >= x - 1e-6 && o.y >= y - 1e-6 && o.x + o.l <= x + l + 1e-6 && o.y + o.h <= y + h + 1e-6).map(o => long ? [o.x, o.x + o.l] : [o.y, o.y + o.h]).sort((a, b) => a[0] - b[0]);
    const out = []; let at = debut;
    for (const [a, b] of [...vides, [fin, fin]]) { if (a - at > 1e-6) out.push(long ? [at, y, a - at, h] : [x, at, l, a - at]); at = b; }
    return out;
  });
}
