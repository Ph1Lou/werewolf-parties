import { GameDto } from '../dto/game.dto';
import PlayersStyle from './Players.module.css';
import Player from './Player';
import * as React from 'react';
import { Divider } from '@mui/material';
import { toTimeString } from '../../utils/time';

type Props = { game: GameDto };

const Players: React.FunctionComponent<Props> = ({ game }) => (
  <div className={PlayersStyle.block}>
    <Divider>
      <p className={PlayersStyle.title}>
        {game.playersCount} Joueurs - Durée {toTimeString(game.duration)}
      </p>
    </Divider>
    <div className={PlayersStyle.players}>
      {game.players.map((player) => (
        <Player key={player.uuid} player={player} />
      ))}
    </div>
  </div>
);

export default Players;
