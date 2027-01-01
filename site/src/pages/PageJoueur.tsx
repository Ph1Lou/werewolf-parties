import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import ListeParties from '../composants/ListeParties';
import Pages, { usePage } from '../composants/Pages';
import { Tete } from '../composants/Tete';
import { chargerJoueur } from '../donnees/source';
import { useLangue } from '../langues';
import { useChargement } from '../utils/useChargement';

const PAR_PAGE = 20;

const PageJoueur: React.FunctionComponent = () => {
  const { playerUuid, name } = useParams();
  const { langue, t, nombre } = useLangue();
  const page = usePage();
  const { donnees: joueur, erreur } = useChargement(
    () => chargerJoueur(langue, { uuid: playerUuid, nom: name }),
    [langue, playerUuid, name],
  );
  if (erreur) {
    return (
      <>
        <p role="alert">{t.joueurInconnu}</p>
        <Link to="/players">{t.tousJoueurs}</Link>
      </>
    );
  }
  if (!joueur) return null;
  const total = joueur.parties.length;
  const victoires = joueur.parties.filter((p) => p.victoire).length;
  return (
    <>
      <div className="profil">
        <Tete uuid={joueur.uuid} />
        <div>
          <h1>{joueur.nom}</h1>
          <dl>
            <div>
              <dt>{t.partiesJouees}</dt>
              <dd>{nombre(total)}</dd>
            </div>
            <div>
              <dt>{t.victoires}</dt>
              <dd>{nombre(victoires)}</dd>
            </div>
            <div>
              <dt>{t.taux}</dt>
              <dd>
                {nombre(victoires / (total || 1), {
                  style: 'percent',
                  maximumFractionDigits: 0,
                })}
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <ListeParties
        parties={joueur.parties.slice((page - 1) * PAR_PAGE, page * PAR_PAGE)}
      />
      <Pages total={Math.ceil(total / PAR_PAGE)} />
    </>
  );
};

export default PageJoueur;
