export type JoueurCompact = [
  uuid: string,
  nom: string,
  role: string,
  mort: number,
  kills: number,
  drapeaux: number,
  tueurs: number[],
  amants: number[],
  amantAmnesique: number,
  amantMaudit: number,
];

export type ActionCompacte = [
  cle: string,
  temps: number,
  joueur: number,
  cibles?: number[],
  texte?: string | null,
  nombre?: number | null,
];

export type PartieCompacte = {
  id: string;
  nom: string;
  date: string;
  duree: number;
  vainqueur: string | null;
  nb: number;
  joueurs: JoueurCompact[];
  actions: ActionCompacte[];
};

/** Ligne de parties.json : [id, nom, date, durée, vainqueur, nombre de joueurs] */
export type LignePartie = [string, string, string, number, string | null, number];

/**
 * Ligne d'un joueur : [position dans parties.json, rôle, drapeaux, camp, kills]
 * drapeaux = 1 en vie à la fin + 2 son camp gagne ; camp = position dans CAMPS, 0 si inconnu.
 */
export type LigneJoueur = [number, string, number, number, number];

/** [nom, parties, coéquipiers : [uuid, nom, parties dans le même camp]] */
export type FicheCompacte = [string, LigneJoueur[], [string, string, number][]];

/** [parties, parties au camp connu, dont gagnées, fins en vie, kills] */
export type BilanCompact = [number, number, number, number, number];

export type StatistiquesCompactes = {
  /** Par année, victoires dans l'ordre de VAINQUEURS */
  annees: Record<string, number[]>;
  roles: [cle: string, camp: string | null, bilans: Record<string, BilanCompact>][];
};

export type Textes = {
  phrases: Record<string, [string, number]>;
  libelles: Record<string, string>;
  traductions: Record<string, string>;
};

/** Une page de documents/*.json (outils/documents.mjs) */
export type PageDocument = {
  /** Fin de l'adresse, la même dans toutes les langues ; vide pour la première page */
  cle: string;
  /** Nom dans le menu */
  court: string;
  titre: string;
  html: string;
  sommaire: [ancre: string, titre: string][];
  /** Adresse du texte sur GitHub */
  modifier: string;
};
