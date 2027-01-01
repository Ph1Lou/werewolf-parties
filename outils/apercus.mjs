// Une page HTML par partie et par joueur : l'aperçu d'un lien partagé (Discord…) et le titre lu par
// les moteurs de recherche. Le site s'y charge ensuite comme sur n'importe quelle page.
import fs from 'node:fs';
import path from 'node:path';

const ADRESSE = (process.env.ADRESSE ?? 'https://werewolf.ph1lou.fr').replace(/\/$/, '');

const proteger = (texte) =>
  String(texte).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );

/** pages : [{ chemin, titre, description, image?, discret? }] */
export function ecrireApercus(dossier, pages) {
  const modele = fs.readFileSync(path.join(dossier, 'index.html'), 'utf8');
  const titre = /<title>[^<]*<\/title>/;
  const description = /<meta\s+name="description"[^>]*>/;
  const apercu = /\s*<meta\s+property="og:[^>]*>/g;
  if (!titre.test(modele) || !description.test(modele)) {
    throw new Error('index.html : titre ou description introuvable');
  }
  const base = modele.replace(apercu, '');

  const dossiers = new Set();
  for (const page of pages) {
    const t = proteger(page.titre);
    const d = proteger(page.description);
    const balises = [
      `<meta name="description" content="${d}" />`,
      '<meta property="og:site_name" content="WereWolf UHC" />',
      '<meta property="og:type" content="website" />',
      `<meta property="og:title" content="${t}" />`,
      `<meta property="og:description" content="${d}" />`,
      `<meta property="og:url" content="${ADRESSE}/${page.chemin}" />`,
      `<meta property="og:image" content="${proteger(page.image ?? `${ADRESSE}/apercu.png`)}" />`,
      // Les pseudos ne sont pas proposés aux moteurs de recherche.
      ...(page.discret ? ['<meta name="robots" content="noindex" />'] : []),
    ].join('\n    ');
    const fichier = path.join(dossier, `${page.chemin}.html`);
    const parent = path.dirname(fichier);
    if (!dossiers.has(parent)) {
      fs.mkdirSync(parent, { recursive: true });
      dossiers.add(parent);
    }
    // Remplacement par fonction : un « $ » dans un nom n'est pas interprété.
    fs.writeFileSync(
      fichier,
      base
        .replace(titre, () => `<title>${t} | WereWolf UHC</title>`)
        .replace(description, () => balises),
    );
  }
  return pages.length;
}
