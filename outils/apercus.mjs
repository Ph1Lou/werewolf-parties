// Une page HTML par partie et par joueur : l'aperçu d'un lien partagé (Discord…) et le titre lu par
// les moteurs de recherche. Le site s'y charge ensuite comme sur n'importe quelle page.
import fs from 'node:fs';
import path from 'node:path';
import { habiller } from '../site/src/donnees/apercu.mjs';

const ADRESSE = (process.env.ADRESSE ?? 'https://werewolf.ph1lou.fr').replace(/\/$/, '');

export function ecrireApercus(dossier, pages) {
  const html = fs.readFileSync(path.join(dossier, 'index.html'), 'utf8');
  for (const page of pages) {
    const fichier = path.join(dossier, `${page.fichier ?? page.chemin}.html`);
    fs.mkdirSync(path.dirname(fichier), { recursive: true });
    fs.writeFileSync(fichier, habiller(html, page, ADRESSE));
  }
  return pages.length;
}
