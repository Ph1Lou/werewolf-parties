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
  victoires: 'Victoires',
  taux: 'Taux de victoires',
  regles: 'Règles du jeu',
  adresseRegles: 'https://werewolf-rules.ph1lou.fr/',
  api: 'Documentation de l’API',
  telecharger: 'Télécharger le plugin',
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
  victoires: 'Wins',
  taux: 'Win rate',
  regles: 'Game rules',
  adresseRegles: 'https://werewolf-rules.ph1lou.fr/en/',
  api: 'API documentation',
  telecharger: 'Download the plugin',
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
  victoires: 'Vittorie',
  taux: 'Percentuale di vittorie',
  regles: 'Regole del gioco',
  adresseRegles: 'https://werewolf-rules.ph1lou.fr/it/',
  api: 'Documentazione dell’API',
  telecharger: 'Scaricare il plugin',
};

const TEXTES: Record<Langue, Textes> = { fr, en, it };
const CLE = 'langue';

const connue = (valeur: string | null | undefined): valeur is Langue =>
  !!valeur && valeur in LANGUES;

/** Choix déjà fait, sinon langue du navigateur, sinon anglais. */
function langueInitiale(): Langue {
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
