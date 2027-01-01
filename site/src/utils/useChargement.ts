import * as React from 'react';

/** Charge des données et ignore une réponse arrivée après un changement de page. */
export function useChargement<T>(charger: () => Promise<T>, cles: unknown[]) {
  const [etat, setEtat] = React.useState<{ donnees?: T; erreur: boolean }>({
    erreur: false,
  });
  React.useEffect(() => {
    let actif = true;
    charger()
      .then((donnees) => actif && setEtat({ donnees, erreur: false }))
      .catch(() => actif && setEtat({ erreur: true }));
    return () => {
      actif = false;
    };
  }, cles);
  return etat;
}
