import * as React from 'react';
import { Link } from 'react-router-dom';
import { adresseTete } from '../donnees/source';
import PlayerHeadStyle from './PlayerHead.module.css';

type Props = { uuid: string; name: string };

const PlayerHead: React.FunctionComponent<Props> = ({ uuid, name }) => {
  // Têtes archivées, sinon service public, sinon rien.
  const [essai, setEssai] = React.useState(0);
  const adresses = [
    adresseTete(uuid),
    `https://mc-heads.net/avatar/${uuid}/16`,
  ];
  React.useEffect(() => setEssai(0), [uuid]);

  return (
    <Link
      className={`${PlayerHeadStyle.player_info} ${PlayerHeadStyle.player_name}`}
      to={`/player-uuid/${uuid}`}
      onClick={(event) => event.stopPropagation()}
    >
      {name}
      {essai < adresses.length && (
        <img
          className={PlayerHeadStyle.head}
          src={adresses[essai]}
          alt=""
          loading="lazy"
          onError={() => setEssai(essai + 1)}
        />
      )}
    </Link>
  );
};

export default PlayerHead;
