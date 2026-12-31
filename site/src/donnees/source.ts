import { GameDto } from '../games/dto/game.dto';
import { PlayerDto } from '../games/dto/player.dto';
import { PlayerInfoDto } from '../games/dto/player_info.dto';
import { PrettyEventDto } from '../games/dto/prettyevent.dto';
import { convertir, FORMAT_UUID } from './convertir.mjs';
import {
  ActionCompacte,
  LigneJoueur,
  LignePartie,
  PartieCompacte,
  Textes,
} from './types';

const BASE = `${import.meta.env.BASE_URL}donnees/`;
/** Dépôt des envois « compte/nom » : sert aux parties pas encore dans la liste du site. */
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

const lireTextes = () => lire<Textes>('textes.json');
const lireParties = () => lire<LignePartie[]>('parties.json');
const lireJoueurs = () => lire<[string, string][]>('joueurs.json');

async function lirePartie(id: string): Promise<PartieCompacte> {
  const uuid = id.toLowerCase();
  if (!FORMAT_UUID.test(uuid)) throw new Error('Identifiant de partie invalide');
  try {
    return await lire<PartieCompacte>(`parties/${uuid.slice(0, 2)}/${uuid}.json`);
  } catch (erreur) {
    if (!DEPOT) throw erreur;
    // La liste est refaite toutes les heures : d'ici là, on lit le fichier déposé par le relais.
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
  if (!cle) return 'Inconnu';
  const traduction = textes.traductions[cle];
  if (traduction) return traduction;
  return /^[\w-]+(\.[\w-]+)+\.?$/.test(cle) ? nomLisible(cle) : cle;
}

const joueurSimple = (uuid: string, name: string): PlayerDto => ({
  uuid,
  name,
  games: [],
});

function versPartie(textes: Textes, ligne: LignePartie): GameDto {
  const [gameUUID, name, date, duration, winnerCampKey, playersCount] = ligne;
  return {
    gameUUID,
    name,
    date,
    duration,
    playersCount,
    winnerCamp: traduire(textes, winnerCampKey),
    players: [],
    prettyEvents: [],
  };
}

function versJoueurs(textes: Textes, partie: PartieCompacte): PlayerInfoDto[] {
  const simple = (position: number) => {
    const joueur = partie.joueurs[position];
    return joueur && joueurSimple(joueur[0], joueur[1]);
  };
  return partie.joueurs.map(
    ([uuid, name, role, mort, kills, drapeaux, tueurs, amants, amnesique, maudit]) => ({
      uuid,
      name,
      roleTranslation: traduire(textes, role),
      deathTime: mort,
      nbKill: kills,
      winner: (drapeaux & 1) !== 0,
      infected: (drapeaux & 2) !== 0,
      solitary: (drapeaux & 4) !== 0,
      killersPlayer: tueurs.map(simple),
      loversPlayer: amants.map(simple).filter((a): a is PlayerDto => !!a),
      amnesiacLoverPlayer: simple(amnesique),
      cursedLoverPlayer: simple(maudit),
    }),
  );
}

function versEvenement(
  textes: Textes,
  partie: PartieCompacte,
  action: ActionCompacte,
  id: number,
): PrettyEventDto {
  const [cle, timer, joueur, cibles = [], texte, nombre] = action;
  const courte = cle.replace(/^werewolf\./, '');
  const phrase = textes.phrases[cle] ?? textes.phrases[courte];

  const players: PlayerDto[] = [];
  const citer = (position: number) => {
    const [uuid, name] = partie.joueurs[position];
    players.push(joueurSimple(uuid, name));
    return players.length - 1;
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

  const morceaux: (string | number)[] = [];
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
      case '%tradextrainfo%':
        morceaux.push(texte ? traduire(textes, texte) : '');
        break;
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
  const regroupes: (string | number)[] = [];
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
    timer,
    color: phrase?.[1] ?? 0,
    morceaux: regroupes,
    players,
  };
}

export async function chargerListe(
  page: number,
  parPage: number,
): Promise<{ total: number; games: GameDto[] }> {
  const [textes, parties] = await Promise.all([lireTextes(), lireParties()]);
  const debut = (page - 1) * parPage;
  // parties.json va de la plus ancienne à la plus récente.
  const games = [];
  for (let i = debut; i < Math.min(debut + parPage, parties.length); i++) {
    games.push(versPartie(textes, parties[parties.length - 1 - i]));
  }
  return { total: parties.length, games };
}

export async function chargerPartie(id: string): Promise<GameDto> {
  const [textes, partie] = await Promise.all([lireTextes(), lirePartie(id)]);
  return {
    ...versPartie(textes, [
      partie.id,
      partie.nom,
      partie.date,
      partie.duree,
      partie.vainqueur,
      partie.nb,
    ]),
    players: versJoueurs(textes, partie),
    prettyEvents: partie.actions.map((action, i) =>
      versEvenement(textes, partie, action, i),
    ),
  };
}

export async function chargerJoueurs(
  page: number,
  parPage: number,
): Promise<{ total: number; players: PlayerDto[] }> {
  const joueurs = await lireJoueurs();
  const debut = (page - 1) * parPage;
  return {
    total: joueurs.length,
    players: joueurs
      .slice(debut, debut + parPage)
      .map(([name, uuid]) => joueurSimple(uuid, name)),
  };
}

export async function chargerJoueur(recherche: {
  uuid?: string;
  nom?: string;
}): Promise<PlayerDto> {
  let uuid = recherche.uuid?.toLowerCase();
  if (!uuid && recherche.nom) {
    const nom = recherche.nom.trim().toLowerCase();
    uuid = (await lireJoueurs()).find(([n]) => n.toLowerCase() === nom)?.[1];
  }
  if (!uuid || !FORMAT_UUID.test(uuid)) throw new Error('Joueur inconnu');

  const [textes, parties, groupe] = await Promise.all([
    lireTextes(),
    lireParties(),
    lire<Record<string, [string, LigneJoueur[]]>>(
      `joueurs/${uuid.slice(0, 2)}.json`,
    ),
  ]);
  const trouve = groupe[uuid];
  if (!trouve) throw new Error('Joueur inconnu');
  const [name, lignes] = trouve;
  return {
    uuid,
    name,
    games: lignes
      .map(([position, role, vainqueur]) => ({
        ...versPartie(textes, parties[position]),
        role: traduire(textes, role),
        winner: vainqueur === 1,
      }))
      .reverse(),
  };
}

export const adresseTete = (uuid: string) =>
  `${BASE}tetes/${uuid.slice(0, 2)}/${uuid}.png`;
