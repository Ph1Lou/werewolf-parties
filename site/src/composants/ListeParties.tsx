import * as React from 'react';
import { Link } from 'react-router-dom';
import { PartieJouee, ResumePartie } from '../donnees/vues';
import { useLangue } from '../langues';
import { duree } from '../utils/temps';

/** Un carré par tranche de cinq minutes : un jour, une nuit, un jour… */
const Cycles: React.FunctionComponent<{ secondes: number }> = ({ secondes }) => (
  <span
    className="cycles"
    aria-hidden="true"
    style={{ '--n': Math.min(48, Math.max(1, Math.ceil(secondes / 300))) } as React.CSSProperties}
  />
);

const estJouee = (p: ResumePartie | PartieJouee): p is PartieJouee => 'role' in p;

const Ligne: React.FunctionComponent<{ partie: ResumePartie | PartieJouee }> = ({
  partie,
}) => {
  const { t, date } = useLangue();
  return (
    <li>
      <Link className={`partie ${partie.camp}`} to={`/game-view/${partie.id}`}>
        <span className="partie-vainqueur">{partie.vainqueur}</span>
        <span className="partie-nom">
          <bdi>{partie.nom}</bdi>
        </span>
        {estJouee(partie) && (
          <span className="partie-role">
            {partie.role}
            {(partie.victoire || partie.campGagne) && (
              <b className="marque">{partie.victoire ? t.victoire : t.victoireCamp}</b>
            )}
          </span>
        )}
        <span className="partie-duree">
          <Cycles secondes={partie.duree} />
          <bdi>{duree(partie.duree)}</bdi>
        </span>
        <span className="partie-nb">{t.nbJoueurs(partie.nb)}</span>
        <time dateTime={partie.date}>
          {date(partie.date, {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </time>
      </Link>
    </li>
  );
};

const ListeParties: React.FunctionComponent<{
  parties: (ResumePartie | PartieJouee)[];
}> = ({ parties }) => {
  const { date } = useLangue();
  const mois = new Map<string, (ResumePartie | PartieJouee)[]>();
  for (const partie of parties) {
    const titre = date(partie.date, { month: 'long', year: 'numeric' });
    mois.set(titre, [...(mois.get(titre) ?? []), partie]);
  }
  return (
    <>
      {[...mois].map(([titre, groupe]) => (
        <section key={titre} className="mois">
          <h2>{titre}</h2>
          <ul>
            {groupe.map((partie) => (
              <Ligne key={partie.id} partie={partie} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
};

export default ListeParties;
