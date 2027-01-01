// Prépare les données du site : archive + parties envoyées par le plugin.
// Usage : node outils/assembler.mjs <dossier de sortie>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { convertir } from '../site/src/donnees/convertir.mjs';
import { campVainqueur, traduire } from '../site/src/donnees/noms.mjs';
import { ecrireApercus } from './apercus.mjs';
import { calculer, situer } from './statistiques.mjs';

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

const textes = lire(path.join(racine, 'donnees/textes.json'));
const camps = lire(path.join(racine, 'donnees/camps.json'));
const CAMPS = [null, 'village', 'loups', 'solitaire'];

const joueurs = new Map();
liste.forEach((partie, position) => {
  for (const joueur of partie.joueurs) {
    joueur[1] = pseudos.get(joueur[0]) ?? joueur[1];
  }
  ecrire(`parties/${partie.id.slice(0, 2)}/${partie.id}.json`, partie);
  const situations = situer(partie, camps);
  partie.joueurs.forEach(([uuid, nom, role, , kills], i) => {
    if (!joueurs.has(uuid)) joueurs.set(uuid, [nom, [], []]);
    const { camp, enVie, gagne } = situations[i];
    joueurs
      .get(uuid)[1]
      .push([position, role, (enVie ? 1 : 0) | (gagne ? 2 : 0), CAMPS.indexOf(camp), kills]);
  });
});

const statistiques = calculer(liste, camps, textes);
for (const [uuid, joueur] of joueurs) {
  joueur[2] = statistiques
    .coequipiers(uuid)
    .map(([autre, nb]) => [autre, joueurs.get(autre)[0], nb]);
}
ecrire('statistiques.json', {
  annees: statistiques.annees,
  roles: statistiques.roles.map(({ cle, camp, bilans }) => [cle, camp, bilans]),
});
for (const { cle, positions } of statistiques.roles) ecrire(`roles/${cle}.json`, positions);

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

// Seulement après « npm run build » : les aperçus partent de la page du site.
const site = path.dirname(sortie);
if (fs.existsSync(path.join(site, 'index.html'))) {
  const jour = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' });
  const accord = (nb, mot) => `${nb} ${mot}${nb > 1 ? 's' : ''}`;
  const temps = (secondes) => {
    const minutes = Math.round(secondes / 60);
    return minutes < 60
      ? `${minutes} min`
      : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
  };
  const pagesParties = liste.map((p) => {
    const survivants = p.joueurs.filter((j) => j[5] & 1).map((j) => j[1]);
    const cites = survivants.slice(0, 8).join(', ');
    const reste = survivants.length - 8;
    return {
      chemin: `game-view/${p.id}`,
      titre:
        campVainqueur(p.vainqueur) === 'personne'
          ? 'Partie sans vainqueur'
          : `Victoire : ${traduire(textes, p.vainqueur)}`,
      description:
        `${p.nom}, ${jour.format(new Date(p.date))}. ${accord(p.nb, 'joueur')}, ${temps(p.duree)}.` +
        (cites ? ` En vie à la fin : ${cites}${reste > 0 ? ` et ${accord(reste, 'autre')}` : ''}.` : ''),
    };
  });
  const pagesJoueurs = [...joueurs].map(([uuid, [nom, lignes]]) => {
    const roles = {};
    for (const [, role] of lignes) roles[role] = (roles[role] ?? 0) + 1;
    const prefere = Object.entries(roles).sort((a, b) => b[1] - a[1])[0][0];
    const kills = lignes.reduce((somme, l) => somme + l[4], 0);
    return {
      chemin: `player-uuid/${uuid}`,
      titre: nom,
      description:
        `${accord(lignes.length, 'partie')}, ${accord(kills, 'kill')}.` +
        (lignes.length > 1 ? ` Rôle le plus joué : ${traduire(textes, prefere)}.` : ''),
      image: `https://mc-heads.net/avatar/${uuid}/128`,
      discret: true,
    };
  });
  const nb = ecrireApercus(site, [
    {
      chemin: 'statistics',
      titre: 'Statistiques',
      description: `Victoires par camp et par rôle sur ${liste.length} parties de Loup-Garou UHC.`,
    },
    {
      chemin: 'players',
      titre: 'Joueurs',
      description: `Les ${joueurs.size} joueurs de Loup-Garou UHC et leurs parties.`,
    },
    ...pagesParties,
    ...pagesJoueurs,
  ]);
  console.log(`${nb} aperçus de liens`);
}

console.log(
  `${liste.length} parties (${archivees} archivées, ${ignorees} ignorées), ${joueurs.size} joueurs`,
);
