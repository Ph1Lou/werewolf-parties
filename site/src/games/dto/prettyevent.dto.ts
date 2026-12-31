import { PlayerDto } from './player.dto';

export type PrettyEventDto = {
  id: number;
  /** Texte, ou position d'un joueur dans "players" */
  morceaux: Array<string | number>;
  color: number;
  players: Array<PlayerDto>;
  timer: number;
};
