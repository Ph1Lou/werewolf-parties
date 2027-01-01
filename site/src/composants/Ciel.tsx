import * as React from 'react';
import { Link } from 'react-router-dom';
import { Partie } from '../donnees/vues';
import { useLangue } from '../langues';
import { horloge } from '../utils/temps';
import { Tete } from './Tete';

const TETE = 26;
/** Demi-largeur d'une longue étiquette : plus près du bord, elle s'aligne sur la tête. */
const MARGE = 130;

/** Jours et nuits de la partie, avec la tête de chaque mort à l'heure de sa mort. */
const Ciel: React.FunctionComponent<{ partie: Partie }> = ({ partie }) => {
  const { t } = useLangue();
  const cadre = React.useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = React.useState(0);

  React.useLayoutEffect(() => {
    const element = cadre.current!;
    const observateur = new ResizeObserver(() => setLargeur(element.clientWidth));
    observateur.observe(element);
    setLargeur(element.clientWidth);
    return () => observateur.disconnect();
  }, []);

  const fin = Math.max(
    partie.duree,
    ...partie.evenements.map((e) => e.temps),
    1,
  );
  const cycles = partie.evenements.filter(
    (e) => e.genre === 'jour' || e.genre === 'nuit',
  );
  const pas = (temps: number) => (temps / fin) * 100;

  // Deux morts rapprochées s'empilent au lieu de se cacher.
  const rangees: number[] = [];
  const morts = partie.participants
    .filter((p) => !p.victoire && p.mort > 0)
    .sort((a, b) => a.mort - b.mort)
    .map((joueur) => {
      const x = Math.min((joueur.mort / fin) * largeur, largeur - TETE);
      let rangee = rangees.findIndex((occupee) => occupee <= x);
      if (rangee < 0) rangee = rangees.length;
      rangees[rangee] = x + TETE + 2;
      const cote = x < MARGE ? 'debut' : x > largeur - MARGE ? 'fin' : '';
      return { joueur, x, rangee, cote };
    });

  return (
    <section className="ciel" aria-label={t.morts}>
      <div
        ref={cadre}
        className="ciel-morts"
        style={{ height: Math.max(1, rangees.length) * (TETE + 2) + 6 }}
      >
        {largeur > 0 &&
          morts.map(({ joueur, x, rangee, cote }) => (
            <Link
              key={joueur.uuid}
              to={`/player-uuid/${joueur.uuid}`}
              aria-label={`${t.mortDe(joueur.nom, horloge(joueur.mort))} (${joueur.role})`}
              style={{ insetInlineStart: x, bottom: rangee * (TETE + 2) + 6 }}
            >
              <Tete uuid={joueur.uuid} />
              <span className={`ciel-etiquette ${cote}`}>
                <bdi>{joueur.nom}</bdi>
                <small>
                  {horloge(joueur.mort)} · <bdi>{joueur.role}</bdi>
                </small>
              </span>
            </Link>
          ))}
      </div>
      <div className="ciel-bande" aria-hidden="true">
        {cycles.map((cycle, i) => (
          <span
            key={cycle.id}
            className={cycle.genre}
            style={{
              insetInlineStart: `${pas(cycle.temps)}%`,
              width: `${pas((cycles[i + 1]?.temps ?? fin) - cycle.temps)}%`,
            }}
          >
            {cycle.genre === 'jour' && cycle.nombre}
          </span>
        ))}
      </div>
    </section>
  );
};

export default Ciel;
