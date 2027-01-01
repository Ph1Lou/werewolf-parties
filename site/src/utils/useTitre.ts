import * as React from 'react';

/** Titre de l'onglet, et celui qu'un navigateur retient dans l'historique. */
export function useTitre(titre?: string) {
  React.useEffect(() => {
    document.title = titre ? `${titre} | WereWolf UHC` : 'WereWolf UHC';
  }, [titre]);
}
