// Choix des questions et déroulé d'une partie. Règles pures.
export const TAILLE_RALLUMER = 6, TAILLE_DUEL = 2, NEUVES_ASCENSION = 8, SOMMET = 15, VIES = 3;

export function melanger(liste, hasard = Math.random) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

const vue = (etat, q) => q.id in etat.etoiles;
const due = (etat, q, jour) => vue(etat, q) && etat.etoiles[q.id].du <= jour;
const parAnciennete = (etat) => (a, b) => etat.etoiles[a.id].du - etat.etoiles[b.id].du;

/** Les questions qu'on a le droit de découvrir : la seconde constellation d'un thème attend que la première soit toute découverte. */
export function ouvertes(etat, questions) {
  const reste = new Set(questions.filter((q) => q.chapitre === 1 && !vue(etat, q)).map((q) => q.theme));
  return questions.filter((q) => q.chapitre === 1 || vue(etat, q) || !reste.has(q.theme));
}

/** Nouvelles questions faciles d'abord, en alternant les thèmes. */
function neuvesVariees(etat, questions, n, hasard) {
  const reste = melanger(ouvertes(etat, questions).filter((q) => !vue(etat, q)), hasard).sort((a, b) => a.niveau - b.niveau);
  const choix = [], compte = {};
  while (choix.length < n && reste.length) {
    let k = 0;
    reste.forEach((q, i) => {
      const cout = (x) => (compte[x.theme] ?? 0) * 2 + x.niveau;
      if (cout(q) < cout(reste[k])) k = i;
    });
    const [q] = reste.splice(k, 1);
    compte[q.theme] = (compte[q.theme] ?? 0) + 1;
    choix.push(q);
  }
  return choix;
}

function completer(choix, etat, liste, n) {
  const pris = new Set(choix.map((q) => q.id));
  const reste = liste.filter((q) => vue(etat, q) && !pris.has(q.id)).sort(parAnciennete(etat));
  return [...choix, ...reste].slice(0, n);
}

export function choisirRallumer(etat, questions, jour, hasard = Math.random) {
  const dues = questions.filter((q) => due(etat, q, jour)).sort(parAnciennete(etat)).slice(0, TAILLE_RALLUMER);
  const choix = [...dues, ...neuvesVariees(etat, questions, TAILLE_RALLUMER - dues.length, hasard)];
  return completer(choix, etat, questions, TAILLE_RALLUMER);
}

/** Une énigme à revoir et une nouvelle quand c'est possible. */
export function choisirDuels(etat, enigmes, jour, hasard = Math.random) {
  const dues = enigmes.filter((q) => due(etat, q, jour)).sort(parAnciennete(etat));
  const neuves = melanger(ouvertes(etat, enigmes).filter((q) => !vue(etat, q)), hasard);
  const choix = [...dues.slice(0, 1), ...neuves, ...dues.slice(1)].slice(0, TAILLE_DUEL);
  return completer(choix, etat, enigmes, TAILLE_DUEL);
}

export const niveauEtage = (etage) => (etage <= 4 ? 1 : etage <= 9 ? 2 : 3);

export function creerNuit(etat, questions, enigmes, jour, hasard = Math.random) {
  return {
    jour, etape: 'rallumer', i: 0,
    rallumer: choisirRallumer(etat, questions, jour, hasard).map((q) => q.id),
    duels: choisirDuels(etat, enigmes, jour, hasard).map((q) => q.id),
    etage: 0, erreurs: 0, neuves: 0, utilisees: [], gagnees: [], apprises: [],
  };
}

export const creerLibre = (jour) => ({ jour, libre: true, etage: 0, erreurs: 0, neuves: 0, utilisees: [], gagnees: [], apprises: [] });

/** Question suivante de l'Ascension, ou null s'il n'y en a plus. */
export function questionAscension(etat, questions, p, jour, hasard = Math.random) {
  const niveau = niveauEtage(p.etage + 1);
  const dejaCeSoir = new Set(p.rallumer ?? []);
  const dispo = ouvertes(etat, questions).filter((q) => !p.utilisees.includes(q.id) && !(p.libre && !vue(etat, q)));
  if (!dispo.length) return null;
  const quota = p.neuves < NEUVES_ASCENSION, tourNeuf = p.utilisees.length % 2 === 0;
  const rang = (q) => {
    const ecart = Math.abs(q.niveau - niveau) * 10;
    if (dejaCeSoir.has(q.id)) return ecart + 25;
    if (!vue(etat, q)) return ecart + (quota ? (tourNeuf ? 0 : 1.5) : 12);
    return ecart + (due(etat, q, jour) ? 1 : 2);
  };
  return melanger(dispo, hasard).reduce((a, b) => (rang(b) < rang(a) ? b : a));
}

export function finAscension(p) {
  if (p.erreurs >= VIES) return 'chute';
  if (!p.libre && p.etage >= SOMMET) return 'sommet';
  return null;
}

/** Le jeu libre s'ouvre dès la première Nuit terminée. */
export const libreOuvert = (etat) => etat.nuits > 0;
