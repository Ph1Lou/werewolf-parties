// Met à jour les pseudos et les têtes des joueurs d'après Mojang.
// Usage : node outils/joueurs.mjs [nombre de joueurs, tous par défaut]
// À lancer après outils/assembler.mjs, qui donne la liste des joueurs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { PNG } = createRequire(path.join(racine, 'site/package.json'))('pngjs');

const limite = Number(process.argv[2]) || Infinity;
const fichier = path.join(racine, 'donnees/profils.json');
const debut = new Date().toISOString();
const attendre = (ms) => new Promise((suite) => setTimeout(suite, ms));

// { verifie: date, joueurs: { uuid: [pseudo, adresse du skin] } }
const profils = fs.existsSync(fichier)
  ? JSON.parse(fs.readFileSync(fichier, 'utf8')).joueurs
  : {};

// GitHub arrête une tâche après 6 h : on enregistre avant. La suite se fait au lancement suivant.
const fin = Date.now() + 5 * 3600 * 1000;
let pause = 300; // environ 200 profils par minute

async function demander(adresse) {
  for (let essai = 1; ; essai++) {
    let refus;
    try {
      const reponse = await fetch(adresse, { signal: AbortSignal.timeout(15000) });
      if (reponse.ok || reponse.status === 404) return reponse;
      refus = `réponse ${reponse.status}`;
      if (reponse.status === 429) pause = Math.min(700, pause * 1.1); // Mojang demande de ralentir
    } catch (erreur) {
      refus = erreur.message;
    }
    if (essai === 8) throw new Error(refus);
    await attendre(5000 * essai);
  }
}

/** Visage 8×8 du skin, avec la couche du chapeau par-dessus. */
function visage(skin) {
  const tete = new PNG({ width: 8, height: 8 });
  const lire = (x, y) => skin.data.subarray((y * skin.width + x) * 4, (y * skin.width + x) * 4 + 4);
  const pixels = Array.from({ length: 64 }, (_, i) => [i % 8, Math.floor(i / 8)]);
  // Anciens skins (64×32) : un chapeau entièrement opaque n'est pas affiché par le jeu.
  const chapeau =
    skin.height > 32 || pixels.some(([x, y]) => lire(40 + x, 8 + y)[3] < 128);
  for (const [x, y] of pixels) {
    const fond = lire(8 + x, 8 + y);
    const dessus = lire(40 + x, 8 + y);
    const opacite = chapeau ? dessus[3] / 255 : 0;
    const i = (y * 8 + x) * 4;
    for (let c = 0; c < 3; c++) {
      tete.data[i + c] = Math.round(dessus[c] * opacite + fond[c] * (1 - opacite));
    }
    tete.data[i + 3] = 255;
  }
  return PNG.sync.write(tete);
}

const liste = JSON.parse(
  fs.readFileSync(path.join(racine, 'site/build/donnees/joueurs.json'), 'utf8'),
)
  .filter(([, uuid]) => uuid[14] === '4') // les autres ne sont pas des comptes Mojang
  // D'abord les joueurs jamais vérifiés.
  .sort((a, b) => Number(a[1] in profils) - Number(b[1] in profils))
  .slice(0, limite);

/** Télécharge le skin et enregistre la tête si elle a changé. */
async function enregistrerTete(uuid, skin) {
  const image = await demander(`https://textures.minecraft.net/texture/${skin}`);
  if (!image.ok) return;
  const tete = visage(PNG.sync.read(Buffer.from(await image.arrayBuffer())));
  const cible = path.join(racine, 'donnees/archive/tetes', uuid.slice(0, 2), `${uuid}.png`);
  const ancienne = fs.existsSync(cible) && PNG.sync.read(fs.readFileSync(cible)).data;
  if (!ancienne || !ancienne.equals(PNG.sync.read(tete).data)) {
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    fs.writeFileSync(cible, tete);
    bilan.tetes++;
  }
  profils[uuid][1] = skin;
}

const bilan = { pseudos: 0, tetes: 0, absents: 0, echecs: 0 };
let suite = 0;
let tete = Promise.resolve(); // un skin se télécharge pendant que le profil suivant arrive
for (const [position, [nom, uuid]] of liste.entries()) {
  if (position % 500 === 0) console.log(`${position}/${liste.length}`, bilan, `pause ${Math.round(pause)} ms`);
  if (Date.now() > fin) {
    console.log(`Temps écoulé : ${position} joueurs vérifiés sur ${liste.length}`);
    break;
  }
  try {
    await attendre(pause);
    const reponse = await demander(
      `https://sessionserver.mojang.com/session/minecraft/profile/${uuid.replace(/-/g, '')}`,
    );
    suite = 0;
    if (reponse.status !== 200) {
      bilan.absents++;
      continue;
    }
    const profil = await reponse.json();
    const valeur = profil.properties?.find((p) => p.name === 'textures')?.value;
    const adresse =
      valeur && JSON.parse(Buffer.from(valeur, 'base64').toString()).textures?.SKIN?.url;
    const skin = adresse?.split('/').pop();
    if (profil.name !== nom) bilan.pseudos++;
    const vu = profils[uuid]?.[1] ?? '';
    profils[uuid] = [profil.name, vu];
    await tete;
    // Sans skin personnel, on garde la tête déjà enregistrée.
    if (skin && skin !== vu) {
      tete = enregistrerTete(uuid, skin).catch((erreur) => {
        bilan.echecs++;
        console.log(`${uuid}, skin : ${erreur.message}`);
      });
    }
  } catch (erreur) {
    bilan.echecs++;
    console.log(`${uuid} : ${erreur.message}`);
    if (++suite === 5) throw new Error('Mojang ne répond plus : rien n’est enregistré.');
  }
}

await tete;
const lignes = Object.keys(profils)
  .sort()
  .map((uuid) => `${JSON.stringify(uuid)}:${JSON.stringify(profils[uuid])}`);
fs.writeFileSync(
  fichier,
  `{"verifie":${JSON.stringify(debut)},"joueurs":{\n${lignes.join(',\n')}\n}}\n`,
);
console.log(`${liste.length} joueurs vérifiés`, bilan, `pause ${Math.round(pause)} ms`);
