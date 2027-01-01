/** Ce que les pages affichent, déjà traduit dans la langue choisie. */
import type { Vainqueur } from './noms.mjs';

export type Camp = 'village' | 'loups' | 'couple' | 'solitaire';

export type Joueur = { uuid: string; nom: string };

export type ResumePartie = {
  id: string;
  nom: string;
  date: string;
  duree: number;
  nb: number;
  vainqueur: string;
  camp: Camp;
};

/** Une partie vue depuis la fiche d'un joueur. */
export type PartieJouee = ResumePartie & {
  role: string;
  /** En vie à la fin */
  victoire: boolean;
  /** Son camp gagne, même s'il est mort avant */
  campGagne: boolean;
  /** Son camp à la fin ; absent quand le plugin ne permet pas de le savoir */
  sonCamp?: Camp;
  kills: number;
};

export type FicheJoueur = Joueur & {
  parties: PartieJouee[];
  coequipiers: (Joueur & { nb: number })[];
};

export type BilanRole = {
  cle: string;
  nom: string;
  camp?: Camp;
  parties: number;
  /** Absent quand le camp dépend de la partie (Voleur, Chien Loup…) */
  campGagne?: number;
  enVie: number;
  kills: number;
};

export type Statistiques = {
  annees: string[];
  total: number;
  vainqueurs: { camp: Vainqueur; nb: number }[];
  roles: BilanRole[];
};

export type Filtres = { annee: string; camp: string; role: string; nom: string };

export type Participant = Joueur & {
  role: string;
  mort: number;
  kills: number;
  victoire: boolean;
  infecte: boolean;
  solitaire: boolean;
  /** undefined = tué par l'environnement (PVE) */
  tueurs: (Joueur | undefined)[];
  amants: Joueur[];
  amantAmnesique?: Joueur;
  amantMaudit?: Joueur;
};

export type Evenement = {
  id: number;
  temps: number;
  genre: 'jour' | 'nuit' | 'mort' | 'autre';
  /** Numéro du jour ou de la nuit */
  nombre: number;
  ton: number;
  morceaux: (string | Joueur)[];
};

export type Partie = ResumePartie & {
  participants: Participant[];
  evenements: Evenement[];
};
