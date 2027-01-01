// Noms et camps, partagés par le site et par outils/.

/** « lg.roles.dark_wolf.display » devient « Dark wolf » : rôles d'extensions sans traduction. */
export function nomLisible(cle) {
  const mots = cle
    .replace(/\.display\.?$/, '')
    .split('.')
    .pop()
    .replace(/_/g, ' ')
    .replace(/^role /, '')
    .trim();
  return mots ? mots[0].toUpperCase() + mots.slice(1) : cle;
}

export function traduire(textes, cle) {
  if (!cle) return textes.traductions.inconnu;
  // Les anciennes parties ont des clés sans préfixe : « mask_speed » pour « werewolf.mask_speed ».
  const traduction = textes.traductions[cle] ?? textes.traductions[`werewolf.${cle}`];
  if (traduction) return traduction;
  return /^[\w-]+(\.[\w-]+)+\.?$/.test(cle) ? nomLisible(cle) : cle;
}

/** Camp qui a gagné la partie, dans l'ordre des colonnes de statistiques.json. */
export const VAINQUEURS = ['village', 'loups', 'couple', 'solitaire', 'personne'];

export function campVainqueur(cle) {
  if (cle === 'werewolf.categories.villager') return 'village';
  if (cle === 'werewolf.categories.werewolf') return 'loups';
  if (cle?.startsWith('werewolf.lovers.')) return 'couple';
  if (!cle || cle === 'werewolf.end.death') return 'personne';
  return 'solitaire';
}

