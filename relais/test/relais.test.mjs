import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare';

let mf, github, mojang, bannis, depots, enLigne, deposees;
const pseudos = Array.from({ length: 20 }, (_, i) => [randomUUID(), `Joueur_${i}`]);

const partie = (changements = {}) => ({
  gameUUID: randomUUID(),
  name: '§aMa partie',
  date: new Date(Date.now() - 2 * 3600e3).toISOString(),
  duration: 5400,
  playersCount: 20,
  winnerCampKey: 'werewolf.categories.villager',
  inconnu: 'à ne pas garder',
  players: pseudos.map(([uuid, name], i) => ({
    uuid, name, role: 'werewolf.roles.seer.display', deathTime: i ? 4000 : 0, nbKill: 0,
    winner: i === 0, infected: false, solitary: false, killers: i ? [null] : [], lovers: [],
  })),
  registeredActions: [
    { event: 'werewolf.day', timer: 1, uuidS: [], extraInt: 1 },
    { event: 'werewolf.kill_event', timer: 4000, uuid: pseudos[1][0], gameUuid: pseudos[1][0], uuidS: [pseudos[2][0]], extraInfo: 'é'.repeat(300) },
  ],
  ...changements,
});
const envoyer = (corps, ip = '1.2.3.4') =>
  mf.dispatchFetch('http://relais/parties', {
    method: 'POST',
    headers: { 'cf-connecting-ip': ip },
    body: typeof corps === 'string' ? corps : JSON.stringify(corps),
  });

before(() => {
  execFileSync('npx', ['wrangler', 'deploy', '--dry-run', '--outdir', '/tmp/relais-build'], { stdio: 'pipe' });
});
beforeEach(async () => {
  github = () => 201; mojang = () => 200; bannis = []; depots = []; enLigne = false; deposees = {};
  await mf?.dispose();
  mf = new Miniflare(convertV4MiniflareOptions({
    modules: true,
    script: fs.readFileSync('/tmp/relais-build/index.js', 'utf8'),
    compatibilityDate: '2026-12-01',
    durableObjects: { REGISTRE: { className: 'Registre', useSQLite: true } },
    bindings: {
      DEPOT: 'moi/site', SITE: 'https://site', CLE_GITHUB: 'CLE-SECRETE',
      JOUEURS_MINIMUM: '17', DUREE_MINIMUM: '3600', MAX_PAR_SERVEUR: '3', MAX_PAR_JOUR: '5',
    },
    async outboundService(requete) {
      const url = new URL(requete.url);
      if (url.hostname === 'site') {
        if (url.pathname === '/donnees/textes.fr.json') {
          return new Response(fs.readFileSync('../donnees/textes.json', 'utf8'));
        }
        return new Response(fs.readFileSync('../site/index.html', 'utf8'), { status: enLigne ? 200 : 404 });
      }
      if (url.pathname.startsWith('/moi/site/main/parties/')) {
        const trouvee = deposees[url.pathname.split('/').pop()];
        return trouvee ? Response.json(trouvee) : new Response('', { status: 404 });
      }
      if (url.pathname.startsWith('/moi/site/main/plugin/')) {
        return Response.json(JSON.parse(fs.readFileSync(`../plugin/${url.pathname.split('/').pop()}`, 'utf8')));
      }
      if (url.hostname === 'raw.githubusercontent.com') return Response.json({ origines: bannis });
      if (url.hostname === 'api.minecraftservices.com') {
        const noms = await requete.json();
        assert.ok(noms.length <= 10);
        return Response.json(
          pseudos.filter(([, n]) => noms.includes(n)).map(([id, name]) => ({ id: id.replaceAll('-', ''), name })),
          { status: mojang() },
        );
      }
      assert.equal(url.hostname, 'api.github.com');
      assert.equal(requete.headers.get('authorization'), 'Bearer CLE-SECRETE');
      const statut = github();
      if (statut === 201) {
        depots.push([url.pathname, JSON.parse(Buffer.from((await requete.json()).content, 'base64').toString())]);
      }
      return Response.json({}, { status: statut });
    },
  }));
});
after(() => mf.dispose());

