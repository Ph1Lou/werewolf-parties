import { PlayerDto } from './player.dto';

export type PlayerInfoDto = {
  roleTranslation: string;
  /** undefined = tué par l'environnement (PVE) */
  killersPlayer: Array<PlayerDto | undefined>;
  loversPlayer: Array<PlayerDto>;
  uuid: string;
  deathTime: number;
  nbKill: number;
  infected: boolean;
  solitary: boolean;
  name: string;
  amnesiacLoverPlayer?: PlayerDto;
  cursedLoverPlayer?: PlayerDto;
  winner: boolean;
};
