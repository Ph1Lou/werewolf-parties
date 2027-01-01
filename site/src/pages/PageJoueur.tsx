import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import ListeParties from '../composants/ListeParties';
import Pages, { usePage } from '../composants/Pages';
import { LienJoueur, Tete } from '../composants/Tete';
import { chargerJoueur } from '../donnees/source';
import { PartieJouee } from '../donnees/vues';
import { useLangue } from '../langues';
import { useChargement } from '../utils/useChargement';
import { useTitre } from '../utils/useTitre';

const PAR_PAGE = 20;
const ROLES = 6;

/** Regroupe des parties et garde, pour chaque groupe, leur nombre et celles que le camp gagne. */
function regrouper(parties: PartieJouee[], cle: (p: PartieJouee) => string | undefined) {
  const groupes = new Map<string, { nb: number; gagnees: number }>();
  for (const partie of parties) {
    const nom = cle(partie);
    if (!nom) continue;
    const groupe = groupes.get(nom) ?? { nb: 0, gagnees: 0 };
    groupe.nb++;
    if (partie.campGagne) groupe.gagnees++;
    groupes.set(nom, groupe);
  }
  return [...groupes].sort((a, b) => b[1].nb - a[1].nb);
}

const PageJoueur: React.FunctionComponent = () => {
  const { playerUuid, name } = useParams();
  const { langue, t, nombre } = useLangue();
  const page = usePage();
  const { donnees: joueur, erreur } = useChargement(
    () => chargerJoueur(langue, { uuid: playerUuid, nom: name }),
    [langue, playerUuid, name],
  );
  useTitre(joueur?.nom);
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
  const enVie = joueur.parties.filter((p) => p.victoire).length;
  const kills = joueur.parties.reduce((somme, p) => somme + p.kills, 0);
  // Sans camp connu, une défaite ne se distingue pas d'une victoire : la partie ne compte pas.
  const situees = joueur.parties.filter((p) => p.sonCamp);
  const gagnees = situees.filter((p) => p.campGagne).length;
  const pourcent = (valeur: number) =>
    nombre(valeur, { style: 'percent', maximumFractionDigits: 0 });
  const parties = (nb: number) => t.nbParties(nombre(nb), nb > 1);
  const roles = regrouper(joueur.parties, (p) => p.role).slice(0, ROLES);
  const camps = regrouper(situees, (p) => p.sonCamp);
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
            {situees.length > 0 && (
              <div>
                <dt>{t.campGagne}</dt>
                <dd>{pourcent(gagnees / situees.length)}</dd>
              </div>
            )}
            <div>
              <dt>{t.enVie}</dt>
              <dd>{pourcent(enVie / (total || 1))}</dd>
            </div>
            <div>
              <dt>{t.killsTotal}</dt>
              <dd>{nombre(kills)}</dd>
            </div>
          </dl>
        </div>
      </div>
      {total > 1 && (
        <>
          <div className="bilans">
            <section>
              <h2>{t.rolesJoues}</h2>
              <ul>
                {roles.map(([role, { nb }]) => (
                  <li key={role}>
                    {role} <span>{parties(nb)}</span>
                  </li>
                ))}
              </ul>
            </section>
            {camps.length > 0 && (
              <section>
                <h2>{t.parCamp}</h2>
                <ul>
                  {camps.map(([camp, { nb, gagnees }]) => (
                    <li key={camp} className={camp}>
                      <b>{t.camps[camp as keyof typeof t.camps]}</b>{' '}
                      <span>
                        {parties(nb)}, {t.gagnees(pourcent(gagnees / nb))}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {joueur.coequipiers.length > 0 && (
              <section>
                <h2>{t.coequipiers}</h2>
                <ul>
                  {joueur.coequipiers.map((autre) => (
                    <li key={autre.uuid}>
                      <LienJoueur joueur={autre} /> <span>{parties(autre.nb)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <p className="note">{t.noteFiche}</p>
        </>
      )}
      <ListeParties
        parties={joueur.parties.slice((page - 1) * PAR_PAGE, page * PAR_PAGE)}
      />
      <Pages total={Math.ceil(total / PAR_PAGE)} />
    </>
  );
};

export default PageJoueur;
