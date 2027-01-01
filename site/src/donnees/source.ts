import type { Langue } from '../langues';
import { convertir, FORMAT_UUID } from './convertir.mjs';
import { campVainqueur, nomLisible, traduire, VAINQUEURS } from './noms.mjs';
import {
  ActionCompacte,
  FicheCompacte,
  LignePartie,
  PageDocument,
  PartieCompacte,
  StatistiquesCompactes,
  Textes,
} from './types';
import {
  Camp,
  Evenement,
  FicheJoueur,
  Filtres,
  Joueur,
  Partie,
  Participant,
  ResumePartie,
  Statistiques,
} from './vues';

const BASE = `${import.meta.env.BASE_URL}donnees/`;
/** Dépôt « compte/nom » : sert aux parties déposées mais pas encore publiées. */
const DEPOT: string = import.meta.env.VITE_DEPOT ?? '';

/** Camps des fiches joueur, dans l'ordre d'outils/assembler.mjs */
const CAMPS: (Camp | undefined)[] = [undefined, 'village', 'loups', 'solitaire'];

const memoire = new Map<string, Promise<unknown>>();

function lire<T>(chemin: string): Promise<T> {
  let demande = memoire.get(chemin);
  if (!demande) {
    demande = fetch(BASE + chemin).then((reponse) => {
      if (!reponse.ok) throw new Error(`${chemin} : ${reponse.status}`);
      return reponse.json();
    });
    demande.catch(() => memoire.delete(chemin));
    memoire.set(chemin, demande);
  }
  return demande as Promise<T>;
}

const lireTextes = (langue: Langue) => lire<Textes>(`textes.${langue}.json`);
const lireParties = () => lire<LignePartie[]>('parties.json');
const lireJoueurs = () => lire<[nom: string, uuid: string, ...anciens: string[]][]>('joueurs.json');

async function lirePartie(id: string): Promise<PartieCompacte> {
  const uuid = id.toLowerCase();
  if (!FORMAT_UUID.test(uuid)) throw new Error('Identifiant de partie invalide');
  try {
    return await lire<PartieCompacte>(`parties/${uuid.slice(0, 2)}/${uuid}.json`);
  } catch (erreur) {
    if (!DEPOT) throw erreur;
    // La publication prend une à deux minutes : d'ici là, on lit le fichier dans le dépôt.
    const reponse = await fetch(
      `https://raw.githubusercontent.com/${DEPOT}/main/parties/${uuid}.json`,
    );
    if (!reponse.ok) throw erreur;
    return convertir(await reponse.json());
  }
}

/** Un camp vainqueur a sa couleur ; une partie sans vainqueur prend celle des solitaires. */
function lireCamp(cle: string | null): Camp {
  const camp = campVainqueur(cle);
  return camp === 'personne' ? 'solitaire' : camp;
}

function versResume(textes: Textes, ligne: LignePartie): ResumePartie {
  const [id, nom, date, duree, vainqueur, nb] = ligne;
  return {
    id,
    nom,
    date,
    duree,
    nb,
    vainqueur: traduire(textes, vainqueur),
    camp: lireCamp(vainqueur),
  };
}

function versParticipants(textes: Textes, partie: PartieCompacte): Participant[] {
  const simple = (position: number): Joueur | undefined => {
    const joueur = partie.joueurs[position];
    return joueur && { uuid: joueur[0], nom: joueur[1] };
  };
  return partie.joueurs.map(
    ([uuid, nom, role, mort, kills, drapeaux, tueurs, amants, amnesique, maudit]) => ({
      uuid,
      nom,
      role: traduire(textes, role),
      mort,
      kills,
      victoire: (drapeaux & 1) !== 0,
      infecte: (drapeaux & 2) !== 0,
      solitaire: (drapeaux & 4) !== 0,
      tueurs: [...new Set(tueurs)].map(simple),
      amants: amants.map(simple).filter((a): a is Joueur => !!a),
      amantAmnesique: simple(amnesique),
      amantMaudit: simple(maudit),
    }),
  );
}

const GENRES: Record<string, Evenement['genre']> = {
  day: 'jour',
  night: 'nuit',
  final_kill: 'mort',
};

/**
 * Avant la correction du plugin, chaque clic de l'élection du Maire était enregistré, même sur le
 * candidat déjà choisi. Seuls le premier vote et les changements d'avis sont gardés.
 */
function sansVotesRepetes(actions: ActionCompacte[]): ActionCompacte[] {
  const choix = new Map<number, number | undefined>();
  return actions.filter(([cle, , joueur, cibles]) => {
    if (!cle.endsWith('elections.mayor_vote') || joueur < 0) return true;
    const candidat = cibles?.[0];
    if (choix.has(joueur) && choix.get(joueur) === candidat) return false;
    choix.set(joueur, candidat);
    return true;
  });
}

