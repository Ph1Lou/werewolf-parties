// Règles du jeu et documentation de l'API : leurs textes restent dans les dépôts WereWolfPlugin et
// WereWolfAPI (dossier docs/, menu dans zensical*.toml). Ici, ils deviennent des pages du site.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

/** Chaque langue a son menu dans zensical.<langue>.toml, sauf le français : zensical.toml. */
const configurations = (...langues) =>
  Object.fromEntries(langues.map((l) => [l, l === 'fr' ? 'zensical.toml' : `zensical.${l}.toml`]));

/** adresse : début du chemin sur le site. Les fichiers de la première langue donnent les adresses. */
const DOCUMENTS = [
  {
    adresse: 'rules',
    depot: 'WereWolfPlugin',
    configurations: configurations('en', 'fr', 'it', 'es', 'de', 'pt', 'ru', 'ar', 'zh'),
  },
  {
    adresse: 'api',
    depot: 'WereWolfAPI',
    configurations: configurations('fr', 'en', 'it', 'es', 'de', 'pt', 'ru', 'ar', 'zh'),
  },
];

const echapper = (texte) =>
  texte.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const texteSeul = (html) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39);/g, (_, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[c]);

/** Mêmes ancres que Zensical : « Rôle des morts » devient « role-des-morts ». */
const ancre = (texte) =>
  texte
    .normalize('NFKD')
    .replace(/[^\x00-\x7f]/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, '-');

function lireConfiguration(fichier) {
  const toml = fs.readFileSync(fichier, 'utf8');
  const valeur = (cle) => toml.match(new RegExp(`^${cle} = "(.*)"$`, 'm'))?.[1];
  const nav = toml.match(/^nav = \[\n([\s\S]*?)^\]/m)?.[1] ?? '';
  return {
    titre: valeur('site_name'),
    description: valeur('site_description'),
    dossier: valeur('docs_dir') ?? 'docs',
    modifier: `${valeur('repo_url')}/${valeur('edit_uri')}`,
    menu: [...nav.matchAll(/\{ "(.+?)" = "(.+?)" \}/g)].map(([, titre, nom]) => ({ titre, nom })),
  };
}

