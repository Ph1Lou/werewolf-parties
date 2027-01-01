// Relais entre les serveurs Minecraft et GitHub : lui seul détient la clé.
import { DurableObject } from 'cloudflare:workers';
import { apercuPartie, habiller } from '../../site/src/donnees/apercu.mjs';
import { convertir } from '../../site/src/donnees/convertir.mjs';
import { adapterAncienne, Refus, verifier } from './verifier.js';

const TAILLE_MAX = 1024 * 1024;

export default {
  async fetch(requete, env) {
    const { hostname, pathname } = new URL(requete.url);
    if (hostname === new URL(env.SITE).hostname) return pageSite(requete, env, pathname);
    if (pathname === '/' && requete.method === 'GET') {
      return repondre(200, { message: 'WereWolfPlugin relay', site: env.SITE });
    }
    if (pathname === '/etat' && requete.method === 'GET') {
      return etat(env);
    }
    // Adresses de l'ancien api.ph1lou.fr, encore utilisées par les versions du plugin déjà installées.
    const ancienne = pathname === '/games/create';
    try {
      if (requete.method === 'GET' && pathname === '/users/contributor') {
        return repondre(200, await lireFichier(env, 'contributeurs.json', []));
      }
      const langue = pathname.match(/^\/messages\/(\w{1,10})$/)?.[1];
      if (requete.method === 'GET' && langue) {
        const messages = await lireFichier(env, 'messages-anciennes-versions.json', {});
        return repondre(200, Object.hasOwn(messages, langue) ? messages[langue] : []);
      }
      if ((pathname !== '/parties' && !ancienne) || requete.method !== 'POST') {
        return repondre(404, { message: 'not found' });
      }
      return await recevoir(requete, env, ancienne);
    } catch (erreur) {
      if (erreur instanceof Refus) {
        return repondre(erreur.statut, { message: erreur.message });
      }
      console.error(erreur);
      return repondre(500, { message: 'relay error' });
    }
  },
};

/**
 * Page d'une partie sur le site (route werewolf.ph1lou.fr/game-view/*). Publiée, elle passe telle
 * quelle. Entre la fin de la partie et la publication, GitHub Pages répond 404 avec le site : on y
 * ajoute l'aperçu, lu dans le dépôt. Au moindre souci, la réponse de GitHub Pages reste inchangée.
 */
async function pageSite(requete, env, pathname) {
  const page = await fetch(requete);
  const id = pathname.match(/^\/game-view\/([0-9a-f-]{36})\/?$/i)?.[1].toLowerCase();
  if (page.status !== 404 || requete.method !== 'GET' || !id) return page;
  const secours = page.clone();
  try {
    const lire = async (adresse) => {
      const reponse = await fetch(adresse, { signal: AbortSignal.timeout(4000) });
      return reponse.ok ? reponse.json() : null;
    };
    const [partie, textes] = await Promise.all([
      lire(`https://raw.githubusercontent.com/${env.DEPOT}/main/parties/${id}.json`),
      lire(`${env.SITE}/donnees/textes.fr.json`),
    ]);
    if (!partie || !textes) return secours;
    const html = habiller(await page.text(), apercuPartie(convertir(partie), textes), env.SITE);
    return new Response(html, {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    });
  } catch (erreur) {
    console.warn('aperçu impossible', erreur);
    return secours;
  }
}

/**
 * Dit si la clé permet d'écrire, sans rien modifier : GitHub refuse (422) de remplacer un fichier
 * qui existe quand on ne donne pas sa version. Réponse gardée une minute.
 */
