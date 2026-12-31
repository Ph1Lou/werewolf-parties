// Prépare les données du site : archive + parties envoyées par le plugin.
// Usage : node outils/assembler.mjs <dossier de sortie> [copie de werewolf-envois]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { convertir } from '../site/src/donnees/convertir.mjs';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sortie = path.resolve(process.argv[2] ?? path.join(racine, 'site/build/donnees'));
const lire = (chemin) => JSON.parse(fs.readFileSync(chemin, 'utf8'));
const ecrire = (chemin, contenu) => {
  const fichier = path.join(sortie, chemin);
  fs.mkdirSync(path.dirname(fichier), { recursive: true });
  fs.writeFileSync(fichier, JSON.stringify(contenu));
};

fs.rmSync(sortie, { recursive: true, force: true });

const parties = new Map();
const archive = path.join(racine, 'donnees/archive/parties');
for (const groupe of fs.existsSync(archive) ? fs.readdirSync(archive) : []) {
  for (const nom of fs.readdirSync(path.join(archive, groupe))) {
    const partie = lire(path.join(archive, groupe, nom));
    parties.set(partie.id, partie);
  }
}
const archivees = parties.size;

// Dépôt des envois du relais (werewolf-envois). Un fichier illisible est signalé et laissé
// de côté : il ne bloque pas les autres. Une partie de l'archive n'est jamais remplacée.
const envois = process.argv[3];
let ignorees = 0;
if (envois) {
  const bannis = path.join(envois, 'bannis.json');
  const origines = new Set(fs.existsSync(bannis) ? lire(bannis).origines : []);
  const dossier = path.join(envois, 'parties');
  const noms = fs.existsSync(dossier) ? fs.readdirSync(dossier) : [];
  for (const nom of noms.filter((n) => n.endsWith('.json'))) {
    try {
      const brut = lire(path.join(dossier, nom));
      if (origines.has(brut.origine)) continue;
      const partie = convertir(brut);
      if (!parties.has(partie.id)) parties.set(partie.id, partie);
    } catch (erreur) {
      ignorees++;
      console.log(`::warning::Partie ignorée (${nom}) : ${erreur.message}`);
    }
  }
}

const liste = [...parties.values()].sort(
  (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
);

const joueurs = new Map();
liste.forEach((partie, position) => {
  ecrire(`parties/${partie.id.slice(0, 2)}/${partie.id}.json`, partie);
  for (const [uuid, nom, role, , , drapeaux] of partie.joueurs) {
    if (!joueurs.has(uuid)) joueurs.set(uuid, [nom, []]);
    const joueur = joueurs.get(uuid);
    if (nom !== 'Inconnu') joueur[0] = nom; // le pseudo le plus récent
    joueur[1].push([position, role, drapeaux & 1]);
  }
});

ecrire(
  'parties.json',
  liste.map((p) => [p.id, p.nom, p.date, p.duree, p.vainqueur, p.nb]),
);

const groupes = {};
for (const [uuid, joueur] of joueurs) {
  (groupes[uuid.slice(0, 2)] ??= {})[uuid] = joueur;
}
for (const [groupe, contenu] of Object.entries(groupes)) {
  ecrire(`joueurs/${groupe}.json`, contenu);
}

const ordre = new Intl.Collator('fr', { sensitivity: 'base' });
ecrire(
  'joueurs.json',
  [...joueurs]
    .map(([uuid, [nom]]) => [nom, uuid])
    .sort((a, b) => ordre.compare(a[0], b[0]) || a[1].localeCompare(b[1])),
);

ecrire('textes.json', lire(path.join(racine, 'donnees/textes.json')));
const tetes = path.join(racine, 'donnees/archive/tetes');
if (fs.existsSync(tetes)) {
  fs.cpSync(tetes, path.join(sortie, 'tetes'), { recursive: true });
}

console.log(
  `${liste.length} parties (${archivees} archivées, ${ignorees} ignorées), ${joueurs.size} joueurs`,
);
