import * as React from 'react';

export const LANGUES = { fr: 'Français', en: 'English', it: 'Italiano' } as const;
export type Langue = keyof typeof LANGUES;

const FORMATS: Record<Langue, string> = { fr: 'fr-FR', en: 'en-GB', it: 'it-IT' };

const fr = {
  parties: 'Parties',
  joueurs: 'Joueurs',
  langue: 'Langue',
  depuis: (total: string, date: string) => `${total} parties jouées depuis ${date}`,
  gagnant: 'Vainqueur',
  nbJoueurs: (nb: number) => `${nb} joueurs`,
  precedente: 'Précédente',
  suivante: 'Suivante',
  page: (page: string, total: string) => `Page ${page} sur ${total}`,
  pages: 'Pages',
  erreur: 'Les données n’ont pas pu être chargées. Rechargez la page pour réessayer.',
  partieIntrouvable:
    'Partie introuvable. Si elle vient de se terminer, réessayez dans deux minutes.',
  victoireDe: (camp: string) => `Victoire : ${camp}`,
  morts: 'Les morts de la partie',
  mortDe: (nom: string, temps: string) => `${nom}, mort à ${temps}`,
  deroule: 'Déroulé',
  mortsSeules: 'Morts seulement',
  avant: 'Début de la partie',
  jour: (n: number) => `Jour ${n}`,
  nuit: (n: number) => `Nuit ${n}`,
  victoire: 'Victoire',
  mortA: (temps: string) => `Mort à ${temps}`,
  kills: (n: number) => (n > 1 ? `${n} kills` : `${n} kill`),
  infecte: 'Infecté',
  solitaire: 'Solitaire',
  tuePar: 'Tué par',
  pve: 'PVE',
  couple: 'En couple avec',
  coupleAmnesique: 'En couple amnésique avec',
  coupleMaudit: 'En couple maudit avec',
  avantPseudo: (noms: string) => `Avant : ${noms}`,
  rechercher: 'Rechercher un pseudo',
  aucunJoueur: (nom: string) =>
    `Aucun joueur ne correspond à « ${nom} ». Vérifiez le pseudo.`,
  joueurInconnu: 'Ce joueur n’a joué aucune partie publiée.',
  tousJoueurs: 'Voir tous les joueurs',
  partiesJouees: 'Parties jouées',
  statistiques: 'Statistiques',
  campGagne: 'Camp gagnant',
  enVie: 'En vie à la fin',
  killsTotal: 'Kills',
  killsPartie: 'Kills par partie',
  victoireCamp: 'Victoire du camp',
  camps: {
    village: 'Village',
    loups: 'Loups-Garous',
    couple: 'Couple',
    solitaire: 'Solitaires',
    personne: 'Personne',
  },
  rolesJoues: 'Rôles les plus joués',
  parCamp: 'Selon le camp',
  coequipiers: 'Coéquipiers fréquents',
  nbParties: (nb: string, pluriel: boolean) => `${nb} ${pluriel ? 'parties' : 'partie'}`,
  gagnees: (taux: string) => `${taux} gagnées`,
  noteFiche:
    '« Camp gagnant » compte aussi les parties où le joueur est mort avant la fin.',
  annee: 'Année',
  toutesAnnees: 'Toutes les années',
  campVainqueur: 'Camp vainqueur',
  tousCamps: 'Tous les camps',
  role: 'Rôle',
  tousRoles: 'Tous les rôles',
  nomPartie: 'Nom de la partie ou du serveur',
  effacer: 'Effacer les filtres',
  resultats: (nb: string, pluriel: boolean) =>
    pluriel ? `${nb} parties trouvées` : `${nb} partie trouvée`,
  aucunePartie: 'Aucune partie ne correspond à ces filtres.',
  foisJoue: 'Fois joué',
  quiGagne: 'Qui gagne ?',
  lesRoles: 'Les rôles',
  surParties: (nb: string) => `Sur ${nb} parties.`,
  noteRoles: (minimum: number) =>
    `Rôles joués au moins ${minimum} fois. « Camp gagnant » : le camp du joueur à la fin de la partie gagne, même si lui est mort. Un tiret : le camp de ce rôle change d’une partie à l’autre.`,
  presentation:
    'Le Loup-Garou se joue aussi dans Minecraft, en UHC : la vie ne remonte pas toute seule. Chacun reçoit un rôle secret, et le dernier camp en vie gagne.',
  regles: 'Règles du jeu',
  surCettePage: 'Sur cette page',
  corriger: 'Proposer une correction',
  pageIntrouvable: 'Cette page n’existe pas.',
  enFrancais: 'Cette documentation est en français.',
  api: 'Documentation de l’API',
  telecharger: 'Télécharger le plugin',
  dev: 'Développé par',
  codePlugin: 'Code du plugin',
  codeSite: 'Code du site',
  contributeurs: 'Contributeurs',
  signaler: 'Signaler un bug',
  traduire: 'Traduire le plugin',
};

