# Parties de WereWolf UHC

Site des parties de [WereWolfPlugin](https://github.com/Ph1Lou/WereWolfPlugin), hébergé par GitHub Pages : pas de
serveur ni de base de données.

Adresse : <https://werewolf.ph1lou.fr>

## Fonctionnement

1. À la fin d'une partie, le plugin envoie son récapitulatif au relais (`relais/`, une fonction Cloudflare).
2. Le relais le contrôle, puis le range dans `parties/`. Le lien envoyé dans le chat marche tout de suite.
3. Ce dépôt lance `.github/workflows/publier.yml`, qui ajoute la partie à la liste et aux fiches des joueurs en une à
   deux minutes.

| Dossier | Contenu |
|---|---|
| `parties/` | Parties envoyées par le plugin |
| `bannis.json` | Serveurs dont les parties sont refusées |
| `donnees/archive/` | Parties de l'ancien site (septembre 2020 à novembre 2025) et têtes des joueurs |
| `donnees/textes.json` | Phrases du déroulé, couleurs et noms des rôles, en français |
| `donnees/textes.<langue>.json` | Les mêmes phrases et noms en anglais, italien, espagnol, allemand, portugais, russe, arabe et chinois |
| `donnees/camps.json` | Camp de chaque rôle, pour les statistiques |
| `donnees/profils.json` | Pseudo actuel et skin de chaque joueur, d'après Mojang |
| `plugin/` | Ce que le plugin lit en ligne : voir ci-dessous |
| `relais/` | Le relais et ses tests |
| `site/` | Le site (React) |
| `outils/documents.mjs` | Transforme les règles et la documentation de l'API en pages du site |
| `outils/assembler.mjs` | Prépare les listes de parties et de joueurs, les statistiques et les aperçus de liens |

## Anciennes versions du plugin

Les versions sorties depuis janvier 2022 s'adressent à `api.ph1lou.fr`. Le relais répond aussi à cette adresse : leurs parties,
leurs messages et leurs rangs passent par le même chemin et les mêmes contrôles.

## Changer ce que lit le plugin

Ces fichiers sont pris en compte sans mettre à jour le plugin.

- `plugin/messages.json` : messages affichés dans le chat une nuit sur deux, par langue. Relus à chaque nouvelle partie.
- `plugin/messages-anciennes-versions.json` : la même chose pour les versions du plugin d'avant le relais.
- `plugin/contributeurs.json` : symboles affichés devant un pseudo dans le chat. Niveaux : 0 auteur, 1 ami, 2 créateur
  d'extension, 3 donateur, 4 testeur. Lus au démarrage du serveur.
- `plugin/publication.json` : adresse du relais et seuils. Laisser `relais` vide ferme la publication pour tout le monde.

## Parties refusées

Le relais refuse notamment les parties où un joueur n'est pas authentifié par Mojang (UUID d'une autre version que 4) :
serveurs hors ligne, proxys qui ne transmettent pas les UUID et joueurs Bedrock. Toutes les règles sont dans
`relais/src/verifier.js`.

## Vérifier le relais

<https://relais.ph1lou.fr/etat> dit si la clé GitHub fonctionne. À regarder si plus aucune partie n'arrive : la clé a une date
d'expiration. Elle se change chez Cloudflare, secret `CLE_GITHUB` de l'application `werewolf-parties`.

## Bannir un serveur

Chaque partie de `parties/` porte une `origine`, une empreinte du serveur qui ne révèle pas son adresse IP. L'ajouter à la
liste `origines` de `bannis.json` : les envois du serveur sont refusés et ses parties disparaissent du site.

## Modifier une phrase

Dans `donnees/textes.json`, chaque phrase est de la forme `"clé": ["texte", couleur]`. Balises possibles : `%player%`,
`%target%`, `%get_role%`, `%get_target_role%`, `%extrainfo%`, `%tradextrainfo%` (traduit) et `%extraint%`. Les couleurs vont
de 1 à 7 (classes `ton1` à `ton7` de `site/src/index.css`). Une action sans phrase s'affiche avec son libellé court.

Une phrase absente de `textes.<langue>.json` s'affiche en français. Les textes de l'interface (menus, titres) sont
dans `site/src/langues.tsx`.

## Statistiques

Le plugin ne marque gagnants que les joueurs en vie à la fin. Le site donne donc deux taux : « En vie à la fin » et « Camp
gagnant », qui compte aussi les morts dont le camp gagne. Le second se déduit du rôle (`donnees/camps.json`), de l'infection et
des transformations en loup. Un nouveau rôle est à ajouter dans `camps.json` : `village`, `loups`, `solitaire`, ou `variable` si
son camp change d'une partie à l'autre. Sans cela, il s'affiche avec un tiret. Les rôles d'extensions y ont été classés d'après les
parties de l'archive (qui reste en vie quand le village ou les loups gagnent).

## Règles du jeu et documentation de l'API

Les pages `/rules` et `/api` affichent les dossiers `docs/` de
[WereWolfPlugin](https://github.com/Ph1Lou/WereWolfPlugin) et de [WereWolfAPI](https://github.com/Ph1Lou/WereWolfAPI) : c'est
là que les textes se modifient. Le site les relit à chaque publication, et au moins une fois par jour. Pour aller plus vite :
onglet *Actions*, *Publier le site*, *Run workflow*.

## Aperçus des liens

À la publication, chaque partie et chaque joueur a sa page HTML, avec le texte que Discord affiche sous un lien. Pour une
partie tout juste finie, pas encore publiée, c'est le relais qui l'ajoute : Cloudflare lui confie `werewolf.ph1lou.fr/game-view/*`.
Cela demande que `werewolf` reste en mode « Proxied » dans les DNS de Cloudflare.

## Mettre à jour les pseudos et les têtes

La tâche « Mettre à jour les joueurs » demande à Mojang le pseudo et le skin de chaque joueur, le 1er de chaque mois. Pour la
lancer plus tôt : onglet *Actions*, *Mettre à jour les joueurs*, *Run workflow*. Le site est publié à la fin. Un ancien pseudo
reste trouvable dans la recherche.

## Retirer une partie

Supprimer son fichier dans `parties/` ou dans `donnees/archive/parties/`. Il reste visible dans l'historique
Git du dépôt.

## Essayer sur son ordinateur

```sh
git clone --depth 1 https://github.com/Ph1Lou/WereWolfPlugin .documents/WereWolfPlugin
git clone --depth 1 https://github.com/Ph1Lou/WereWolfAPI .documents/WereWolfAPI
cd site && npm ci && npm run build && node ../outils/assembler.mjs build/donnees && npm run serve
```
