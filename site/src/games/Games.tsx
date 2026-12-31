import {
  Alert,
  createTheme,
  Divider,
  Pagination,
  StyledEngineProvider,
  ThemeProvider,
} from '@mui/material';
import { Navigate, Route, Routes, useParams, useSearchParams } from 'react-router-dom';
import ResponsiveAppBar from '../menu/ResponsiveAppBar';
import PlayerInfo from '../players/PlayerInfo';
import { GameDto } from './dto/game.dto';
import Game from './Game';
import GamesStyle from './Games.module.css';
import GameView from './GameView';
import * as React from 'react';
import { frFR } from '@mui/material/locale';
import PlayersAll from '../players/PlayersAll';
import Footer from '../footer/Footer';
import { chargerListe } from '../donnees/source';
import { FORMAT_UUID } from '../donnees/convertir.mjs';

const itemsPerPage = 8;
const theme = createTheme(
  { palette: { primary: { main: '#787a7cfa' } } },
  frFR,
);

const ListeParties: React.FunctionComponent = () => {
  const [recherche, setRecherche] = useSearchParams();
  const page = Math.max(1, Number(recherche.get('page')) || 1);
  const [games, setGames] = React.useState<GameDto[]>([]);
  const [pageCount, setPageCount] = React.useState(0);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    let actif = true;
    chargerListe(page, itemsPerPage)
      .then(({ total, games }) => {
        if (!actif) return;
        setGames(games);
        setPageCount(Math.ceil(total / itemsPerPage));
      })
      .catch(() => actif && setError(true));
    return () => {
      actif = false;
    };
  }, [page]);

  return (
    <div>
      <Divider>
        <p className={GamesStyle.games_title}>Liste des parties</p>
      </Divider>
      {pageCount > 0 && (
        <Pagination
          count={pageCount}
          page={page}
          onChange={(_event, page) => setRecherche({ page: String(page) })}
        />
      )}
      {error && (
        <Alert severity="error">Une erreur s&apos;est produite</Alert>
      )}
      <div className={GamesStyle.games}>
        {games.map((game) => (
          <Game key={game.gameUUID} {...game} />
        ))}
      </div>
    </div>
  );
};

/** Premières versions du site : /<identifiant> au lieu de /game-view/<identifiant>. */
const AncienLien: React.FunctionComponent = () => {
  const { uuid = '' } = useParams();
  return FORMAT_UUID.test(uuid.toLowerCase()) ? (
    <Navigate to={`/game-view/${uuid}`} replace />
  ) : (
    <ListeParties />
  );
};

const Games: React.FunctionComponent = () => (
  <ThemeProvider theme={theme}>
    <StyledEngineProvider injectFirst>
      <ResponsiveAppBar />
      <Routes>
        <Route path="game-view/:uuid" element={<GameView />} />
        <Route path="player-uuid/:playerUuid" element={<PlayerInfo />} />
        <Route path="player-name/:name" element={<PlayerInfo />} />
        <Route path="player" element={<PlayerInfo />} />
        <Route path="players" element={<PlayersAll />} />
        <Route path=":uuid" element={<AncienLien />} />
        <Route path="*" element={<ListeParties />} />
      </Routes>
      <Footer />
    </StyledEngineProvider>
  </ThemeProvider>
);

export default Games;