type Textes = typeof fr;

const en: Textes = {
  parties: 'Games',
  joueurs: 'Players',
  langue: 'Language',
  depuis: (total, date) => `${total} games played since ${date}`,
  gagnant: 'Winner',
  nbJoueurs: (nb) => `${nb} players`,
  precedente: 'Previous',
  suivante: 'Next',
  page: (page, total) => `Page ${page} of ${total}`,
  pages: 'Pages',
  erreur: 'The data could not be loaded. Reload the page to try again.',
  partieIntrouvable: 'Game not found. If it has just ended, try again in two minutes.',
  victoireDe: (camp) => `Victory: ${camp}`,
  morts: 'Deaths of the game',
  mortDe: (nom, temps) => `${nom}, died at ${temps}`,
  deroule: 'Timeline',
  mortsSeules: 'Deaths only',
  avant: 'Start of the game',
  jour: (n) => `Day ${n}`,
  nuit: (n) => `Night ${n}`,
  victoire: 'Victory',
  mortA: (temps) => `Died at ${temps}`,
  kills: (n) => (n > 1 ? `${n} kills` : `${n} kill`),
  infecte: 'Infected',
  solitaire: 'Solitary',
  tuePar: 'Killed by',
  pve: 'PVE',
  couple: 'In a couple with',
  coupleAmnesique: 'In an amnesiac couple with',
  coupleMaudit: 'In a cursed couple with',
  avantPseudo: (noms) => `Previously: ${noms}`,
  rechercher: 'Search for a player name',
  aucunJoueur: (nom) => `No player matches “${nom}”. Check the name.`,
  joueurInconnu: 'This player has not played any published game.',
  tousJoueurs: 'See all players',
  partiesJouees: 'Games played',
  statistiques: 'Statistics',
  campGagne: 'Side won',
  enVie: 'Alive at the end',
  killsTotal: 'Kills',
  killsPartie: 'Kills per game',
  victoireCamp: 'Side won',
  camps: {
    village: 'Village',
    loups: 'Werewolves',
    couple: 'Couple',
    solitaire: 'Solitary roles',
    personne: 'Nobody',
  },
  rolesJoues: 'Most played roles',
  parCamp: 'By side',
  coequipiers: 'Frequent teammates',
  nbParties: (nb, pluriel) => `${nb} ${pluriel ? 'games' : 'game'}`,
  gagnees: (taux) => `${taux} won`,
  noteFiche:
    '“Side won” also counts games where the player died before the end.',
  annee: 'Year',
  toutesAnnees: 'All years',
  campVainqueur: 'Winning side',
  tousCamps: 'All sides',
  role: 'Role',
  tousRoles: 'All roles',
  nomPartie: 'Game or server name',
  effacer: 'Clear filters',
  resultats: (nb, pluriel) => (pluriel ? `${nb} games found` : `${nb} game found`),
  aucunePartie: 'No game matches these filters.',
  foisJoue: 'Times played',
  quiGagne: 'Who wins?',
  lesRoles: 'The roles',
  surParties: (nb) => `Out of ${nb} games.`,
  noteRoles: (minimum) =>
    `Roles played at least ${minimum} times. “Side won”: the side the player ends the game on wins, even if that player is dead. A dash: the side of this role changes from game to game.`,
  presentation:
    'Werewolf can also be played in Minecraft, as a UHC: health does not come back on its own. Everyone gets a secret role, and the last side alive wins.',
  regles: 'Game rules',
  surCettePage: 'On this page',
  corriger: 'Suggest a correction',
  pageIntrouvable: 'This page does not exist.',
  enFrancais: 'This documentation is in French.',
  api: 'API documentation',
  telecharger: 'Download the plugin',
  dev: 'Developed by',
  codePlugin: 'Plugin source code',
  codeSite: 'Site source code',
  contributeurs: 'Contributors',
  signaler: 'Report a bug',
  traduire: 'Translate the plugin',
};

