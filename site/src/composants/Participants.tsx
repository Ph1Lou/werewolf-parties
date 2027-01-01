import * as React from 'react';
import { Joueur, Participant } from '../donnees/vues';
import { useLangue } from '../langues';
import { horloge } from '../utils/temps';
import { LienJoueur } from './Tete';

const Lien: React.FunctionComponent<{
  texte: string;
  joueurs: (Joueur | undefined)[];
}> = ({ texte, joueurs }) => {
  const { t } = useLangue();
  if (joueurs.length === 0) return null;
  return (
    <p>
      {texte}{' '}
      {joueurs.map((joueur, i) => (
        <React.Fragment key={i}>
          {i > 0 && ', '}
          {joueur ? <LienJoueur joueur={joueur} /> : t.pve}
        </React.Fragment>
      ))}
    </p>
  );
};

const Fiche: React.FunctionComponent<{ joueur: Participant }> = ({ joueur }) => {
  const { t } = useLangue();
  const etats = [
    joueur.kills > 0 && t.kills(joueur.kills),
    joueur.infecte && t.infecte,
    joueur.solitaire && t.solitaire,
    !joueur.victoire && joueur.mort > 0 && t.mortA(horloge(joueur.mort)),
  ].filter((etat): etat is string => !!etat);
  return (
    <li className={joueur.victoire ? 'gagnant' : undefined}>
      <div className="participant">
        <LienJoueur joueur={joueur} />
        <span>{joueur.role}</span>
      </div>
      {(joueur.victoire || etats.length > 0) && (
        <p>
          {joueur.victoire && <b className="marque">{t.victoire}</b>}
          {etats.map((etat, i) => (i > 0 ? etat.toLowerCase() : etat)).join(', ')}
        </p>
      )}
      <Lien texte={t.tuePar} joueurs={joueur.tueurs} />
      <Lien texte={t.couple} joueurs={joueur.amants} />
      <Lien
        texte={t.coupleAmnesique}
        joueurs={joueur.amantAmnesique ? [joueur.amantAmnesique] : []}
      />
      <Lien
        texte={t.coupleMaudit}
        joueurs={joueur.amantMaudit ? [joueur.amantMaudit] : []}
      />
    </li>
  );
};

/** Vainqueurs d'abord, puis du dernier mort au premier. */
const Participants: React.FunctionComponent<{ participants: Participant[] }> = ({
  participants,
}) => {
  const { t } = useLangue();
  const ordre = [...participants].sort(
    (a, b) =>
      Number(b.victoire) - Number(a.victoire) ||
      (b.mort || 1e9) - (a.mort || 1e9),
  );
  return (
    <section className="participants">
      <h2>{t.joueurs}</h2>
      <ul>
        {ordre.map((joueur) => (
          <Fiche key={joueur.uuid} joueur={joueur} />
        ))}
      </ul>
    </section>
  );
};

export default Participants;