test('une vraie partie est déposée, nettoyée', async () => {
  const p = partie();
  const reponse = await envoyer(p);
  assert.equal(reponse.status, 201);
  assert.deepEqual(await reponse.json(), { url: `https://site/game-view/${p.gameUUID}` });
  const [chemin, depot] = depots[0];
  assert.equal(chemin, `/repos/moi/site/contents/parties/${p.gameUUID}.json`);
  assert.equal(depot.name, 'Ma partie');
  assert.equal(depot.inconnu, undefined);
  assert.ok(!JSON.stringify(depot).includes('gameUuid'));
  assert.deepEqual(depot.players[1].killers, [null]);
  assert.equal(depot.registeredActions[1].extraInfo.length, 200);
  assert.match(depot.origine, /^[0-9a-f]{16}$/);
  assert.ok(!JSON.stringify(depot).includes('1.2.3.4'));
});

const refuses = {
  'trop peu de joueurs': () => partie({ players: partie().players.slice(0, 5) }),
  'trop courte': () => partie({ duration: 60 }),
  'pas terminée': () => partie({ winnerCampKey: 'werewolf.debug' }),
  'trop ancienne': () => partie({ date: '2024-01-01T00:00:00Z' }),
  'dans le futur': () => partie({ date: new Date(Date.now() + 3600e3).toISOString() }),
  'identifiant qui sort du dossier': () => partie({ gameUUID: '../../README' }),
  'joueur en double': () => partie({ players: [...partie().players, partie().players[0]] }),
  'pseudo piégé': () => partie({ players: partie().players.map((j) => ({ ...j, name: '<img src=x>' })) }),
  'faux comptes': () => partie({ players: partie().players.map((j) => ({ ...j, uuid: randomUUID() })) }),
  'joueur hors ligne': () => {
    const p = partie();
    p.players[4].uuid = '51a4b33d-8b80-3bde-806f-de4086b03058';
    return p;
  },
  'serveur hors ligne, UUID Mojang retrouvé': () => {
    const p = partie();
    p.registeredActions[1].gameUuid = '51a4b33d-8b80-3bde-806f-de4086b03058';
    return p;
  },
  'sans action': () => partie({ registeredActions: [] }),
  'actions absurdes': () => partie({ registeredActions: [null] }),
  'joueurs absurdes': () => partie({ players: Array(20).fill(null) }),
  'pas un objet': () => null,
};
for (const [nom, fabriquer] of Object.entries(refuses)) {
  test(`refusée : ${nom}`, async () => {
    const reponse = await envoyer(JSON.stringify(fabriquer()));
    assert.equal(reponse.status, 422, await reponse.text());
    assert.equal(depots.length, 0);
  });
}

test('JSON cassé, fichier énorme, mauvaise adresse', async () => {
  assert.equal((await envoyer('{')).status, 400);
  assert.equal((await envoyer('x'.repeat(1100000))).status, 413);
  assert.equal((await mf.dispatchFetch('http://relais/parties')).status, 404);
});

test('limite par serveur puis pour la journée', async () => {
  const statuts = [];
  for (let i = 0; i < 4; i++) statuts.push((await envoyer(partie())).status);
  assert.deepEqual(statuts, [201, 201, 201, 429]);
  assert.equal((await envoyer(partie(), '5.6.7.8')).status, 201);
  assert.equal((await envoyer(partie(), '5.6.7.8')).status, 201);
  assert.equal((await envoyer(partie(), '9.9.9.9')).status, 429);
});

