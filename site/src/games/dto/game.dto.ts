import { PrettyEventDto } from './prettyevent.dto';
import { PlayerInfoDto } from './player_info.dto';

export type GameDto = {
  winnerCamp: string;
  gameUUID: string;
  playersCount: number;
  duration: number;
  name: string;
  date: string;
  players: Array<PlayerInfoDto>;
  prettyEvents: Array<PrettyEventDto>;
};
