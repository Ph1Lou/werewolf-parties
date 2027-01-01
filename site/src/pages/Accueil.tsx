import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { TELECHARGEMENT } from '../composants/Cadre';
import Choix from '../composants/Choix';
import ListeParties from '../composants/ListeParties';
import Pages, { usePage } from '../composants/Pages';
import { VAINQUEURS } from '../donnees/noms.mjs';
import { chargerListe, chargerStatistiques } from '../donnees/source';
import { useLangue } from '../langues';
import { useChargement } from '../utils/useChargement';
import { useTitre } from '../utils/useTitre';

const PAR_PAGE = 20;

const Accueil: React.FunctionComponent = () => {
  const { langue, t, nombre, date } = useLangue();
  const page = usePage();
  const [parametres, setParametres] = useSearchParams();
  const filtres = {
    annee: parametres.get('year') ?? '',
    camp: parametres.get('side') ?? '',
    role: parametres.get('role') ?? '',
    nom: parametres.get('q') ?? '',
  };
  const filtre = Object.values(filtres).some(Boolean);
  const { donnees, erreur } = useChargement(
    () => chargerListe(langue, page, PAR_PAGE, filtres),
    [langue, page, ...Object.values(filtres)],
  );
  const { donnees: statistiques } = useChargement(
    () => chargerStatistiques(langue, ''),
    [langue],
  );
  useTitre();

  // Changer un filtre ramène à la première page.
  const filtrer = (cle: string) => (valeur: string) => {
    const suite = new URLSearchParams(parametres);
    suite.delete('page');
    if (valeur) suite.set(cle, valeur);
    else suite.delete(cle);
    setParametres(suite, { replace: cle === 'q' });
  };
  const roles = [...(statistiques?.roles ?? [])]
    .sort((a, b) => a.nom.localeCompare(b.nom, langue))
    .map(({ cle, nom }): [string, string] => [cle, nom]);

  return (
    <>
      {!filtre && page === 1 && (
        <section className="presentation">
          <p>{t.presentation}</p>
          <p className="actions">
            <a className="bouton" href={TELECHARGEMENT}>
              {t.telecharger}
            </a>
            <Link to="/rules">{t.regles}</Link>
          </p>
        </section>
      )}
      <h1>{t.parties}</h1>
      {erreur && <p role="alert">{t.erreur}</p>}
      {donnees?.premiere && !filtre && (
        <p className="chapeau">
          {t.depuis(
            nombre(donnees.total),
            date(donnees.premiere, { month: 'long', year: 'numeric' }),
          )}
        </p>
      )}
      <div className="filtres">
        <input
          className="recherche"
          type="search"
          aria-label={t.nomPartie}
          placeholder={t.nomPartie}
          value={filtres.nom}
          onChange={(e) => filtrer('q')(e.target.value)}
        />
        <Choix
          nom={t.annee}
          tout={t.toutesAnnees}
          valeur={filtres.annee}
          options={(statistiques?.annees ?? []).map((a) => [a, a])}
          changer={filtrer('year')}
        />
        <Choix
          nom={t.campVainqueur}
          tout={t.campVainqueur}
          valeur={filtres.camp}
          options={VAINQUEURS.map((camp) => [camp, t.camps[camp]])}
          changer={filtrer('side')}
        />
        <Choix
          nom={t.role}
          tout={t.tousRoles}
          valeur={filtres.role}
          options={roles}
          changer={filtrer('role')}
        />
        {filtre && <button onClick={() => setParametres({})}>{t.effacer}</button>}
      </div>
      {donnees && (
        <>
          {filtre && (
            <p className="chapeau" role="status">
              {donnees.total > 0
                ? t.resultats(nombre(donnees.total), donnees.total > 1)
                : t.aucunePartie}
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