test('un même réseau IPv6 compte pour un seul serveur', async () => {
  await envoyer(partie(), '2001:db8::1');
  await envoyer(partie(), '2001:0db8:0:0:ffff::2');
  await envoyer(partie(), '2001:db8:0:1::1');
  const [a, b, c] = depots.map(([, d]) => d.origine);
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('serveur banni', async () => {
  await envoyer(partie());
  bannis = [depots[0][1].origine];
  assert.equal((await envoyer(partie())).status, 403);
  assert.equal((await envoyer(partie(), '5.6.7.8')).status, 201);
});

test('Mojang en panne : la partie passe', async () => {
  mojang = () => 429;
  assert.equal((await envoyer(partie())).status, 201);
});

test('GitHub : conflit, déjà là, clé refusée', async () => {
  const suite = [409, 201];
  github = () => suite.shift();
  assert.equal((await envoyer(partie())).status, 201);
  github = () => 422;
  assert.equal((await envoyer(partie())).status, 201);
  github = () => 401;
  const reponse = await envoyer(partie());
  assert.equal(reponse.status, 502);
  assert.ok(!(await reponse.text()).includes('CLE'));
});

test('anciennes versions : partie de 2021 à 2026', async () => {
  const p = partie({ date: 'Jan 3, 2020 5:08:01 PM', winners: [pseudos[3][0]], playerSize: 20 });
  delete p.playersCount;
  p.players.forEach((j) => delete j.winner);
  const avant = Date.now();
  const reponse = await mf.dispatchFetch('http://api/games/create', {
    method: 'POST', headers: { 'cf-connecting-ip': '1.2.3.4' }, body: JSON.stringify(p),
  });
  assert.equal(reponse.status, 201);
  const depot = depots[0][1];
  assert.deepEqual(depot.players.filter((j) => j.winner).map((j) => j.name), ['Joueur_3']);
  assert.ok(Math.abs(Date.parse(depot.date) - (avant - 5400e3)) < 10000);
});

test('anciennes versions : une partie absurde est refusée, sans erreur', async () => {
  for (const corps of ['null', '{}', '{"players":[null]}', '{"players":5}']) {
    const reponse = await mf.dispatchFetch('http://api/games/create', { method: 'POST', body: corps });
    assert.equal(reponse.status, 422);
  }
});

test('anciennes versions : messages et contributeurs', async () => {
  const lire = async (chemin) => (await mf.dispatchFetch(`http://api${chemin}`)).json();
  assert.ok((await lire('/messages/fr_FR')).every((m) => typeof m === 'string'));
  assert.deepEqual(await lire('/messages/toString'), []);
  assert.ok((await lire('/users/contributor')).every((c) => c.uuid && Number.isInteger(c.level)));
});

for (const [statut, attendu] of [[422, 'ok'], [401, 'refusée'], [403, 'sans droit d’écriture']]) {
  test(`état de la clé : ${attendu}`, async () => {
    github = () => statut;
    const reponse = await mf.dispatchFetch('http://relais/etat');
    assert.deepEqual(await reponse.json(), { cle: attendu });
    assert.equal(depots.length, 0);
  });
}

test('aperçu : partie déposée mais pas encore publiée', async () => {
  const p = partie({ name: 'Chez <Moi> & "$&"' });
  await envoyer(p);
  deposees[`${p.gameUUID}.json`] = depots[0][1];
  const reponse = await mf.dispatchFetch(`https://site/game-view/${p.gameUUID}`);
  const html = await reponse.text();
  assert.equal(reponse.status, 200);
  assert.match(html, /og:title" content="Victoire : Village"/);
  assert.ok(html.includes('Chez &lt;Moi&gt; &amp; &quot;$&amp;&quot;'));
  assert.match(html, /20 joueurs, 1 h 30\. En vie à la fin : Joueur_0\./);
  assert.equal(html.match(/og:title/g).length, 1);
});

test('aperçu : partie inconnue ou déjà publiée, page inchangée', async () => {
  const original = fs.readFileSync('../site/index.html', 'utf8');
  for (const publiee of [false, true]) {
    enLigne = publiee;
    const reponse = await mf.dispatchFetch(`https://site/game-view/${randomUUID()}`);
    assert.equal(reponse.status, publiee ? 200 : 404);
    assert.equal(await reponse.text(), original);
  }
});
