// Règles du mode Hard : sans fin, trois erreurs, des questions de plus en plus pointues. Règles pures.
export const VIES_HARD = 3;
export const hardNeuf = () => ({ record: 0, parties: 0, justes: 0, depart: null, rangs: [0, 0, 0], partie: null });
export const partieNeuve = () => ({ n: 0, score: 0, justes: 0, serie: 0, mieux: 0, erreurs: 0, rates: [] });

/** 0 : très connu, 1 : solide, 2 : pointu. */
export const niveauHard = (n) => (n < 5 ? n % 5 === 4 ? 1 : 0 : n < 15 ? (n % 3 === 0 ? 0 : 1) : [1, 2, 2][n % 3]);
/** Secondes par indice : 6 au début, 3,5 à partir de la 25e question. */
export const rythme = (n) => Math.max(3.5, 6 - n * 0.1);

/** Chaque niveau est une longue file déjà mélangée, parcourue d'un point de départ propre au joueur : rien ne revient avant d'avoir tout vu. */
export function questionHard(h, banque, hasard = Math.random) {
  h.depart ??= Math.floor(hasard() * 1e6);
  const niveau = niveauHard(h.partie.n), file = banque.niveaux[niveau];
  const [enonce, bonne, fausses] = file[(h.depart + h.rangs[niveau]) % file.length];
  const fiche = (i) => ({ id: banque.fiches[i][0], nom: banque.fiches[i][1], qui: banque.fiches[i][2] });
  return { ...(typeof enonce === 'string' ? { question: enonce } : { indices: enonce }), fiche: fiche(bonne), bonne: banque.fiches[bonne][1], fausses: fausses.map((i) => banque.fiches[i][1]), niveau };
}

/** valeur : 4 au premier indice, 1 au dernier, 2 pour une question directe. */
export function repondreHard(h, q, juste, valeur) {
  const p = h.partie;
  p.n++; h.rangs[q.niveau]++;
  if (juste) {
    p.serie++; p.justes++; h.justes++; p.mieux = Math.max(p.mieux, p.serie);
    p.score += valeur;
    if (p.serie % 5 === 0) p.score += 5; // prime toutes les cinq bonnes réponses de suite
  } else { p.serie = 0; p.erreurs++; p.rates.push([q.fiche.id, q.fiche.nom, q.fiche.qui]); }
  return p;
}
export const finiHard = (p) => p.erreurs >= VIES_HARD;

/** Clôt la partie ; rend vrai si le record est battu. */
export function cloreHard(h) {
  const battu = h.partie.score > h.record;
  h.record = Math.max(h.record, h.partie.score); h.parties++; h.partie = null;
  return battu;
}

const entier = (x) => Number.isInteger(x) && x >= 0;
export function relireHard(b) {
  const h = hardNeuf();
  if (!b || typeof b !== 'object') return h;
  for (const c of ['record', 'parties', 'justes']) if (entier(b[c])) h[c] = b[c];
  if (entier(b.depart)) h.depart = b.depart;
  if (Array.isArray(b.rangs) && b.rangs.length === 3 && b.rangs.every(entier)) h.rangs = [...b.rangs];
  const p = b.partie;
  if (p && ['n', 'score', 'justes', 'serie', 'mieux', 'erreurs'].every((c) => entier(p[c])) && p.erreurs < VIES_HARD
    && Array.isArray(p.rates) && p.rates.every((r) => Array.isArray(r) && /^Q\d+$/.test(r[0]) && r.slice(1).every((t) => typeof t === 'string'))) h.partie = p;
  return h;
}
