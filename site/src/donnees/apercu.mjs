// Aperçu d'un lien partagé (Discord…), partagé par outils/ et par relais/.
import { campVainqueur, traduire } from './noms.mjs';

const proteger = (texte) =>
  String(texte).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
const TITRE = /<title>[^<]*<\/title>/;
const DESCRIPTION = /<meta\s+name="description"[^>]*>/;
const ANCIENS = /\s*<meta\s+property="og:[^>]*>/g;

/** Met l'aperçu d'une page dans le HTML du site. page : { chemin, titre, description, image?, discret? } */
export function habiller(html, page, adresse) {
  if (!TITRE.test(html) || !DESCRIPTION.test(html)) {
    throw new Error('index.html : titre ou description introuvable');
  }
  const t = proteger(page.titre);
  const d = proteger(page.description);
  const balises = [
    `<meta name="description" content="${d}" />`,
    '<meta property="og:site_name" content="WereWolf UHC" />',
    '<meta property="og:type" content="website" />',
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${adresse}/${page.chemin}" />`,
    `<meta property="og:image" content="${proteger(page.image ?? `${adresse}/apercu.png`)}" />`,
    // Les pseudos ne sont pas proposés aux moteurs de recherche.
    ...(page.discret ? ['<meta name="robots" content="noindex" />'] : []),
  ].join('\n    ');
  // Remplacement par fonction : un « $ » dans un nom n'est pas interprété.
  return html
    .replace(ANCIENS, '')
    .replace(TITRE, () => `<title>${t} | WereWolf UHC</title>`)
    .replace(DESCRIPTION, () => balises);
}

export const accord = (nb, mot) => `${nb} ${mot}${nb > 1 ? 's' : ''}`;

const jour = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' });

function temps(secondes) {
  const minutes = Math.round(secondes / 60);
  return minutes < 60
    ? `${minutes} min`
    : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}

/** Aperçu d'une partie au format compact. */
export function apercuPartie(partie, textes) {
  const survivants = partie.joueurs.filter((j) => j[5] & 1).map((j) => j[1]);
  const cites = survivants.slice(0, 8).join(', ');
  const reste = survivants.length - 8;
  return {
    chemin: `game-view/${partie.id}`,
    titre:
      campVainqueur(partie.vainqueur) === 'personne'
        ? 'Partie sans vainqueur'
        : `Victoire : ${traduire(textes, partie.vainqueur)}`,
    description:
      `${partie.nom}, ${jour.format(new Date(partie.date))}. ` +
      `${accord(partie.nb, 'joueur')}, ${temps(partie.duree)}.` +
      (cites ? ` En vie à la fin : ${cites}${reste > 0 ? ` et ${accord(reste, 'autre')}` : ''}.` : ''),
  };
}
