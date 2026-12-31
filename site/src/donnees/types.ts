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

/** Ligne d'un joueur : [position dans parties.json, rôle, vainqueur] */
export type LigneJoueur = [number, string, 0 | 1];

export type Textes = {
  phrases: Record<string, [string, number]>;
  libelles: Record<string, string>;
  traductions: Record<string, string>;
};