const it: Textes = {
  parties: 'Partite',
  joueurs: 'Giocatori',
  langue: 'Lingua',
  depuis: (total, date) => `${total} partite giocate da ${date}`,
  gagnant: 'Vincitore',
  nbJoueurs: (nb) => `${nb} giocatori`,
  precedente: 'Precedente',
  suivante: 'Successiva',
  page: (page, total) => `Pagina ${page} di ${total}`,
  pages: 'Pagine',
  erreur: 'Non è stato possibile caricare i dati. Ricaricate la pagina per riprovare.',
  partieIntrouvable: 'Partita non trovata. Se è appena finita, riprovate tra due minuti.',
  victoireDe: (camp) => `Vittoria: ${camp}`,
  morts: 'Le morti della partita',
  mortDe: (nom, temps) => `${nom}, morte a ${temps}`,
  deroule: 'Svolgimento',
  mortsSeules: 'Solo le morti',
  avant: 'Inizio della partita',
  jour: (n) => `Giorno ${n}`,
  nuit: (n) => `Notte ${n}`,
  victoire: 'Vittoria',
  mortA: (temps) => `Morte a ${temps}`,
  kills: (n) => (n > 1 ? `${n} uccisioni` : `${n} uccisione`),
  infecte: 'Infettato',
  solitaire: 'Solitario',
  tuePar: 'Ucciso da',
  pve: 'PVE',
  couple: 'In coppia con',
  coupleAmnesique: 'In coppia amnesica con',
  coupleMaudit: 'In coppia maledetta con',
  avantPseudo: (noms) => `Prima: ${noms}`,
  rechercher: 'Cercare un nome',
  aucunJoueur: (nom) => `Nessun giocatore corrisponde a "${nom}". Controllate il nome.`,
  joueurInconnu: 'Questo giocatore non ha giocato nessuna partita pubblicata.',
  tousJoueurs: 'Vedere tutti i giocatori',
  partiesJouees: 'Partite giocate',
  statistiques: 'Statistiche',
  campGagne: 'Fazione vincente',
  enVie: 'In vita alla fine',
  killsTotal: 'Uccisioni',
  killsPartie: 'Uccisioni per partita',
  victoireCamp: 'Vittoria della fazione',
  camps: {
    village: 'Villaggio',
    loups: 'Lupi Mannari',
    couple: 'Coppia',
    solitaire: 'Solitari',
    personne: 'Nessuno',
  },
  rolesJoues: 'Ruoli più giocati',
  parCamp: 'Per fazione',
  coequipiers: 'Compagni frequenti',
  nbParties: (nb, pluriel) => `${nb} ${pluriel ? 'partite' : 'partita'}`,
  gagnees: (taux) => `${taux} vinte`,
  noteFiche:
    '«Fazione vincente» conta anche le partite in cui il giocatore è morto prima della fine.',
  annee: 'Anno',
  toutesAnnees: 'Tutti gli anni',
  campVainqueur: 'Fazione vincitrice',
  tousCamps: 'Tutte le fazioni',
  role: 'Ruolo',
  tousRoles: 'Tutti i ruoli',
  nomPartie: 'Nome della partita o del server',
  effacer: 'Cancellare i filtri',
  resultats: (nb, pluriel) => (pluriel ? `${nb} partite trovate` : `${nb} partita trovata`),
  aucunePartie: 'Nessuna partita corrisponde a questi filtri.',
  foisJoue: 'Volte giocato',
  quiGagne: 'Chi vince?',
  lesRoles: 'I ruoli',
  surParties: (nb) => `Su ${nb} partite.`,
  noteRoles: (minimum) =>
    `Ruoli giocati almeno ${minimum} volte. «Fazione vincente»: la fazione del giocatore a fine partita vince, anche se lui è morto. Un trattino: la fazione di questo ruolo cambia da una partita all’altra.`,
  presentation:
    'Il gioco del Lupo Mannaro esiste anche in Minecraft, in UHC: la vita non si rigenera da sola. Ognuno riceve un ruolo segreto e vince l’ultima fazione in vita.',
  regles: 'Regole del gioco',
  surCettePage: 'In questa pagina',
  corriger: 'Proporre una correzione',
  pageIntrouvable: 'Questa pagina non esiste.',
  enFrancais: 'Questa documentazione è in francese.',
  api: 'Documentazione dell’API',
  telecharger: 'Scaricare il plugin',
  dev: 'Sviluppato da',
  codePlugin: 'Codice del plugin',
  codeSite: 'Codice del sito',
  contributeurs: 'Collaboratori',
  signaler: 'Segnalare un bug',
  traduire: 'Tradurre il plugin',
};

