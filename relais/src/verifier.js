// Contrôle une partie reçue et n'en garde que les champs connus.
import { convertir } from '../../site/src/donnees/convertir.mjs';

const HEURE = 3600 * 1000;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const PSEUDO = /^[A-Za-z0-9_]{1,16}$/;
const CLE = /^[\w.-]{1,128}$/;

export class Refus extends Error {
  constructor(statut, message) {
    super(message);
    this.statut = statut;
  }
}

const exiger = (condition, message) => {
  if (!condition) throw new Refus(422, message);
};
const entier = (valeur, max) =>
  Number.isInteger(valeur) && valeur >= 0 && valeur <= max;
const court = (valeur, max) =>
  typeof valeur === 'string' ? valeur.slice(0, max) : undefined;

/**
 * Versions du plugin d'avant le relais : date sans fuseau, qui change selon le Java, et gagnants
 * parfois seulement dans une liste à part. La partie vient de finir, donc sa date s'en déduit.
 */
export function adapterAncienne(brut, maintenant) {
  if (!brut || !Array.isArray(brut.players)) return brut;
  const gagnants = new Set(Array.isArray(brut.winners) ? brut.winners : []);
  const duree = Number.isInteger(brut.duration) ? brut.duration : 0;
  const debut = new Date(maintenant - Math.min(Math.max(duree, 0), 24 * 3600) * 1000);
  return {
    ...brut,
    date: debut.toISOString(),
    players: brut.players.map((j) =>
      j && j.winner === undefined ? { ...j, winner: gagnants.has(j.uuid) } : j,
    ),
  };
}

export function verifier(brut, { joueursMinimum, dureeMinimum, maintenant }) {
  let partie;
  try {
    partie = convertir(brut);
  } catch (erreur) {
    throw new Refus(422, `invalid game: ${erreur.message}`);
  }

  exiger(UUID_V4.test(partie.id), 'invalid game id');
  exiger(
    CLE.test(partie.vainqueur ?? '') && partie.vainqueur !== 'werewolf.debug',
    'the game was not finished',
  );
  exiger(
    partie.joueurs.length >= joueursMinimum && partie.joueurs.length <= 100,
    `at least ${joueursMinimum} players are needed`,
  );
  exiger(
    entier(partie.duree, 24 * 3600) && partie.duree >= dureeMinimum,
    `the game must last at least ${dureeMinimum} seconds`,
  );

  // La date est celle du début. Marge de 15 minutes pour les horloges mal réglées.
  const age = maintenant - Date.parse(partie.date);
  exiger(age > -HEURE / 4 && age < 48 * HEURE, 'the date is not recent, check the server clock');

  const uuids = new Set(partie.joueurs.map((j) => j[0]));
  exiger(uuids.size === partie.joueurs.length, 'a player is present twice');
  // Mojang donne des UUID de version 4 ; un serveur hors ligne en fabrique d'autres à partir du
  // pseudo. "gameUuid" est l'UUID vu par le serveur, avant que le plugin ne cherche celui de Mojang.
  exiger(
    [...uuids].every((uuid) => UUID_V4.test(uuid)) &&
      brut.registeredActions.every(
        (a) => a.gameUuid == null || UUID_V4.test(String(a.gameUuid).toLowerCase()),
      ),
    'every player must be authenticated by Mojang (online-mode, or UUID forwarding behind a proxy)',
  );
  for (const [, nom, role, mort, kills] of partie.joueurs) {
    exiger(PSEUDO.test(nom), 'invalid player name');
    exiger(CLE.test(role), 'invalid role');
    exiger(entier(mort, partie.duree + 60) && entier(kills, 1000), 'invalid player statistics');
  }

  exiger(partie.actions.length > 0 && partie.actions.length <= 3000, 'invalid number of events');
  for (const [cle, temps, , cibles, , nombre] of partie.actions) {
    exiger(CLE.test(cle) && entier(temps, partie.duree + 60), 'invalid event');
    exiger((cibles?.length ?? 0) <= 100, 'invalid event');
    exiger(nombre == null || Number.isSafeInteger(nombre), 'invalid event');
  }

  return {
    pseudos: partie.joueurs.map((j) => [j[0], j[1]]),
    // Même format que le plugin, pour qu'un fichier local puisse aussi être ajouté à la main.
    propre: {
      gameUUID: partie.id,
      name: partie.nom.slice(0, 100),
      date: partie.date,
      duration: partie.duree,
      playersCount: partie.joueurs.length,
      winnerCampKey: partie.vainqueur,
      pluginVersion: court(brut.pluginVersion, 20),
      language: court(brut.language, 10),
      players: brut.players.map((j, i) => ({
        uuid: partie.joueurs[i][0],
        name: partie.joueurs[i][1],
        role: j.role,
        deathTime: partie.joueurs[i][3],
        nbKill: partie.joueurs[i][4],
        winner: j.winner === true,
        infected: j.infected === true,
        solitary: j.solitary === true,
        killers: liens(j.killers, uuids, true),
        lovers: liens(j.lovers, uuids, false),
        amnesiacLover: lien(j.amnesiacLover, uuids),
        cursedLover: lien(j.cursedLover, uuids),
      })),
      registeredActions: brut.registeredActions.map((a) => ({
        event: a.event,
        timer: a.timer,
        uuid: lien(a.uuid, uuids),
        uuidS: liens(a.uuidS, uuids, false),
        extraInfo: court(a.extraInfo, 200),
        extraInt: a.extraInt ?? undefined,
      })),
    },
  };
}

function lien(valeur, uuids) {
  const uuid = typeof valeur === 'string' ? valeur.toLowerCase() : '';
  return uuids.has(uuid) ? uuid : undefined;
}

/** Un tueur vide veut dire « mort de l'environnement » : il est gardé. */
function liens(valeurs, uuids, garderVide) {
  if (!Array.isArray(valeurs)) return [];
  return valeurs
    .slice(0, 100)
    .map((valeur) => lien(valeur, uuids) ?? null)
    .filter((valeur) => garderVide || valeur !== null);
}