function versEvenement(
  textes: Textes,
  partie: PartieCompacte,
  action: ActionCompacte,
  id: number,
): Evenement {
  const [cle, temps, joueur, cibles = [], texte, nombre] = action;
  const courte = cle.replace(/^werewolf\./, '');
  const phrase = textes.phrases[cle] ?? textes.phrases[courte];

  // Quelques parties citent un joueur absent de leur liste.
  const citer = (position: number): Joueur | string => {
    const cite = partie.joueurs[position];
    return cite
      ? { uuid: cite[0], nom: cite[1] }
      : textes.traductions.inconnu;
  };
  const role = (position: number) =>
    traduire(textes, partie.joueurs[position]?.[2]);

  // Pas de phrase pour cette action : son libellé court, suivi des joueurs concernés.
  const modele =
    phrase?.[0] ??
    `${textes.libelles[courte] ?? nomLisible(cle)}` +
      (joueur >= 0 || cibles.length > 0 ? ' :' : '') +
      (joueur >= 0 ? ' %player%' : '') +
      (cibles.length > 0 ? ' %target%' : '');

  const morceaux: (string | Joueur)[] = [];
  for (const morceau of modele.split(/(%[a-z_]+%)/)) {
    switch (morceau) {
      case '':
        break;
      case '%player%':
        morceaux.push(joueur >= 0 ? citer(joueur) : 'PVE');
        break;
      case '%target%':
        if (cibles.length === 0) morceaux.push('PVE');
        cibles.forEach((cible, i) => {
          if (i > 0) morceaux.push(', ');
          morceaux.push(citer(cible));
        });
        break;
      case '%extrainfo%':
        morceaux.push(texte ?? '');
        break;
      case '%tradextrainfo%': {
        const nom = texte ? traduire(textes, texte) : '';
        // Certains textes suivent le pseudo avec leur propre virgule, d'autres sans rien.
        const colle = typeof morceaux.at(-1) === 'object' && /^[^\s,]/.test(nom);
        morceaux.push(colle ? ` ${nom}` : nom);
        break;
      }
      case '%extraint%':
        morceaux.push(String(nombre ?? 0));
        break;
      case '%get_role%':
        morceaux.push(role(joueur));
        break;
      case '%get_target_role%':
        morceaux.push(cibles.map(role).join(', '));
        break;
      default:
        morceaux.push(morceau);
    }
  }
  // Les textes qui se suivent n'en font qu'un, sinon l'affichage perd les espaces.
  const regroupes: (string | Joueur)[] = [];
  for (const morceau of morceaux) {
    const dernier = regroupes.length - 1;
    if (typeof morceau === 'string' && typeof regroupes[dernier] === 'string') {
      regroupes[dernier] += morceau;
    } else {
      regroupes.push(morceau);
    }
  }
  return {
    id,
    temps,
    genre: GENRES[courte] ?? 'autre',
    nombre: nombre ?? 0,
    ton: phrase?.[1] ?? 0,
    morceaux: regroupes.map((morceau) =>
      typeof morceau === 'string'
        ? morceau.replace(/ {2,}/g, ' ').replace(/ ([.,])(?= |$)/g, '$1')
        : morceau,
    ),
  };
}

/** Pages des règles ou de la documentation de l'API, dans l'ordre du menu. */
export const chargerDocument = (adresse: 'rules' | 'api', langue: Langue) =>
  lire<PageDocument[]>(`documents/${adresse}.${langue}.json`);

/** Parties de la plus récente à la plus ancienne. */
export async function chargerListe(
  langue: Langue,
  page: number,
  parPage: number,
  { annee, camp, role, nom }: Filtres,
): Promise<{ total: number; premiere?: string; parties: ResumePartie[] }> {
  const [textes, lignes, positions] = await Promise.all([
    lireTextes(langue),
    lireParties(),
    role ? lire<number[]>(`roles/${encodeURIComponent(role)}.json`).catch(() => []) : null,
  ]);
  const cherche = nom.trim().toLowerCase();
  const choisies = (positions ? positions.map((i) => lignes[i]) : lignes).filter(
    (ligne) =>
      ligne &&
      (!annee || ligne[2].startsWith(annee)) &&
      (!camp || campVainqueur(ligne[4]) === camp) &&
      (!cherche || ligne[1].toLowerCase().includes(cherche)),
  );
  const fin = choisies.length - (page - 1) * parPage;
  // parties.json va de la plus ancienne à la plus récente.
  return {
    total: choisies.length,
    premiere: lignes[0]?.[2],
    parties: choisies
      .slice(Math.max(0, fin - parPage), Math.max(0, fin))
      .reverse()
      .map((ligne) => versResume(textes, ligne)),
  };
}