/** Une page Markdown, avec les encadrés « !!! info "Titre" » de Zensical. */
function convertirPage(Marked, markdown, lien) {
  const sommaire = [];
  const ancres = new Map();
  let titre = '';
  const marked = new Marked({
    extensions: [
      {
        name: 'encadre',
        level: 'block',
        start: (source) => source.match(/^!!! /m)?.index,
        tokenizer(source) {
          const trouve = /^!!! (\w+)(?: "(.*)")?\n((?: {4}.*(?:\n|$)|[ \t]*\n(?= {4}))+)/.exec(source);
          if (!trouve) return undefined;
          const [raw, genre, intitule = '', corps] = trouve;
          return {
            type: 'encadre',
            raw,
            genre,
            intitule,
            tokens: this.lexer.blockTokens(corps.replace(/^ {4}/gm, '')),
          };
        },
        renderer({ genre, intitule, tokens }) {
          const entete = intitule && `<p class="encadre-titre">${echapper(intitule)}</p>`;
          return `<aside class="encadre ${genre}">${entete}${this.parser.parse(tokens)}</aside>`;
        },
      },
    ],
    renderer: {
      heading({ tokens, depth }) {
        // « ## Bâtiments { #batiments } » : l'ancre est donnée à la fin du titre.
        const entier = this.parser.parseInline(tokens);
        const choisie = entier.match(/\s*\{\s*#([\w-]+)\s*\}\s*$/);
        const html = choisie ? entier.slice(0, choisie.index) : entier;
        const texte = texteSeul(html);
        if (depth === 1) {
          titre = texte;
          return ''; // affiché par le site
        }
        const base = choisie?.[1] ?? ancre(texte);
        const deja = ancres.get(base) ?? 0;
        ancres.set(base, deja + 1);
        const id = deja ? `${base}_${deja}` : base;
        if (depth === 2) sommaire.push([id, texte]);
        return `<h${depth} id="${id}">${html}</h${depth}>`;
      },
      link({ href, tokens }) {
        return `<a href="${echapper(lien(href))}">${this.parser.parseInline(tokens)}</a>`;
      },
      table(jeton) {
        const ligne = (cellules, balise) =>
          `<tr>${cellules.map((c) => `<${balise}>${this.parser.parseInline(c.tokens)}</${balise}>`).join('')}</tr>`;
        return (
          `<div class="tableau"><table><thead>${ligne(jeton.header, 'th')}</thead>` +
          `<tbody>${jeton.rows.map((r) => ligne(r, 'td')).join('')}</tbody></table></div>`
        );
      },
    },
  });
  const html = marked.parse(markdown);
  const resume = texteSeul(html.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? '').replace(/\s+/g, ' ').trim();
  return { titre, html, sommaire, resume, ancres: [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]) };
}

/**
 * Écrit documents/<adresse>.<langue>.json et renvoie les aperçus de liens.
 * sources : dossier qui contient les dépôts WereWolfPlugin et WereWolfAPI.
 */
export function ecrireDocuments({ racine, sources, ecrire, base }) {
  const { Marked } = createRequire(path.join(racine, 'site/package.json'))('marked');
  const apercus = [];
  for (const { adresse, depot, configurations } of DOCUMENTS) {
    const dossier = path.join(sources, depot);
    if (!fs.existsSync(dossier)) {
      // En ligne, mieux vaut garder le site précédent que publier sans les règles.
      if (process.env.CI) throw new Error(`${dossier} est absent`);
      console.log(`${depot} absent de ${sources} : /${adresse} sera vide`);
      continue;
    }
    let reference;
    for (const [langue, fichier] of Object.entries(configurations)) {
      const { menu, modifier, ...site } = lireConfiguration(path.join(dossier, fichier));
      if (!menu.length) throw new Error(`${depot}/${fichier} : menu illisible`);
      // Même adresse dans toutes les langues : la énième page du menu est la même page.
      reference ??= menu.map(({ nom }) => nom.replace(/\.md$/, '').replace(/^index$/, ''));
      if (menu.length !== reference.length) {
        console.log(`::warning::${depot}/${fichier} : ${menu.length} pages au lieu de ${reference.length}`);
      }
      const cles = menu.map(({ nom }, i) => reference[i] ?? nom.replace(/\.md$/, ''));
      const chemin = (cle) => `${base}${adresse}${cle && `/${cle}`}`;
      const liens = [];

      const pages = menu.map(({ titre: court, nom }, i) => {
        const lien = (href) => {
          if (/^[a-z]+:/i.test(href)) return href;
          const [cible, signet] = href.split('#');
          const position = cible ? menu.findIndex((page) => page.nom === cible) : i;
          if (position < 0) {
            console.log(`::warning::${depot}, ${nom} : page ${cible} introuvable`);
            return modifier.replace('/edit/', '/blob/') + cible;
          }
          if (signet) liens.push([nom, position, signet]);
          return chemin(cles[position]) + (signet ? `#${signet}` : '');
        };
        const markdown = fs
          .readFileSync(path.join(dossier, site.dossier, nom), 'utf8')
          .replace(/\r\n/g, '\n');
        return {
          cle: cles[i],
          court,
          modifier: modifier + nom,
          ...convertirPage(Marked, markdown, lien),
        };
      });
      for (const [nom, position, signet] of liens) {
        if (!pages[position].ancres.includes(signet)) {
          console.log(`::warning::${depot}, ${nom} : titre #${signet} introuvable`);
        }
      }
      ecrire(
        `documents/${adresse}.${langue}.json`,
        pages.map(({ ancres, resume, ...page }) => page),
      );
      if (langue !== 'fr') continue;
      for (const { cle, titre, resume } of pages) {
        apercus.push({
          chemin: cle ? `${adresse}/${cle}` : adresse,
          fichier: cle ? undefined : `${adresse}/index`,
          titre: cle ? titre : site.titre,
          description: cle ? resume : site.description,
        });
      }
    }
  }
  return apercus;
}
