# Parties de WereWolf UHC

Site des parties de [WereWolfPlugin](https://github.com/Ph1Lou/WereWolfPlugin), hébergé par GitHub Pages : pas de
serveur ni de base de données.

## Fonctionnement

1. À la fin d'une partie, le plugin dépose son récapitulatif dans `parties/`.
2. `.github/workflows/publier.yml` reconstruit le site et le met en ligne, en une à deux minutes.

| Dossier | Contenu |
|---|---|
| `parties/` | Parties envoyées par le plugin |
| `donnees/archive/` | Parties de l'ancien site (septembre 2020 à novembre 2025) et têtes des joueurs |
| `donnees/textes.json` | Phrases du déroulé, couleurs et noms des rôles : à modifier ici |
| `site/` | Le site (React) |
| `outils/assembler.mjs` | Prépare les listes de parties et de joueurs |

## Modifier une phrase

Dans `donnees/textes.json`, chaque phrase est de la forme `"clé": ["texte", couleur]`. Balises possibles : `%player%`,
`%target%`, `%get_role%`, `%get_target_role%`, `%extrainfo%`, `%tradextrainfo%` (traduit) et `%extraint%`. Les couleurs vont
de 1 à 7 (`site/src/utils/color.ts`). Une action sans phrase s'affiche avec son libellé court.

## Retirer une partie

Supprimer son fichier dans `parties/` ou dans `donnees/archive/parties/`. Il reste visible dans l'historique Git du dépôt.

## Essayer sur son ordinateur

```sh
cd site && npm ci && npm run build && node ../outils/assembler.mjs build/donnees && npm run serve
```