/** Une année, ou toutes si elle est vide. */
export async function chargerStatistiques(
  langue: Langue,
  annee: string,
): Promise<Statistiques> {
  const [textes, { annees, roles }] = await Promise.all([
    lireTextes(langue),
    lire<StatistiquesCompactes>('statistiques.json'),
  ]);
  const retenues = Object.entries(annees)
    .filter(([a]) => !annee || a === annee)
    .map(([, victoires]) => victoires);
  const vainqueurs = VAINQUEURS.map((camp, i) => ({
    camp,
    nb: retenues.reduce((somme, victoires) => somme + victoires[i], 0),
  }));
  return {
    annees: Object.keys(annees).sort().reverse(),
    total: vainqueurs.reduce((somme, v) => somme + v.nb, 0),
    vainqueurs,
    roles: roles.map(([cle, camp, bilans]) => {
      const [parties, connues, gagnees, enVie, kills] = Object.entries(bilans)
        .filter(([a]) => !annee || a === annee)
        .map(([, bilan]) => bilan)
        .reduce((somme, bilan) => somme.map((n, i) => n + bilan[i]), [0, 0, 0, 0, 0] as number[]);
      const fixe = camp === 'village' || camp === 'loups' || camp === 'solitaire';
      return {
        cle,
        nom: traduire(textes, cle),
        camp: fixe ? camp : undefined,
        parties,
        campGagne: fixe && connues > 0 ? gagnees / connues : undefined,
        enVie: enVie / (parties || 1),
        kills: kills / (parties || 1),
      };
    }),
  };
}

export async function chargerPartie(langue: Langue, id: string): Promise<Partie> {
  const [textes, partie] = await Promise.all([lireTextes(langue), lirePartie(id)]);
  return {
    ...versResume(textes, [
      partie.id,
      partie.nom,
      partie.date,
      partie.duree,
      partie.vainqueur,
      partie.nb,
    ]),
    participants: versParticipants(textes, partie),
    evenements: sansVotesRepetes(partie.actions).map((action, i) =>
      versEvenement(textes, partie, action, i),
    ),
  };
}

/** Joueurs dont le pseudo contient la recherche, ceux qui commencent par elle d'abord. */
export async function chargerJoueurs(
  recherche: string,
  page: number,
  parPage: number,
): Promise<{ total: number; joueurs: (Joueur & { anciens: string[] })[] }> {
  const tous = await lireJoueurs();
  const cherche = recherche.trim().toLowerCase();
  // Pseudo actuel d'abord, puis milieu du pseudo, puis anciens pseudos.
  const rang = ([nom, , ...anciens]: (typeof tous)[number]) => {
    const place = nom.toLowerCase().indexOf(cherche);
    if (place >= 0) return Math.min(place, 1);
    return anciens.some((a) => a.toLowerCase().includes(cherche)) ? 2 : 3;
  };
  const trouves = cherche
    ? tous
        .map((joueur) => ({ joueur, rang: rang(joueur) }))
        .filter((r) => r.rang < 3)
        .sort((x, y) => x.rang - y.rang)
        .map((r) => r.joueur)
    : tous;
  const debut = (page - 1) * parPage;
  return {
    total: trouves.length,
    joueurs: trouves
      .slice(debut, debut + parPage)
      .map(([nom, uuid, ...anciens]) => ({ uuid, nom, anciens })),
  };
}

export async function chargerJoueur(
  langue: Langue,
  recherche: { uuid?: string; nom?: string },
): Promise<FicheJoueur> {
  let uuid = recherche.uuid?.toLowerCase();
  if (!uuid && recherche.nom) {
    const nom = recherche.nom.trim().toLowerCase();
    const tous = await lireJoueurs();
    uuid = (
      tous.find(([n]) => n.toLowerCase() === nom) ??
      tous.find(([, , ...anciens]) => anciens.some((a) => a.toLowerCase() === nom))
    )?.[1];
  }
  if (!uuid || !FORMAT_UUID.test(uuid)) throw new Error('Joueur inconnu');

  const [textes, parties, groupe] = await Promise.all([
    lireTextes(langue),
    lireParties(),
    lire<Record<string, FicheCompacte>>(`joueurs/${uuid.slice(0, 2)}.json`),
  ]);
  const trouve = groupe[uuid];
  if (!trouve) throw new Error('Joueur inconnu');
  const [nom, lignes, coequipiers] = trouve;
  return {
    uuid,
    nom,
    parties: lignes
      .map(([position, role, drapeaux, camp, kills]) => ({
        ...versResume(textes, parties[position]),
        role: traduire(textes, role),
        victoire: (drapeaux & 1) !== 0,
        campGagne: (drapeaux & 2) !== 0,
        sonCamp: CAMPS[camp],
        kills,
      }))
      .reverse(),
    coequipiers: coequipiers.map(([uuid, nom, nb]) => ({ uuid, nom, nb })),
  };
}

export const adresseTete = (uuid: string) =>
  `${BASE}tetes/${uuid.slice(0, 2)}/${uuid}.png`;
