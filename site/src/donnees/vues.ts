/** Ce que les pages affichent, déjà traduit dans la langue choisie. */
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
export type PartieJouee = ResumePartie & { role: string; victoire: boolean };

export type FicheJoueur = Joueur & { parties: PartieJouee[] };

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
