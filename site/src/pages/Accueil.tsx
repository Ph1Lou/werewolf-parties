import * as React from 'react';
import ListeParties from '../composants/ListeParties';
import Pages, { usePage } from '../composants/Pages';
import { chargerListe } from '../donnees/source';
import { useLangue } from '../langues';
import { useChargement } from '../utils/useChargement';

const PAR_PAGE = 20;

const Accueil: React.FunctionComponent = () => {
  const { langue, t, nombre, date } = useLangue();
  const page = usePage();
  const { donnees, erreur } = useChargement(
    () => chargerListe(langue, page, PAR_PAGE),
    [langue, page],
  );
  return (
    <>
      <h1>{t.parties}</h1>
      {erreur && <p role="alert">{t.erreur}</p>}
      {donnees && (
        <>
          {donnees.premiere && (
            <p className="chapeau">
              {t.depuis(
                nombre(donnees.total),
                date(donnees.premiere, { month: 'long', year: 'numeric' }),
              )}
            </p>
          )}
          <ListeParties parties={donnees.parties} />
          <Pages total={Math.ceil(donnees.total / PAR_PAGE)} />
        </>
      )}
    </>
  );
};

export default Accueil;
