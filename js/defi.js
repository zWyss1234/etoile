// Le défi du jour : dix questions, les mêmes pour tout le monde, une seule tentative. Règles pures.
import { questionDe, ecrite } from './hard.js';
export const TAILLE_DEFI = 10;
export const PAS = { indice: 8, choix: 7, directe: 14 }; // secondes
const THEMES = 8;
/** Trois faciles, quatre moyennes, trois dures : [premier paliers de la banque, combien de questions du défi y puisent, rang parmi elles] */
const place = (i) => (i < 3 ? [[0], 3, i] : i < 7 ? [[1], 4, i - 3] : [[2, 3], 3, i - 7]);

/** La i-ème question du jour. Chaque thème passe, et une question ne revient qu'une fois sa réserve épuisée. Seulement des questions écrites à la main. */
export function questionDefi(banque, jour, i) {
  const [paliers, combien, rang] = place(i), theme = (jour + i * 3) % THEMES, tour = Math.floor((jour + i * 3) / THEMES);
  const reserve = paliers.flatMap((p) => banque.themes[theme][p].map((ligne) => questionDe(banque, theme, p, ligne)).filter(ecrite)).reverse(); // Comète commence par l'autre bout
  return reserve[(tour * combien + rang) % reserve.length];
}
export const defiNeuf = (jour) => ({ jour, res: [], rates: [] });
export const defiDuJour = (etat, jour) => (etat.defi?.jour === jour ? etat.defi : null);
export const finiDefi = (d) => d.res.length >= TAILLE_DEFI;
export const justesDe = (d) => d.res.filter(Boolean).length;
export const pointsDe = (d) => d.res.reduce((a, b) => a + b, 0);
/** Enregistre une réponse ; la dernière range le résultat dans l'historique. */
export function repondreDefi(etat, juste, valeur, rate) {
  const d = etat.defi;
  if (finiDefi(d)) return d;
  d.res.push(juste ? valeur : 0);
  if (!juste) d.rates.push(rate);
  if (finiDefi(d)) etat.defis = [...etat.defis, { jour: d.jour, justes: justesDe(d), points: pointsDe(d) }].slice(-60);
  return d;
}
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dateDe = (jour) => { const d = new Date(jour * 864e5); return { n: d.getUTCDate(), mois: MOIS[d.getUTCMonth()], texte: `${d.getUTCDate() === 1 ? '1er' : d.getUTCDate()} ${MOIS[d.getUTCMonth()]}` }; };
/** Le résultat à envoyer, sans rien dévoiler des questions. */
export const messageDefi = (d, adresse) => `Étoile, défi du ${dateDe(d.jour).texte}\n${justesDe(d)}/${TAILLE_DEFI}, ${pointsDe(d)} points\n${d.res.map((v) => (v ? '⭐' : '⚫')).join('')}\n${adresse}`;

const entier = (x) => Number.isInteger(x) && x >= 0;
export function relireDefi(b) {
  const defis = Array.isArray(b.defis) ? b.defis.filter((x) => x && entier(x.jour) && entier(x.justes) && entier(x.points)).map(({ jour, justes, points }) => ({ jour, justes, points })).slice(-60) : [];
  const d = b.defi, bon = d && entier(d.jour) && Array.isArray(d.res) && d.res.length <= TAILLE_DEFI && d.res.every((v) => entier(v) && v <= 4)
    && Array.isArray(d.rates) && d.rates.length <= TAILLE_DEFI && d.rates.every((r) => Array.isArray(r) && r.length === 3 && /^(Q\d+$|w:.)/.test(r[0]) && r.every((t) => typeof t === 'string'));
  return { defi: bon ? { jour: d.jour, res: [...d.res], rates: d.rates.map((r) => [...r]) } : null, defis };
}
