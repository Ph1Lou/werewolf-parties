import * as React from 'react';

/** Liste déroulante dont le premier choix est « tout ». */
const Choix: React.FunctionComponent<{
  nom: string;
  tout: string;
  valeur: string;
  options: [valeur: string, texte: string][];
  changer: (valeur: string) => void;
}> = ({ nom, tout, valeur, options, changer }) => (
  <select aria-label={nom} value={valeur} onChange={(e) => changer(e.target.value)}>
    <option value="">{tout}</option>
    {options.map(([v, texte]) => (
      <option key={v} value={v}>
        {texte}
      </option>
    ))}
  </select>
);

export default Choix;
