import { useNavigate, useParams } from 'react-router-dom';
import { PlayerDto } from '../games/dto/player.dto';
import PlayerView from './games/PlayerView';
import PlayerInfoStyle from './PlayerInfo.module.css';
import * as React from 'react';
import { Alert, Button, Divider, Pagination, TextField } from '@mui/material';
import PlayerHead from '../utils/PlayerHead';
import { chargerJoueur } from '../donnees/source';

const itemsPerPage = 4;

const PlayerInfo: React.FunctionComponent = () => {
  const { playerUuid, name: nomDemande } = useParams();
  const [name, setName] = React.useState(nomDemande ?? '');
  const [player, setPlayer] = React.useState<PlayerDto>();
  const [error, setError] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const navigate = useNavigate();

  React.useEffect(() => {
    let actif = true;
    setPlayer(undefined);
    setError(false);
    setPage(1);
    if (nomDemande || playerUuid) {
      chargerJoueur({ uuid: playerUuid, nom: nomDemande })
        .then((joueur) => {
          if (!actif) return;
          setPlayer(joueur);
          setName(joueur.name);
        })
        .catch(() => actif && setError(true));
    }
    return () => {
      actif = false;
    };
  }, [nomDemande, playerUuid]);

  const chercher = () => {
    if (name.trim()) navigate(`/player-name/${encodeURIComponent(name.trim())}`);
  };
  const itemOffset = (page - 1) * itemsPerPage;
  const victoires = player?.games.filter((game) => game.winner).length ?? 0;

  return (
    <>
      <Divider>
        <p className={PlayerInfoStyle.player_title}>Rechercher joueur</p>
      </Divider>
      <div className={PlayerInfoStyle.search}>
        <TextField
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && chercher()}
          value={name}
          id="recherche-joueur"
          label="Joueur"
          variant="outlined"
        />
        <Button onClick={chercher}>Chercher</Button>
      </div>
      {error && (
        <Alert severity="error" className={PlayerInfoStyle.alert_player}>
          Joueur Inconnu
        </Alert>
      )}
      {player && (
        <div className={PlayerInfoStyle.player_details}>
          <div className={PlayerInfoStyle.player}>
            <PlayerHead uuid={player.uuid} name={player.name} />
            <p>
              Nombre de Partie(s) <b>{player.games.length}</b>
            </p>
            <p>
              Taux de Victoires{' '}
              <b>
                {((victoires / (player.games.length || 1)) * 100).toFixed(2)}%
              </b>
            </p>
          </div>
          <Divider>
            <p className={PlayerInfoStyle.games_title}>Parties jouées</p>
          </Divider>
          <Pagination
            count={Math.ceil(player.games.length / itemsPerPage)}
            page={page}
            onChange={(_event, page) => setPage(page)}
          />
          <div className={PlayerInfoStyle.games}>
            {player.games
              .slice(itemOffset, itemOffset + itemsPerPage)
              .map((game) => (
                <PlayerView key={game.gameUUID} game={game} />
              ))}
          </div>
        </div>
      )}
    </>
  );
};

export default PlayerInfo;
