import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLangue } from '../langues';

/** Numéro de page gardé dans l'adresse : le retour du navigateur y revient. */
export function usePage(): number {
  const [recherche] = useSearchParams();
  return Math.max(1, Math.floor(Number(recherche.get('page'))) || 1);
}

const Pages: React.FunctionComponent<{ total: number }> = ({ total }) => {
  const { t, nombre } = useLangue();
  const [recherche, setRecherche] = useSearchParams();
  const page = usePage();
  if (total <= 1) return null;

  const aller = (cible: number) => {
    const suite = new URLSearchParams(recherche);
    suite.set('page', String(cible));
    setRecherche(suite);
    window.scrollTo(0, 0);
  };
  return (
    <nav className="pages" aria-label={t.pages}>
      <button disabled={page <= 1} onClick={() => aller(page - 1)}>
        {t.precedente}
      </button>
      <span>{t.page(nombre(page), nombre(total))}</span>
      <button disabled={page >= total} onClick={() => aller(page + 1)}>
        {t.suivante}
      </button>
    </nav>
  );
};

export default Pages;
