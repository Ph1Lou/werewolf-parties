import type { Langue } from '../langues';
import { convertir, FORMAT_UUID } from './convertir.mjs';
import {
  ActionCompacte,
  LigneJoueur,
  LignePartie,
  PartieCompacte,
  Textes,
} from './types';
import {
  Camp,
  Evenement,
  FicheJoueur,
  Joueur,
  Partie,
  Participant,
  ResumePartie,
} from './vues';

const BASE = `${import.meta.env.BASE_URL}donnees/`;
/** Dépôt « compte/nom » : sert aux parties déposées mais pas encore publiées. */
const DEPOT: string = import.meta.env.VITE_DEPOT ?? '';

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

/** « lg.roles.dark_wolf.display » devient « Dark wolf » : rôles d'extensions sans traduction. */
function nomLisible(cle: string): string {
  const mots = cle
    .replace(/\.display\.?$/, '')
    .split('.')
    .pop()!
    .replace(/_/g, ' ')
    .replace(/^role /, '')
    .trim();
  return mots ? mots[0].toUpperCase() + mots.slice(1) : cle;
}

function traduire(textes: Textes, cle: string | null | undefined): string {
  if (!cle) return textes.traductions.inconnu;
  const traduction = textes.traductions[cle];
  if (traduction) return traduction;
  return /^[\w-]+(\.[\w-]+)+\.?$/.test(cle) ? nomLisible(cle) : cle;
}

function lireCamp(cle: string | null): Camp {
  if (cle === 'werewolf.categories.villager') return 'village';
  if (cle === 'werewolf.categories.werewolf') return 'loups';
  if (cle?.startsWith('werewolf.lovers.')) return 'couple';
  return 'solitaire';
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

/** Parties de la plus récente à la plus ancienne. */
export async function chargerListe(
  langue: Langue,
  page: number,
  parPage: number,
): Promise<{ total: number; premiere?: string; parties: ResumePartie[] }> {
  const [textes, lignes] = await Promise.all([lireTextes(langue), lireParties()]);
  const fin = lignes.length - (page - 1) * parPage;
  // parties.json va de la plus ancienne à la plus récente.
  return {
    total: lignes.length,
    premiere: lignes[0]?.[2],
    parties: lignes
      .slice(Math.max(0, fin - parPage), Math.max(0, fin))
      .reverse()
      .map((ligne) => versResume(textes, ligne)),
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
    evenements: partie.actions.map((action, i) =>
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
    lire<Record<string, [string, LigneJoueur[]]>>(
      `joueurs/${uuid.slice(0, 2)}.json`,
    ),
  ]);
  const trouve = groupe[uuid];
  if (!trouve) throw new Error('Joueur inconnu');
  const [nom, lignes] = trouve;
  return {
    uuid,
    nom,
    parties: lignes
      .map(([position, role, vainqueur]) => ({
        ...versResume(textes, parties[position]),
        role: traduire(textes, role),
        victoire: vainqueur === 1,
      }))
      .reverse(),
  };
}

export const adresseTete = (uuid: string) =>
  `${BASE}tetes/${uuid.slice(0, 2)}/${uuid}.png`;
