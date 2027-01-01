import * as React from 'react';
import { useParams } from 'react-router-dom';
import Ciel from '../composants/Ciel';
import Deroule from '../composants/Deroule';
import Participants from '../composants/Participants';
import { chargerPartie } from '../donnees/source';
import { useLangue } from '../langues';
import { duree } from '../utils/temps';
import { useChargement } from '../utils/useChargement';
import { useTitre } from '../utils/useTitre';

const PagePartie: React.FunctionComponent = () => {
  const { uuid = '' } = useParams();
  const { langue, t, date } = useLangue();
  const { donnees: partie, erreur } = useChargement(
    () => chargerPartie(langue, uuid),
    [langue, uuid],
  );
  useTitre(partie && t.victoireDe(partie.vainqueur));
  if (erreur) return <p role="alert">{t.partieIntrouvable}</p>;
  if (!partie) return null;
  return (
    <>
      <h1 className={partie.camp}>{t.victoireDe(partie.vainqueur)}</h1>
      <p className="chapeau">
        <bdi>{partie.nom}</bdi>,{' '}
        {date(partie.date, { dateStyle: 'long', timeStyle: 'short' })}.{' '}
        {t.nbJoueurs(partie.nb)}, <bdi>{duree(partie.duree)}</bdi>.
      </p>
      <Ciel partie={partie} />
      <div className="colonnes">
        <Deroule evenements={partie.evenements} />
        <Participants participants={partie.participants} />
      </div>
    </>
  );
};

export default PagePartie;
