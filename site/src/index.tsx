import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/jersey-25/latin-400.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import './index.css';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useParams,
} from 'react-router-dom';
import Cadre from './composants/Cadre';
import { FORMAT_UUID } from './donnees/convertir.mjs';
import { Traduction } from './langues';
import Accueil from './pages/Accueil';
import Document from './pages/Document';
import Joueurs from './pages/Joueurs';
import PageJoueur from './pages/PageJoueur';
import PagePartie from './pages/PagePartie';
import Statistiques from './pages/Statistiques';

/** Premières versions du site : /<identifiant> au lieu de /game-view/<identifiant>. */
const AncienLien: React.FunctionComponent = () => {
  const { uuid = '' } = useParams();
  return FORMAT_UUID.test(uuid.toLowerCase()) ? (
    <Navigate to={`/game-view/${uuid}`} replace />
  ) : (
    <Accueil />
  );
};

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <Traduction>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Cadre>
          <Routes>
            <Route path="game-view/:uuid" element={<PagePartie />} />
            <Route path="player-uuid/:playerUuid" element={<PageJoueur />} />
            <Route path="player-name/:name" element={<PageJoueur />} />
            <Route path="player" element={<Navigate to="/players" replace />} />
            <Route path="statistics" element={<Statistiques />} />
            <Route path="players" element={<Joueurs />} />
            <Route path="rules/:cle?" element={<Document adresse="rules" />} />
            <Route path="api/:cle?" element={<Document adresse="api" />} />
            <Route path=":uuid" element={<AncienLien />} />
            <Route path="*" element={<Accueil />} />
          </Routes>
        </Cadre>
      </BrowserRouter>
    </Traduction>
  </React.StrictMode>,
);
