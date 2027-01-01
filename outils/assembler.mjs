// Prépare les données du site : archive + parties envoyées par le plugin.
// Usage : node outils/assembler.mjs <dossier de sortie>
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

// Parties déposées par le relais. Un fichier illisible est signalé et laissé de côté : il ne
// bloque pas les autres. Une partie de l'archive n'est jamais remplacée.
const origines = new Set(lire(path.join(racine, 'bannis.json')).origines);
const depot = path.join(racine, 'parties');
let ignorees = 0;
for (const nom of fs.existsSync(depot) ? fs.readdirSync(depot) : []) {
  if (!nom.endsWith('.json')) continue;
  try {
    const brut = lire(path.join(depot, nom));
    if (origines.has(brut.origine)) continue;
    const partie = convertir(brut);
    if (!parties.has(partie.id)) parties.set(partie.id, partie);
  } catch (erreur) {
    ignorees++;
    console.log(`::warning file=parties/${nom}::Partie ignorée : ${erreur.message}`);
  }
}

const liste = [...parties.values()].sort(
  (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
);

// Pseudos actuels d'après Mojang (outils/joueurs.mjs). Une partie plus récente que la
// vérification donne un pseudo plus à jour.
const fichierProfils = path.join(racine, 'donnees/profils.json');
const profils = fs.existsSync(fichierProfils)
  ? lire(fichierProfils)
  : { verifie: '', joueurs: {} };
const pseudos = new Map(
  Object.entries(profils.joueurs).map(([uuid, [nom]]) => [uuid, nom]),
);
const anciens = new Map();
for (const partie of liste) {
  for (const [uuid, nom] of partie.joueurs) {
    if (nom === 'Inconnu') continue;
    if (!anciens.has(uuid)) anciens.set(uuid, new Set());
    anciens.get(uuid).add(nom);
    if (partie.date > profils.verifie || !profils.joueurs[uuid]) {
      pseudos.set(uuid, nom); // le pseudo le plus récent
    }
  }
}

const joueurs = new Map();
liste.forEach((partie, position) => {
  for (const joueur of partie.joueurs) {
    joueur[1] = pseudos.get(joueur[0]) ?? joueur[1];
  }
  ecrire(`parties/${partie.id.slice(0, 2)}/${partie.id}.json`, partie);
  for (const [uuid, nom, role, , , drapeaux] of partie.joueurs) {
    if (!joueurs.has(uuid)) joueurs.set(uuid, [nom, []]);
    const joueur = joueurs.get(uuid);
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
    // Les anciens pseudos servent à la recherche et aux anciens liens.
    .map(([uuid, [nom]]) => [
      nom,
      uuid,
      ...[...(anciens.get(uuid) ?? [])].filter((ancien) => ancien !== nom),
    ])
    .sort((a, b) => ordre.compare(a[0], b[0]) || a[1].localeCompare(b[1])),
);

// Une phrase ou un nom absent d'une traduction s'affiche en français.
const textes = lire(path.join(racine, 'donnees/textes.json'));
ecrire('textes.fr.json', textes);
for (const langue of ['en', 'it']) {
  const { phrases, traductions } = lire(
    path.join(racine, `donnees/textes.${langue}.json`),
  );
  ecrire(`textes.${langue}.json`, {
    ...textes,
    phrases: Object.fromEntries(
      Object.entries(textes.phrases).map(([cle, [phrase, couleur]]) => [
        cle,
        [phrases[cle] ?? phrase, couleur],
      ]),
    ),
    traductions: { ...textes.traductions, ...traductions },
  });
}
const tetes = path.join(racine, 'donnees/archive/tetes');
if (fs.existsSync(tetes)) {
  fs.cpSync(tetes, path.join(sortie, 'tetes'), { recursive: true });
}

console.log(
  `${liste.length} parties (${archivees} archivées, ${ignorees} ignorées), ${joueurs.size} joueurs`,
);