const TEXTES: Record<Langue, Textes> = { fr, en, it };
const CLE = 'langue';

const connue = (valeur: string | null | undefined): valeur is Langue =>
  !!valeur && valeur in LANGUES;

/** Langue du lien (?lang=en, envoyé par le plugin), sinon choix déjà fait, sinon langue du navigateur, sinon anglais. */
function langueInitiale(): Langue {
  const demandee = new URLSearchParams(window.location.search).get('lang');
  if (connue(demandee)) return demandee;
  try {
    const choisie = localStorage.getItem(CLE);
    if (connue(choisie)) return choisie;
  } catch {
    // Stockage refusé par le navigateur : on se fie à sa langue.
  }
  return navigator.languages.map((l) => l.slice(0, 2)).find(connue) ?? 'en';
}

type Contexte = {
  langue: Langue;
  changer: (langue: Langue) => void;
  t: Textes;
  nombre: (valeur: number, options?: Intl.NumberFormatOptions) => string;
  date: (iso: string, options: Intl.DateTimeFormatOptions) => string;
};

const ContexteLangue = React.createContext<Contexte | null>(null);

export const Traduction: React.FunctionComponent<React.PropsWithChildren> = ({
  children,
}) => {
  const [langue, setLangue] = React.useState(langueInitiale);

  React.useEffect(() => {
    document.documentElement.lang = langue;
  }, [langue]);

  const valeur = React.useMemo<Contexte>(
    () => ({
      langue,
      changer: (choix) => {
        setLangue(choix);
        try {
          localStorage.setItem(CLE, choix);
        } catch {
          // Le choix vaut alors pour cette visite seulement.
        }
      },
      t: TEXTES[langue],
      nombre: (n, options) => n.toLocaleString(FORMATS[langue], options),
      date: (iso, options) =>
        new Date(iso).toLocaleString(FORMATS[langue], options),
    }),
    [langue],
  );
  return (
    <ContexteLangue.Provider value={valeur}>{children}</ContexteLangue.Provider>
  );
};

export function useLangue(): Contexte {
  const contexte = React.useContext(ContexteLangue);
  if (!contexte) throw new Error('useLangue hors de Traduction');
  return contexte;
}
