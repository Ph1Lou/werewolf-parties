import * as React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Logo from '../img/logo.webp';
import { Langue, LANGUES, useLangue } from '../langues';

const DISCORD = 'https://discord.gg/cUPvgEXuh5';
export const TELECHARGEMENT =
  'https://www.spigotmc.org/resources/loup-garou-uhc-werewolf-uhc.73113/';

const Cadre: React.FunctionComponent<React.PropsWithChildren> = ({ children }) => {
  const { langue, changer, t } = useLangue();
  const { pathname, hash } = useLocation();
  React.useEffect(() => {
    // Sans accolades, React recevrait la promesse que renvoie scrollTo dans les Chrome récents, et planterait.
    // Un lien vers un titre (#…) choisit lui-même sa position : voir pages/Document.tsx.
    if (!hash) window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <header className="entete">
        <Link to="/" className="enseigne">
          <img src={Logo} alt="" width="40" height="40" />
          WereWolf UHC
        </Link>
        <nav>
          <NavLink to="/" end className={/^\/game-view/.test(pathname) ? 'active' : undefined}>
            {t.parties}
          </NavLink>
          <NavLink to="/players" className={/^\/player/.test(pathname) ? 'active' : undefined}>
            {t.joueurs}
          </NavLink>
          <NavLink to="/statistics">{t.statistiques}</NavLink>
          <NavLink to="/rules">{t.regles}</NavLink>
          <a href={DISCORD}>Discord</a>
        </nav>
        <select
          aria-label={t.langue}
          value={langue}
          onChange={(e) => changer(e.target.value as Langue)}
        >
          {Object.entries(LANGUES).map(([code, nom]) => (
            <option key={code} value={code} lang={code}>
              {nom}
            </option>
          ))}
        </select>
      </header>
      <main>{children}</main>
      <footer className="pied">
        <Link to="/api">{t.api}</Link>
        <a href={TELECHARGEMENT}>{t.telecharger}</a>
      </footer>
    </>
  );
};

export default Cadre;
