import PlayersAllStyle from './PlayersAll.module.css';
import * as React from 'react';
import { PlayerDto } from '../games/dto/player.dto';
import { Alert, Divider, Pagination } from '@mui/material';
import PlayerHead from '../utils/PlayerHead';
import { chargerJoueurs } from '../donnees/source';

const itemsPerPage = 50;

const PlayersAll: React.FunctionComponent = () => {
  const [players, setPlayers] = React.useState<PlayerDto[]>([]);
  const [pageCount, setPageCount] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    let actif = true;
    chargerJoueurs(page, itemsPerPage)
      .then(({ total, players }) => {
        if (!actif) return;
        setPlayers(players);
        setPageCount(Math.ceil(total / itemsPerPage));
      })
      .catch(() => actif && setError(true));
    return () => {
      actif = false;
    };
  }, [page]);

  return (
    <div className={PlayersAllStyle.all_players}>
      <Divider>
        <p className={PlayersAllStyle.players_title}>Liste des joueurs</p>
      </Divider>
      {error && (
        <Alert severity="error">Une erreur s&apos;est produite</Alert>
      )}
      {pageCount > 0 && (
        <Pagination
          count={pageCount}
          page={page}
          onChange={(_event, page) => setPage(page)}
          className={PlayersAllStyle.pagination}
        />
      )}
      <div className={PlayersAllStyle.players}>
        {players.map((player) => (
          <div key={player.uuid} className={PlayersAllStyle.player}>
            <PlayerHead uuid={player.uuid} name={player.name} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default PlayersAll;
