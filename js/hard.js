// Règles du mode Hard : sans fin, trois erreurs, des questions de plus en plus pointues. Règles pures.
export const VIES_HARD = 3;
export const THEMES_HARD = ['Histoire', 'Géographie', 'Sciences', 'Arts et lettres', 'Cinéma et musique', 'Monde et société', 'Sport et jeux'];
const N = THEMES_HARD.length;
/** rangs : où le joueur en est dans chaque file (thème, niveau). records : un par thème. tour : les prochains thèmes. */
export const hardNeuf = () => ({ record: 0, parties: 0, justes: 0, records: Array(N).fill(0), rangs: Array.from({ length: N }, () => [0, 0, 0]), tour: [], signalees: [], partie: null });
/** theme : un numéro de thème, ou null pour tout mélanger. */
export const partieNeuve = (theme = null) => ({ theme, n: 0, score: 0, justes: 0, serie: 0, mieux: 0, erreurs: 0, rates: [] });
export const recordDe = (h, theme) => (theme === null ? h.record : h.records[theme]);

/** 0 : très connu, 1 : solide, 2 : pointu. */
export const niveauHard = (n) => (n < 5 ? n % 5 === 4 ? 1 : 0 : n < 15 ? (n % 3 === 0 ? 0 : 1) : [1, 2, 2][n % 3]);
/** Secondes par indice : 6 au début, 3,5 à partir de la 25e question. */
export const rythme = (n) => Math.max(3.5, 6 - n * 0.1);

/** Chaque thème passe une fois avant de revenir, jamais deux fois de suite. */
function themeSuivant(h, hasard) {
  if (!h.tour.length) {
    const l = Array.from({ length: N }, (_, i) => i);
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    if (l[0] === h.dernier) l.push(l.shift());
    h.tour = l;
  }
  return (h.dernier = h.tour[0]);
}
/** Une question est reconnue par sa réponse et son début : cela suffit pour ne plus la poser. */
const cleQ = (enonce, id) => `${id} ${[].concat(enonce)[0].slice(0, 60)}`;

/** Les files sont déjà mélangées : rien ne revient avant d'avoir vu toute la file. */
export function questionHard(h, banque, hasard = Math.random) {
  const theme = h.partie.theme ?? themeSuivant(h, hasard), niveau = niveauHard(h.partie.n), file = banque.themes[theme][niveau];
  let ligne;
  for (let k = 0; k <= h.signalees.length; k++) { // on saute les questions signalées
    ligne = file[h.rangs[theme][niveau] % file.length];
    if (!h.signalees.some((s) => s.cle === cleQ(ligne[0], banque.fiches[ligne[1]][0]))) break;
    h.rangs[theme][niveau]++;
  }
  const [enonce, bonne, fausses, sujet] = ligne;
  const fiche = (i) => ({ id: banque.fiches[i][0], nom: banque.fiches[i][1], qui: banque.fiches[i][2] });
  return { ...(typeof enonce === 'string' ? { question: enonce } : { indices: enonce }), fiche: fiche(sujet ?? bonne), sujet: sujet !== undefined, bonne: banque.fiches[bonne][1], fausses: fausses.map((i) => banque.fiches[i][1]), niveau, theme, cle: cleQ(enonce, banque.fiches[bonne][0]) };
}
export const estSignalee = (h, q) => h.signalees.some((s) => s.cle === q.cle);
export function signaler(h, q) {
  if (estSignalee(h, q)) h.signalees = h.signalees.filter((s) => s.cle !== q.cle);
  else h.signalees.push({ cle: q.cle, texte: `${[].concat(q.question ?? q.indices).join(' / ')} → ${q.bonne}` });
}

/** valeur : 4 au premier indice, 1 au dernier, 2 pour une question directe. */
export function repondreHard(h, q, juste, valeur) {
  const p = h.partie;
  p.n++; h.rangs[q.theme][q.niveau]++;
  if (p.theme === null) h.tour.shift();
  if (juste) {
    p.serie++; p.justes++; h.justes++; p.mieux = Math.max(p.mieux, p.serie);
    p.score += valeur;
    if (p.serie % 5 === 0) p.score += 5; // prime toutes les cinq bonnes réponses de suite
  } else { p.serie = 0; p.erreurs++; p.rates.push([q.fiche.id, q.sujet ? `${q.fiche.nom} : ${q.bonne}` : q.fiche.nom, q.fiche.qui]); }
  return p;
}
export const finiHard = (p) => p.erreurs >= VIES_HARD;

/** Clôt la partie ; rend vrai si le record est battu. */
export function cloreHard(h) {
  const { theme, score } = h.partie, battu = score > recordDe(h, theme);
  if (battu) { if (theme === null) h.record = score; else h.records[theme] = score; } h.parties++; h.partie = null;
  return battu;
}

const entier = (x) => Number.isInteger(x) && x >= 0;
export function relireHard(b) {
  const h = hardNeuf();
  if (!b || typeof b !== 'object') return h;
  for (const c of ['record', 'parties', 'justes']) if (entier(b[c])) h[c] = b[c];
  // Les anciennes sauvegardes n'avaient pas de thèmes : leurs rangs repartent de zéro, le record reste
  if (Array.isArray(b.records) && b.records.length === N && b.records.every(entier)) h.records = [...b.records];
  if (Array.isArray(b.rangs) && b.rangs.length === N && b.rangs.every((l) => Array.isArray(l) && l.length === 3 && l.every(entier))) h.rangs = b.rangs.map((l) => [...l]);
  if (Array.isArray(b.tour) && b.tour.every((x) => entier(x) && x < N)) h.tour = [...b.tour];
  if (Array.isArray(b.signalees)) h.signalees = b.signalees.filter((s) => typeof s?.cle === 'string' && typeof s.texte === 'string');
  const p = b.partie;
  if (p && ['n', 'score', 'justes', 'serie', 'mieux', 'erreurs'].every((c) => entier(p[c])) && p.erreurs < VIES_HARD
    && Array.isArray(p.rates) && p.rates.every((r) => Array.isArray(r) && /^Q\d+$/.test(r[0]) && r.slice(1).every((t) => typeof t === 'string'))
    && (p.theme == null || (entier(p.theme) && p.theme < N))) h.partie = { ...p, theme: p.theme ?? null };
  return h;
}
