/** Une erreur à dire telle quelle à la personne : cause et remède, en français. */
export class Refus extends Error {}
export const arrondi = (value: number, digits = 3) => { const k = 10 ** digits; return Math.round(value * k) / k + 0; };
