import type { Textes } from './types';

export type Vainqueur = 'village' | 'loups' | 'couple' | 'solitaire' | 'personne';
export const VAINQUEURS: Vainqueur[];
export function nomLisible(cle: string): string;
export function traduire(textes: Textes, cle: string | null | undefined): string;
export function campVainqueur(cle: string | null | undefined): Vainqueur;
