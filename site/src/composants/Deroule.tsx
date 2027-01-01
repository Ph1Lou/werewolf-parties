import * as React from 'react';
import { Evenement } from '../donnees/vues';
import { useLangue } from '../langues';
import { horloge } from '../utils/temps';
import { LienJoueur } from './Tete';

type Groupe = { debut?: Evenement; evenements: Evenement[] };

const Deroule: React.FunctionComponent<{ evenements: Evenement[] }> = ({
  evenements,
}) => {
  const { t } = useLangue();
  const [mortsSeules, setMortsSeules] = React.useState(false);

  const groupes: Groupe[] = [{ evenements: [] }];
  for (const evenement of evenements) {
    if (evenement.genre === 'jour' || evenement.genre === 'nuit') {
      groupes.push({ debut: evenement, evenements: [] });
    } else if (!mortsSeules || evenement.genre === 'mort') {
      groupes.at(-1)!.evenements.push(evenement);
    }
  }

  return (
    <section className="deroule">
      <header>
        <h2>{t.deroule}</h2>
        <label>
          <input
            type="checkbox"
            checked={mortsSeules}
            onChange={(e) => setMortsSeules(e.target.checked)}
          />
          {t.mortsSeules}
        </label>
      </header>
      {groupes
        .filter((groupe) => groupe.evenements.length > 0)
        .map(({ debut, evenements }) => (
          <section
            key={debut?.id ?? 'avant'}
            className={`cycle ${debut?.genre ?? 'jour'}`}
          >
            <h3>
              {!debut
                ? t.avant
                : debut.genre === 'jour'
                  ? t.jour(debut.nombre)
                  : t.nuit(debut.nombre)}
            </h3>
            <ol>
              {evenements.map((evenement) => (
                <li key={evenement.id} className={`ton${evenement.ton} ${evenement.genre}`}>
                  <time>{horloge(evenement.temps)}</time>
                  <p>
                    {evenement.morceaux.map((morceau, i) =>
                      typeof morceau === 'string' ? (
                        <React.Fragment key={i}>{morceau}</React.Fragment>
                      ) : (
                        <LienJoueur key={i} joueur={morceau} />
                      ),
                    )}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        ))}
    </section>
  );
};

export default Deroule;
