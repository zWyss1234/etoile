// Les questions de Comète écrites à la main : outils/ecrites/<numéro du thème>-<nom>.txt
// Une ligne : niveau|question (ou quatre indices séparés par //)|bonne|trois fausses ; séparées|le petit plus|article Wikipédia|preuves ; séparées
import fs from 'node:fs';
const dossier = new URL('./ecrites/', import.meta.url);
const joli = (t) => t.trim().replace(/'/g, '’').replace(/\.\.\./g, '…').replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (\d{3})/g, '$1\u202f$2');
// Une ligne « # Version … » ouvre un nouveau lot : les lots récents passent devant dans Comète.
export const ECRITES = fs.readdirSync(dossier).filter((f) => /^\d-.*\.txt$/.test(f)).sort().flatMap((f) => { let lot = 0; return fs.readFileSync(new URL(f, dossier), 'utf8').split('\n').filter((l) => l).map((l) => {
  if (l[0] === '#') { if (l.startsWith('# Version')) lot++; return null; }
  const c = l.split('|'); if (c.length !== 7) throw new Error(`${f} : ${l}`);
  const [niveau, question, bonne, fausses, plus, article, preuves] = c, indices = question.split('//').map(joli);
  return { lot, theme: +f[0], niveau: +niveau, enonce: indices.length > 1 ? indices : indices[0], bonne: joli(bonne), fausses: fausses.split(';').map(joli), plus: joli(plus), article: article.trim(), preuves: preuves.split(';').map((p) => p.trim()) };
}).filter(Boolean); });
