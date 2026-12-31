import { Button, Card, CardActions, CardContent } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { PlayedGameDto } from '../../games/dto/player.dto';
import { toTimeString } from '../../utils/time';
import PlayerViewStyle from './PlayerView.module.css';
import * as React from 'react';
type Props = { game: PlayedGameDto };

const PlayerView: React.FunctionComponent<Props> = ({ game }) => {
  const navigate = useNavigate();

  return (
    <Card className={PlayerViewStyle.card}>
      <CardContent>
        <h4>
          <b>{game.name}</b>
        </h4>
        <p>Nombre de Joueurs : {game.playersCount}</p>
        <p>Rôle : {game.role}</p>
        {game.winner && <p>Victoire ♕</p>}
        <p>Durée : {toTimeString(game.duration)}</p>
        <p>Date : {new Date(game.date).toLocaleString('fr-FR')}</p>
      </CardContent>
      <CardActions>
        <Button
          onClick={() =>
            navigate(`/game-view/${game.gameUUID}`)
          }
        >
          Détails Partie
        </Button>
      </CardActions>
    </Card>
  );
};

export default PlayerView;
