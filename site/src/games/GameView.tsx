import { useParams } from 'react-router-dom';
import { Alert } from '@mui/material';
import { chargerPartie } from '../donnees/source';
import Details from './details/Details';
import { GameDto } from './dto/game.dto';
import GameViewStyle from './GameView.module.css';
import Players from './players/Players';
import * as React from 'react';

const GameView: React.FunctionComponent = () => {
  const { uuid = '' } = useParams();
  const [game, setGame] = React.useState<GameDto>();
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    let actif = true;
    setGame(undefined);
    setError(false);
    chargerPartie(uuid)
      .then((partie) => actif && setGame(partie))
      .catch(() => actif && setError(true));
    return () => {
      actif = false;
    };
  }, [uuid]);

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        Partie introuvable. Si elle vient de se terminer, réessayez dans deux
        minutes.
      </Alert>
    );
  }
  if (!game) return null;
  return (
    <main className={GameViewStyle.game_view}>
      <Details key={game.gameUUID} game={game} />
      <Players game={game} />
    </main>
  );
};

export default GameView;