async function etat(env) {
  const adresse = 'https://etat.relais.invalid/';
  const gardee = await caches.default.match(adresse);
  if (gardee) return gardee;

  let cle = 'absente';
  if (env.CLE_GITHUB) {
    try {
      const reponse = await fetch(`https://api.github.com/repos/${env.DEPOT}/contents/bannis.json`, {
        method: 'PUT',
        redirect: 'manual',
        headers: entetes(env),
        body: JSON.stringify({ message: 'essai', content: '' }),
        signal: AbortSignal.timeout(10000),
      });
      cle = { 401: 'refusée', 403: 'sans droit d’écriture', 404: 'sans accès au dépôt', 422: 'ok' }[
        reponse.status
      ] ?? `réponse ${reponse.status}`;
    } catch {
      cle = 'GitHub injoignable';
    }
  }
  const reponse = Response.json({ cle }, { headers: { 'cache-control': 'max-age=60' } });
  await caches.default.put(adresse, reponse.clone());
  return reponse;
}

const entetes = (env) => ({
  authorization: `Bearer ${env.CLE_GITHUB}`,
  accept: 'application/vnd.github+json',
  'user-agent': 'werewolf-relais',
});

/** Lit un fichier du dossier plugin/ du dépôt du site. */
async function lireFichier(env, nom, defaut) {
  const reponse = await fetch(
    `https://raw.githubusercontent.com/${env.DEPOT}/main/plugin/${nom}`,
    { cf: { cacheTtl: 300 }, signal: AbortSignal.timeout(5000) },
  );
  return reponse.ok ? reponse.json() : defaut;
}

async function recevoir(requete, env, ancienne) {
  let brut = await lireCorps(requete);
  if (ancienne) brut = adapterAncienne(brut, Date.now());
  const { propre, pseudos } = verifier(brut, {
    joueursMinimum: Number(env.JOUEURS_MINIMUM),
    dureeMinimum: Number(env.DUREE_MINIMUM),
    maintenant: Date.now(),
  });

  const registre = env.REGISTRE.get(env.REGISTRE.idFromName('registre'));
  const origine = await registre.origine(reseau(requete.headers.get('cf-connecting-ip') ?? ''));

  if ((await lireBannis(env)).has(origine)) {
    throw new Refus(403, 'this server cannot publish games');
  }
  const place = await registre.compter(
    origine,
    Number(env.MAX_PAR_SERVEUR),
    Number(env.MAX_PAR_JOUR),
  );
  if (!place) throw new Refus(429, 'too many games today');

  await verifierPseudos(pseudos);

  const id = propre.gameUUID;
  await deposer(env, id, { ...propre, origine });
  return repondre(201, { url: `${env.SITE}/game-view/${id}` });
}

async function lireCorps(requete) {
  const morceaux = [];
  let taille = 0;
  for await (const morceau of requete.body ?? []) {
    taille += morceau.byteLength;
    if (taille > TAILLE_MAX) throw new Refus(413, 'file too large');
    morceaux.push(morceau);
  }
  try {
    return JSON.parse(await new Blob(morceaux).text());
  } catch {
    throw new Refus(400, 'invalid JSON');
  }
}

/** Une box IPv6 change souvent d'adresse, mais garde son préfixe /64. */
function reseau(ip) {
  if (!ip.includes(':')) return ip;
  const [debut, fin] = ip.split('::');
  const gauche = debut ? debut.split(':') : [];
  const droite = fin ? fin.split(':') : [];
  const vide = Array(Math.max(0, 8 - gauche.length - droite.length)).fill('0');
  return [...gauche, ...(fin === undefined ? [] : vide), ...droite]
    .slice(0, 4)
    .map((groupe) => groupe.replace(/^0+(?=.)/, ''))
    .join(':');
}

async function lireBannis(env) {
  try {
    const reponse = await fetch(
      `https://raw.githubusercontent.com/${env.DEPOT}/main/bannis.json`,
      { cf: { cacheTtl: 300 }, signal: AbortSignal.timeout(5000) },
    );
    return new Set(reponse.ok ? (await reponse.json()).origines : []);
  } catch (erreur) {
    // Le site écarte aussi les bannis : une panne ici ne bloque pas les autres serveurs.
    console.warn('bannis.json illisible', erreur);
    return new Set();
  }
}

