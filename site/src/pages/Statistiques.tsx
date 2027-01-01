import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Choix from '../composants/Choix';
import { chargerStatistiques } from '../donnees/source';
import { BilanRole } from '../donnees/vues';
import { useLangue } from '../langues';
import { useChargement } from '../utils/useChargement';
import { useTitre } from '../utils/useTitre';

const MINIMUM = 50;

type Colonne = 'nom' | 'parties' | 'campGagne' | 'enVie' | 'kills';

const Statistiques: React.FunctionComponent = () => {
  const { langue, t, nombre } = useLangue();
  useTitre(t.statistiques);
  const [parametres, setParametres] = useSearchParams();
  const annee = parametres.get('year') ?? '';
  const camp = parametres.get('side') ?? '';
  const [tri, setTri] = React.useState<{ colonne: Colonne; croissant: boolean }>({
    colonne: 'parties',
    croissant: false,
  });
  const { donnees, erreur } = useChargement(
    () => chargerStatistiques(langue, annee),
    [langue, annee],
  );

  const choisir = (cle: string) => (valeur: string) => {
    const suite = new URLSearchParams(parametres);
    if (valeur) suite.set(cle, valeur);
    else suite.delete(cle);
    setParametres(suite, { replace: true });
  };
  const pourcent = (valeur: number, decimales = 0) =>
    nombre(valeur, { style: 'percent', maximumFractionDigits: decimales });

  const comparer = (a: BilanRole, b: BilanRole) => {
    const sens = tri.croissant ? 1 : -1;
    if (tri.colonne === 'nom') return sens * a.nom.localeCompare(b.nom, langue);
    const x = a[tri.colonne];
    const y = b[tri.colonne];
    // Les rôles sans valeur restent en bas, quel que soit le sens.
    if (x === undefined || y === undefined) {
      return Number(x === undefined) - Number(y === undefined);
    }
    return sens * (x - y);
  };
  const roles = (donnees?.roles ?? [])
    .filter((r) => r.parties >= MINIMUM && (!camp || r.camp === camp))
    .sort(comparer);

  const entete = (colonne: Colonne, texte: string) => {
    const actif = tri.colonne === colonne;
    return (
      <th
        scope="col"
        className={colonne}
        aria-sort={actif ? (tri.croissant ? 'ascending' : 'descending') : undefined}
      >
        <button
          onClick={() =>
            setTri({ colonne, croissant: actif ? !tri.croissant : colonne === 'nom' })
          }
        >
          {texte}
          <span aria-hidden="true">{actif ? (tri.croissant ? ' ▲' : ' ▼') : ''}</span>
        </button>
      </th>
    );
  };

  return (
    <>
      <h1>{t.statistiques}</h1>
      {erreur && <p role="alert">{t.erreur}</p>}
      {donnees && (
        <>
          <div className="filtres">
            <Choix
              nom={t.annee}
              tout={t.toutesAnnees}
              valeur={annee}
              options={donnees.annees.map((a) => [a, a])}
              changer={choisir('year')}
            />
          </div>
          <section className="bloc">
            <h2>{t.quiGagne}</h2>
            <p className="note">{t.surParties(nombre(donnees.total))}</p>
            <ul className="barres">
              {donnees.vainqueurs.map(({ camp: gagnant, nb }) => {
                const suite = new URLSearchParams({ side: gagnant });
                if (annee) suite.set('year', annee);
                return (
                  <li key={gagnant} className={gagnant}>
                    <Link to={`/?${suite}`}>{t.camps[gagnant]}</Link>
                    <span className="barre" aria-hidden="true">
                      <span style={{ width: `${(nb / (donnees.total || 1)) * 100}%` }} />
                    </span>
                    <b>{pourcent(nb / (donnees.total || 1), 1)}</b>
                    <span className="effectif">{t.nbParties(nombre(nb), nb > 1)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="bloc">
            <h2>{t.lesRoles}</h2>
            <p className="note">{t.noteRoles(MINIMUM)}</p>
            <div className="filtres">
              <Choix
                nom={t.parCamp}
                tout={t.tousCamps}
                valeur={camp}
                options={(['village', 'loups', 'solitaire'] as const).map((c) => [
                  c,
                  t.camps[c],
                ])}
                changer={choisir('side')}
              />
            </div>
            <table className="roles">
              <thead>
                <tr>
                  {entete('nom', t.role)}
                  {entete('parties', t.foisJoue)}
                  {entete('campGagne', t.campGagne)}
                  {entete('enVie', t.enVie)}
                  {entete('kills', t.killsPartie)}
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => {
                  const suite = new URLSearchParams({ role: role.cle });
                  if (annee) suite.set('year', annee);
                  return (
                    <tr key={role.cle} className={role.camp}>
                      <th scope="row">
                        <Link to={`/?${suite}`}>{role.nom}</Link>
                      </th>
                      <td>{nombre(role.parties)}</td>
                      <td>{role.campGagne === undefined ? '–' : pourcent(role.campGagne)}</td>
                      <td>{pourcent(role.enVie)}</td>
                      <td className="kills">
                        {nombre(role.kills, {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </>
      )}
    </>
  );
};

export default Statistiques;
