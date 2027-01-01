// Statistiques tirées des parties au format compact (voir site/src/donnees/convertir.mjs).
import { campVainqueur, traduire, VAINQUEURS } from '../site/src/donnees/noms.mjs';

/** Un rôle moins joué n'a pas sa ligne : son taux ne voudrait rien dire. */
const PARTIES_MINIMUM = 50;
const COEQUIPIERS = 6;
const COEQUIPIER_MINIMUM = 3;

/**
 * Pour chaque joueur d'une partie : son camp à la fin et si ce camp a gagné.
 *
 * Le plugin ne marque « vainqueur » que les joueurs en vie à la fin. Un villageois mort dont le
 * village gagne se retrouve donc par son rôle (camps.json) et par ce qui l'a fait changer de camp.
 * camp vaut null quand il dépend de la partie sans que le plugin l'ait noté (Voleur, Chien Loup…).
 */
export function situer(partie, camps) {
  const vainqueur = campVainqueur(partie.vainqueur);
  const transformes = new Set(
    partie.actions.filter(([cle]) => /(^|\.)new_werewolf$/.test(cle)).map((a) => a[2]),
  );
  return partie.joueurs.map(([, , role, , , drapeaux], i) => {
    const duRole = camps[role];
    let camp;
    if (drapeaux & 4) camp = 'solitaire';
    else if (drapeaux & 2 || transformes.has(i)) camp = 'loups';
    else camp = duRole && duRole !== 'variable' ? duRole : null;
    const enVie = (drapeaux & 1) === 1;
    return {
      camp,
      enVie,
      gagne: enVie || (camp === vainqueur && (camp === 'village' || camp === 'loups')),
    };
  });
}

/** Bilan d'un rôle : [parties, parties au camp connu, dont gagnées, fins en vie, kills] */
const bilanVide = () => [0, 0, 0, 0, 0];

export function calculer(liste, camps, textes) {
  const annees = {};
  const roles = new Map();
  const ensemble = new Map();

  liste.forEach((partie, position) => {
    const annee = partie.date.slice(0, 4);
    annees[annee] ??= VAINQUEURS.map(() => 0);
    annees[annee][VAINQUEURS.indexOf(campVainqueur(partie.vainqueur))]++;

    const situations = situer(partie, camps);
    partie.joueurs.forEach(([uuid, , cle, , kills], i) => {
      const { camp, enVie, gagne } = situations[i];
      if (cle) {
        // Le même rôle porte une clé différente selon l'extension.
        const groupe = `${traduire(textes, cle)}/${camps[cle] ?? ''}`.toLowerCase();
        if (!roles.has(groupe)) {
          roles.set(groupe, { cles: {}, positions: [], annees: {} });
        }
        const role = roles.get(groupe);
        role.cles[cle] = (role.cles[cle] ?? 0) + 1;
        if (role.positions.at(-1) !== position) role.positions.push(position);
        const bilan = (role.annees[annee] ??= bilanVide());
        bilan[0]++;
        if (camp) {
          bilan[1]++;
          if (gagne) bilan[2]++;
        }
        if (enVie) bilan[3]++;
        bilan[4] += kills;
      }
      if (camp === 'village' || camp === 'loups') {
        if (!ensemble.has(uuid)) ensemble.set(uuid, new Map());
        const compte = ensemble.get(uuid);
        partie.joueurs.forEach(([autre], j) => {
          if (j !== i && situations[j].camp === camp) {
            compte.set(autre, (compte.get(autre) ?? 0) + 1);
          }
        });
      }
    });
  });

  return {
    annees,
    roles: [...roles.values()]
      .map(({ cles, positions, annees: bilans }) => {
        const cle = Object.entries(cles).sort((a, b) => b[1] - a[1])[0][0];
        return { cle, camp: camps[cle] ?? null, positions, bilans };
      })
      .filter(
        ({ cle, bilans }) =>
          /^[\w.-]+$/.test(cle) &&
          Object.values(bilans).reduce((somme, b) => somme + b[0], 0) >= PARTIES_MINIMUM,
      ),
    coequipiers: (uuid) =>
      [...(ensemble.get(uuid) ?? [])]
        .filter(([, nb]) => nb >= COEQUIPIER_MINIMUM)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, COEQUIPIERS),
  };
}
