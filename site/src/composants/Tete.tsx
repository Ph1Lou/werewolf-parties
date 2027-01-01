import * as React from 'react';
import { Link } from 'react-router-dom';
import { adresseTete } from '../donnees/source';
import { Joueur } from '../donnees/vues';

/** Tête Minecraft : archivée, sinon service public, sinon carré vide. */
export const Tete: React.FunctionComponent<{ uuid: string }> = ({ uuid }) => {
  const [essai, setEssai] = React.useState(0);
  React.useEffect(() => setEssai(0), [uuid]);
  const adresses = [adresseTete(uuid), `https://mc-heads.net/avatar/${uuid}/16`];

  return essai < adresses.length ? (
    <img
      className="tete"
      src={adresses[essai]}
      alt=""
      loading="lazy"
      onError={() => setEssai(essai + 1)}
    />
  ) : (
    <span className="tete" />
  );
};

export const LienJoueur: React.FunctionComponent<{ joueur: Joueur }> = ({
  joueur,
}) => (
  <Link className="joueur" to={`/player-uuid/${joueur.uuid}`}>
    <Tete uuid={joueur.uuid} />
    <bdi>{joueur.nom}</bdi>
  </Link>
);
