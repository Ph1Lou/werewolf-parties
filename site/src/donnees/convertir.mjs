// Convertit le JSON écrit par WereWolfPlugin vers le format compact du site.
// Utilisé par outils/assembler.mjs (publication) et par le site lui-même
// (partie toute neuve, pas encore publiée).
//
// Format compact d'une partie :
//   { id, nom, date, duree, vainqueur, nb, joueurs, actions }
//   joueur : [uuid, pseudo, clé du rôle, mort (s), kills, drapeaux, tueurs, amants, amant amnésique, amant maudit]
//            drapeaux = 1 vainqueur + 2 infecté + 4 solitaire ; les liens sont des positions dans "joueurs", -1 = aucun/PVE
//   action : [clé, temps (s), joueur, cibles, texte, nombre] (les valeurs vides de la fin sont omises)

export const FORMAT_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const texte = (valeur) =>
  typeof valeur === 'string' ? valeur.replace(/§./g, '').trim() : '';
const nombre = (valeur) => (Number.isFinite(valeur) ? valeur : 0);

function lireDate(valeur) {
  // Les anciens fichiers contiennent « Dec 31, 2026, 5:08:01 PM » (espace insécable selon le Java).
  const date = new Date(String(valeur ?? '').replace(/[\u202f\u00a0]/g, ' '));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function convertir(brut) {
  const id = String(brut?.gameUUID ?? '').toLowerCase();
  if (!FORMAT_UUID.test(id)) throw new Error('gameUUID absent ou invalide');
  if (!Array.isArray(brut.players) || !Array.isArray(brut.registeredActions)) {
    throw new Error('players ou registeredActions absent');
  }
  const date = lireDate(brut.date);
  if (!date) throw new Error('date illisible');

  const positions = new Map();
  brut.players.forEach((joueur, i) => {
    const uuid = String(joueur?.uuid ?? '').toLowerCase();
    if (!FORMAT_UUID.test(uuid)) throw new Error(`uuid du joueur ${i} invalide`);
    positions.set(uuid, i);
  });
  const position = (uuid) =>
    uuid ? positions.get(String(uuid).toLowerCase()) ?? -1 : -1;

  return {
    id,
    nom: texte(brut.name) || 'Partie',
    date,
    duree: nombre(brut.duration),
    vainqueur: brut.winnerCampKey ?? null,
    nb: brut.playersCount || brut.players.length,
    joueurs: brut.players.map((j) => [
      j.uuid.toLowerCase(),
      texte(j.name) || 'Inconnu',
      j.role ?? '',
      nombre(j.deathTime),
      nombre(j.nbKill),
      (j.winner ? 1 : 0) | (j.infected ? 2 : 0) | (j.solitary ? 4 : 0),
      (j.killers ?? []).map(position),
      (j.lovers ?? []).map(position).filter((p) => p >= 0),
      position(j.amnesiacLover),
      position(j.cursedLover),
    ]),
    actions: brut.registeredActions
      .map((a) => {
        const action = [
          String(a.event ?? ''),
          nombre(a.timer),
          position(a.uuid),
          (a.uuidS ?? []).map(position).filter((p) => p >= 0),
          a.extraInfo ? texte(a.extraInfo) : null,
          a.extraInt ?? null,
        ];
        while (
          action.length > 3 &&
          (action.at(-1) === null || action.at(-1) === '' || action.at(-1).length === 0)
        ) {
          action.pop();
        }
        return action;
      })
      .sort((a, b) => a[1] - b[1]),
  };
}
