import * as React from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { chargerDocument } from '../donnees/source';
import { Langue, sens, useLangue } from '../langues';
import { useChargement } from '../utils/useChargement';
import { useTitre } from '../utils/useTitre';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Langues des règles, dans le dépôt WereWolfPlugin. Les autres les affichent en anglais. */
const LANGUES_REGLES: Langue[] = ['fr', 'en', 'it'];

/** Règles du jeu (/rules) et documentation de l'API (/api), préparées par outils/documents.mjs. */
const Document: React.FunctionComponent<{ adresse: 'rules' | 'api' }> = ({
  adresse,
}) => {
  const { langue, t } = useLangue();
  const { cle = '' } = useParams();
  const { hash } = useLocation();
  const naviguer = useNavigate();
  // La documentation de l'API n'existe qu'en français.
  const langueTexte =
    adresse === 'api' ? 'fr' : LANGUES_REGLES.includes(langue) ? langue : 'en';
  const { donnees: pages, erreur } = useChargement(
    () => chargerDocument(adresse, langueTexte),
    [adresse, langueTexte],
  );
  const nom = adresse === 'api' ? t.api : t.regles;
  const position = pages?.findIndex((p) => p.cle === cle) ?? -1;
  const page = pages?.[position];
  useTitre(page && cle ? page.titre : nom);

  // Le texte arrive après la page : le navigateur ne trouve pas le titre visé tout seul.
  React.useEffect(() => {
    if (page && hash) {
      document
        .getElementById(decodeURIComponent(hash.slice(1)))
        ?.scrollIntoView();
    }
  }, [page, hash]);

  /** Les liens du texte vers une autre page du site s'ouvrent sans tout recharger. */
  const suivre = (e: React.MouseEvent) => {
    const lien = (e.target as Element).closest('a');
    if (
      !lien ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;
    if (lien.origin !== window.location.origin) return;
    e.preventDefault();
    naviguer(lien.pathname.slice(BASE.length) + lien.hash);
  };

  const chemin = (autre: string) => `/${adresse}${autre && `/${autre}`}`;
  const avant = pages?.[position - 1];
  const apres = position >= 0 ? pages?.[position + 1] : undefined;

  return (
    <div className="document">
      {pages && (
        <nav className="document-menu" aria-label={nom}>
          <ul>
            {pages.map((p) => (
              <li key={p.cle}>
                <Link
                  to={chemin(p.cle)}
                  aria-current={p === page ? 'page' : undefined}
                >
                  {p.court}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <article lang={langueTexte} dir={sens(langueTexte)}>
        {erreur && <p role="alert">{t.erreur}</p>}
        {pages && !page && <p role="alert">{t.pageIntrouvable}</p>}
        {page && (
          <>
            {langueTexte !== langue && (
              <p className="note" lang={langue} dir={sens(langue)}>
                {adresse === 'api' ? t.enFrancais : t.reglesEnAnglais}
              </p>
            )}
            <h1>{page.titre}</h1>
            {page.sommaire.length > 2 && (
              <details className="sommaire" key={page.cle}>
                <summary lang={langue}>{t.surCettePage}</summary>
                <ul>
                  {page.sommaire.map(([id, titre]) => (
                    <li key={id}>
                      <Link to={`#${id}`}>{titre}</Link>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <div
              className="texte"
              onClick={suivre}
              dangerouslySetInnerHTML={{ __html: page.html }}
            />
            <p className="document-suite">
              {avant && <Link to={chemin(avant.cle)}>← {avant.court}</Link>}
              {apres && <Link to={chemin(apres.cle)}>{apres.court} →</Link>}
            </p>
            <p className="note" lang={langue} dir={sens(langue)}>
              <a href={page.modifier}>{t.corriger}</a>
            </p>
          </>
        )}
      </article>
    </div>
  );
};

export default Document;
