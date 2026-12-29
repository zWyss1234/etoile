// Règles de Comète (l'ancien mode Hard, d'où les noms ici) : sans fin, trois erreurs, trois difficultés. Règles pures.
export const VIES_HARD = 3;
export const THEMES_HARD = ['Histoire', 'Géographie', 'Sciences', 'Arts et lettres', 'Cinéma et musique', 'Monde et société', 'Sport', 'Jeux vidéo'];
export const MODES = ['Facile', 'Normal', 'Difficile'];
const N = THEMES_HARD.length, PALIERS = 4;
/** rangs : où le joueur en est dans chaque file (thème, palier). records : par difficulté, tout mélangé puis un par thème. v : la banque de questions à laquelle ces rangs correspondent. tour : les prochains thèmes. choix : dernier réglage de l'annonce. */
export const hardNeuf = () => ({ v: 0, parties: 0, justes: 0, records: MODES.map(() => Array(N + 1).fill(0)), rangs: Array.from({ length: N }, () => Array(PALIERS).fill(0)), tour: [], signalees: [], choix: { mode: 1, theme: null }, partie: null });
/** theme : un numéro de thème, ou null pour tout mélanger. */
export const partieNeuve = (theme = null, mode = 1) => ({ theme, mode, n: 0, score: 0, justes: 0, serie: 0, mieux: 0, erreurs: 0, rates: [] });
const place = (theme) => (theme === null ? 0 : theme + 1);
export const recordDe = (h, theme, mode) => h.records[mode][place(theme)];

/** Palier de la n-ième question. 0 : les sujets les plus lus en France, 1 : connu, 2 : solide, 3 : pointu. */
export const niveauHard = (n, mode) => [
  () => (n < 10 ? 0 : n < 25 ? (n % 4 === 3 ? 1 : 0) : n % 2),
  () => (n < 6 ? n % 2 : n < 20 ? 1 : [1, 2, 1][n % 3]),
  () => (n < 5 ? (n === 4 ? 2 : 1) : n < 15 ? (n % 3 === 0 ? 1 : 2) : [2, 3, 3][n % 3]),
][mode]();
/** Secondes par indice : elles baissent au fil des questions, jusqu'à un plancher. */
export const rythme = (n, mode) => [Math.max(6, 9 - n * 0.05), Math.max(4.5, 7.5 - n * 0.08), Math.max(3.5, 6 - n * 0.1)][mode];
/** Secondes pour choisir après « Je sais », et nombre d'indices montrés d'entrée. */
export const CHOIX = [8, 6, 5];
export const DEPART = [2, 1, 1];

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
  if (h.v !== banque.v) { h.rangs = hardNeuf().rangs; h.v = banque.v; } // nouvelles questions : on les prend depuis le début
  const theme = h.partie.theme ?? themeSuivant(h, hasard), niveau = niveauHard(h.partie.n, h.partie.mode), file = banque.themes[theme][niveau];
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

/** Question écrite à la main : sa fiche porte le titre d'un article, et « qui » raconte le petit plus. */
export const ecrite = (q) => q.fiche.id.startsWith('w:');

/** valeur : 4 au premier indice, 1 au dernier, 2 pour une question directe. */
export function repondreHard(h, q, juste, valeur) {
  const p = h.partie;
  p.n++; h.rangs[q.theme][q.niveau]++;
  if (p.theme === null) h.tour.shift();
  if (juste) {
    p.serie++; p.justes++; h.justes++; p.mieux = Math.max(p.mieux, p.serie);
    p.score += valeur;
    if (p.serie % 5 === 0) p.score += 5; // prime toutes les cinq bonnes réponses de suite
  } else { p.serie = 0; p.erreurs++; p.rates.push([q.fiche.id, q.sujet ? `${q.fiche.nom} : ${q.bonne}` : ecrite(q) && q.question ? `${q.question} ${q.bonne}` : q.fiche.nom, q.fiche.qui]); }
  return p;
}
export const finiHard = (p) => p.erreurs >= VIES_HARD;

/** Clôt la partie ; rend vrai si le record est battu. */
export function cloreHard(h) {
  const { theme, mode, score } = h.partie, battu = score > recordDe(h, theme, mode);
  if (battu) h.records[mode][place(theme)] = score;
  h.parties++; h.partie = null;
  return battu;
}

const entier = (x) => Number.isInteger(x) && x >= 0;
export function relireHard(b) {
  const h = hardNeuf();
  if (!b || typeof b !== 'object') return h;
  for (const c of ['v', 'parties', 'justes']) if (entier(b[c])) h[c] = b[c];
  if (Array.isArray(b.records) && b.records.length === MODES.length && b.records.every((l) => Array.isArray(l) && l.length === N + 1 && l.every(entier))) h.records = b.records.map((l) => [...l]);
  else { // avant Comète, il n'y avait que le mode Hard : ses records passent en Difficile (« Sport et jeux » va à Sport)
    if (entier(b.record)) h.records[2][0] = b.record;
    if (Array.isArray(b.records) && b.records.length === 7 && b.records.every(entier)) b.records.forEach((r, i) => { h.records[2][i + 1] = r; });
  }
  if (Array.isArray(b.rangs) && b.rangs.length === N && b.rangs.every((l) => Array.isArray(l) && l.length === PALIERS && l.every(entier))) h.rangs = b.rangs.map((l) => [...l]);
  if (Array.isArray(b.tour) && b.tour.every((x) => entier(x) && x < N)) h.tour = [...b.tour];
  if (Array.isArray(b.signalees)) h.signalees = b.signalees.filter((s) => typeof s?.cle === 'string' && typeof s.texte === 'string');
  const mode = (m) => entier(m) && m < MODES.length, theme = (t) => t === null || (entier(t) && t < N);
  if (b.choix && mode(b.choix.mode) && theme(b.choix.theme)) h.choix = { mode: b.choix.mode, theme: b.choix.theme };
  const p = b.partie;
  if (p && ['n', 'score', 'justes', 'serie', 'mieux', 'erreurs'].every((c) => entier(p[c])) && p.erreurs < VIES_HARD
    && Array.isArray(p.rates) && p.rates.every((r) => Array.isArray(r) && /^(Q\d+$|w:.)/.test(r[0]) && r.slice(1).every((t) => typeof t === 'string'))
    && theme(p.theme ?? null) && mode(p.mode ?? 2)) h.partie = { ...p, theme: p.theme ?? null, mode: p.mode ?? 2 };
  return h;
}
