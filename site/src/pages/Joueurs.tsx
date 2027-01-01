import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import Pages, { usePage } from '../composants/Pages';
import { LienJoueur } from '../composants/Tete';
import { chargerJoueurs } from '../donnees/source';
import { useLangue } from '../langues';
import { useChargement } from '../utils/useChargement';
import { useTitre } from '../utils/useTitre';

const PAR_PAGE = 120;

const Joueurs: React.FunctionComponent = () => {
  const { t } = useLangue();
  useTitre(t.joueurs);
  const [parametres, setParametres] = useSearchParams();
  const recherche = parametres.get('q') ?? '';
  const page = usePage();
  const { donnees, erreur } = useChargement(
    () => chargerJoueurs(recherche, page, PAR_PAGE),
    [recherche, page],
  );
  return (
    <>
      <h1>{t.joueurs}</h1>
      <input
        className="recherche"
        type="search"
        aria-label={t.rechercher}
        placeholder={t.rechercher}
        value={recherche}
        onChange={(e) =>
          setParametres(e.target.value ? { q: e.target.value } : {}, { replace: true })
        }
      />
      {erreur && <p role="alert">{t.erreur}</p>}
      {donnees?.total === 0 && recherche && <p>{t.aucunJoueur(recherche)}</p>}
      {donnees && (
        <>
          <ul className="joueurs">
            {donnees.joueurs.map((joueur) => (
              <li key={joueur.uuid}>
                <LienJoueur joueur={joueur} />
                {recherche && joueur.anciens.length > 0 && (
                  <small>{t.avantPseudo(joueur.anciens.join(', '))}</small>
                )}
              </li>
            ))}
          </ul>
          <Pages total={Math.ceil(donnees.total / PAR_PAGE)} />
        </>
      )}
    </>
  );
};

export default Joueurs;