/** Au moins 70 % des joueurs doivent être de vrais comptes, avec le bon pseudo. */
async function verifierPseudos(joueurs) {
  const lots = [];
  for (let i = 0; i < joueurs.length; i += 10) lots.push(joueurs.slice(i, i + 10));

  let comptes;
  try {
    comptes = (
      await Promise.all(
        lots.map(async (lot) => {
          const reponse = await fetch(
            'https://api.minecraftservices.com/minecraft/profile/lookup/bulk/byname',
            {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(lot.map(([, nom]) => nom)),
              signal: AbortSignal.timeout(8000),
            },
          );
          if (!reponse.ok) throw new Error(`Mojang ${reponse.status}`);
          return reponse.json();
        }),
      )
    ).flat();
  } catch (erreur) {
    // Service de Mojang en panne ou saturé : les autres contrôles suffisent.
    console.warn('pseudos non vérifiés', erreur);
    return;
  }
  const vrais = new Set(comptes.map((compte) => compte.id));
  const reconnus = joueurs.filter(([uuid]) => vrais.has(uuid.replaceAll('-', ''))).length;
  if (reconnus < joueurs.length * 0.7) {
    throw new Refus(422, 'too many players without a Minecraft account');
  }
}

async function deposer(env, id, partie) {
  const octets = new TextEncoder().encode(JSON.stringify(partie, null, 1));
  let binaire = '';
  for (let i = 0; i < octets.length; i += 8192) {
    binaire += String.fromCharCode(...octets.subarray(i, i + 8192));
  }
  const corps = JSON.stringify({ message: `Partie ${id}`, content: btoa(binaire) });

  for (let essai = 1; ; essai++) {
    const reponse = await fetch(
      `https://api.github.com/repos/${env.DEPOT}/contents/parties/${id}.json`,
      {
        method: 'PUT',
        redirect: 'manual',
        headers: entetes(env),
        body: corps,
        signal: AbortSignal.timeout(10000),
      },
    );
    // 422 : la partie est déjà là (nouvel essai du plugin). Elle n'est jamais remplacée.
    if (reponse.status === 201 || reponse.status === 422) return;
    console.error('GitHub', reponse.status, (await reponse.text()).slice(0, 300));
    // 409 : deux parties déposées au même instant.
    if ((reponse.status !== 409 && reponse.status < 500) || essai === 3) {
      throw new Refus(502, 'the game could not be saved, try again later');
    }
    await new Promise((suite) => setTimeout(suite, 1000 * essai));
  }
}

function repondre(statut, contenu) {
  return Response.json(contenu, { status: statut });
}

/** Compte les envois du jour. Ne garde aucune adresse IP, seulement une empreinte. */
export class Registre extends DurableObject {
  async origine(ip) {
    let sel = await this.ctx.storage.get('sel');
    if (!sel) {
      sel = crypto.getRandomValues(new Uint8Array(32));
      await this.ctx.storage.put('sel', sel);
    }
    const cle = await crypto.subtle.importKey('raw', sel, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const empreinte = await crypto.subtle.sign('HMAC', cle, new TextEncoder().encode(ip));
    return [...new Uint8Array(empreinte).subarray(0, 8)]
      .map((octet) => octet.toString(16).padStart(2, '0'))
      .join('');
  }

  async compter(origine, maxServeur, maxJour) {
    const jour = new Date().toISOString().slice(0, 10);
    let compte = await this.ctx.storage.get('compte');
    if (compte?.jour !== jour) compte = { jour, total: 0, serveurs: {} };
    const envois = compte.serveurs[origine] ?? 0;
    if (envois >= maxServeur || compte.total >= maxJour) return false;
    compte.serveurs[origine] = envois + 1;
    compte.total++;
    await this.ctx.storage.put('compte', compte);
    return true;
  }
}
