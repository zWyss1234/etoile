import { hardNeuf, relireHard } from './hard.js';
import { relireDefi } from './defi.js';
// Règles de mémoire. Aucune dépendance à l'écran ni à l'horloge : le jour est toujours passé en paramètre.
export const INTERVALLES = [1, 3, 7, 16, 35];
export const CHANGEMENT_DE_JOUR = 4; // heure du matin

export function jourDe(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (date.getHours() < CHANGEMENT_DE_JOUR) d.setDate(d.getDate() - 1);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
}

export function etatNeuf() {
  return {
    v: 1, etoiles: {}, record: 0, nuits: 0, nuit: null,
    serie: { n: 0, dernier: null, pardon: null }, jours: [],
    reglages: { sons: true, lent: false }, hard: hardNeuf(), defi: null, defis: [],
  };
}

/** Enregistre une réponse. eclat (1 à 4) : force de l'étoile dans un Duel. */
export function repondre(etat, id, juste, jour, eclat = 2) {
  const e = etat.etoiles[id];
  if (!e) {
    etat.etoiles[id] = { niveau: juste ? 1 : 0, du: jour + 1, eclat: juste ? eclat : 0 };
  } else if (!juste) {
    e.niveau = 0; e.du = jour + 1;
  } else {
    e.eclat = Math.max(e.eclat, eclat);
    if (jour >= e.du) {
      e.niveau = Math.min(e.niveau + 1, INTERVALLES.length);
      e.du = jour + INTERVALLES[e.niveau - 1];
    }
  }
  return etat.etoiles[id];
}

/** 'inconnue' | 'ratee' | 'pale' | 'allumee' */
export function aspect(etat, id, jour) {
  const e = etat.etoiles[id];
  if (!e) return 'inconnue';
  if (e.niveau === 0) return 'ratee';
  return jour >= e.du ? 'pale' : 'allumee';
}

const pardonPossible = (s, jour) => s.pardon === null || jour - s.pardon > 7;

export function serieVisible(etat, jour) {
  const s = etat.serie;
  if (s.dernier === null) return 0;
  const ecart = jour - s.dernier;
  if (ecart <= 1 || (ecart === 2 && pardonPossible(s, jour))) return s.n;
  return 0;
}

export function compterNuit(etat, jour) {
  const s = etat.serie;
  if (s.dernier !== null && jour <= s.dernier) return s.n; // déjà jouée, ou horloge reculée
  const ecart = s.dernier === null ? Infinity : jour - s.dernier;
  if (ecart === 1) s.n += 1;
  else if (ecart === 2 && pardonPossible(s, jour)) { s.n += 1; s.pardon = jour - 1; }
  else s.n = 1;
  s.dernier = jour;
  etat.jours = [...etat.jours, jour].slice(-14); // pour montrer la semaine
  etat.nuits += 1;
  return s.n;
}

const entier = (x, min = 0) => Number.isInteger(x) && x >= min;

/** Rend un état sûr à partir d'une donnée quelconque, ou null si elle est inutilisable. */
export function relire(brut) {
  if (!brut || typeof brut !== 'object' || brut.v !== 1 || !brut.etoiles || typeof brut.etoiles !== 'object') return null;
  const etat = etatNeuf();
  for (const [id, e] of Object.entries(brut.etoiles)) {
    if (/^[a-z0-9-]{1,20}$/.test(id) && e && entier(e.niveau) && e.niveau <= INTERVALLES.length && entier(e.du))
      etat.etoiles[id] = { niveau: e.niveau, du: e.du, eclat: entier(e.eclat) ? Math.min(e.eclat, 4) : 1 };
  }
  if (entier(brut.record)) etat.record = brut.record;
  if (entier(brut.nuits)) etat.nuits = brut.nuits;
  const s = brut.serie;
  if (s && entier(s.n) && entier(s.dernier)) etat.serie = { n: s.n, dernier: s.dernier, pardon: entier(s.pardon) ? s.pardon : null };
  if (Array.isArray(brut.jours) && brut.jours.every((x) => entier(x))) etat.jours = brut.jours.slice(-14);
  else if (etat.serie.dernier !== null) // ancienne sauvegarde : on retrouve les jours grâce à la série
    for (let d = etat.serie.dernier, k = Math.min(etat.serie.n, 14); k > 0; d--) if (d !== etat.serie.pardon) { etat.jours.unshift(d); k--; }
  for (const c of ['sons', 'lent']) if (typeof brut.reglages?.[c] === 'boolean') etat.reglages[c] = brut.reglages[c];
  etat.hard = relireHard(brut.hard);
  Object.assign(etat, relireDefi(brut));
  const n = brut.nuit;
  const ids = (l) => Array.isArray(l) && l.every((x) => typeof x === 'string');
  if (n && entier(n.jour) && ['rallumer', 'duel', 'ascension', 'fini'].includes(n.etape)
    && ids(n.rallumer) && ids(n.duels) && ids(n.utilisees) && ids(n.gagnees) && ids(n.apprises)
    && entier(n.i) && entier(n.etage) && entier(n.erreurs) && entier(n.neuves)) etat.nuit = n;
  return etat;
}
