import { GameDto } from './game.dto';

/** Une partie vue depuis la fiche d'un joueur. */
export type PlayedGameDto = GameDto & { role: string; winner: boolean };

export type PlayerDto = {
  uuid: string;
  games: PlayedGameDto[];
  name: string;
};
