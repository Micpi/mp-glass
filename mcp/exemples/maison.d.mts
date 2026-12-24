export interface PieceExemple { nom: string; x: number; y: number; l: number; h: number }
export const pieces: PieceExemple[];
export const murs: [number, number, number, number][];
export const ouvertures: { type: 'door' | 'window' | 'french_window'; x: number; y: number; l: number; h: number; piece: string }[];
export const meubles: { bloc: string; type: string; x: number; y: number; l: number; p: number; r: number; piece: string }[];
export function mursPerces(): [number, number, number, number][];
