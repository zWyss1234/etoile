// Retrouve chaque preuve dans l'article Wikipédia cité et montre la phrase, pour relecture.
// Une seule demande pour 24 articles : rapide, et poli avec Wikipédia. Avec des identifiants : ne relit que ceux-là, et montre les phrases.
import { TOUT } from '../data/questions.js';
const montrer = process.argv.slice(2);
const net = (s) => s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
  .replace(/\{\{(?:unité|nombre|nobr|date-?|formatnum:?)\|?([^{}]*)\}\}/gi, (_, x) => x.replace(/\|/g, ' ')).replace(/'{2,}/g, '')
  .replace(/&nbsp;|[\u00a0\u202f]/g, ' ').replace(/’/g, "'");
const liste = [...TOUT.values()].filter((q) => !montrer.length || montrer.includes(q.id)), titres = [...new Set(liste.map((q) => q.source))], lots = [];
for (let i = 0; i < titres.length; i += 24) lots.push(titres.slice(i, i + 24));
const textes = new Map();
const attendre = (s) => new Promise((f) => setTimeout(f, s * 1000));
for (const lot of lots) {
  const demander = () => fetch('https://fr.wikipedia.org/w/api.php', { method: 'POST', headers: { 'User-Agent': 'verificateur-de-quiz/1.0' }, signal: AbortSignal.timeout(20000),
    body: new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: 1, format: 'json', formatversion: 2, titles: lot.join('|') }) });
  let r = await demander();
  for (let k = 1; r.status === 429 && k < 6; k++) { await attendre(+(r.headers.get('retry-after') ?? 0) || 15 * k); r = await demander(); } // Wikipédia demande de ralentir
  if (!r.ok) throw new Error(`Wikipédia répond ${r.status}, réessayer plus tard`);
  const { query } = await r.json();
  const vers = Object.fromEntries([...(query.normalized ?? []), ...(query.redirects ?? [])].map((x) => [x.from, x.to]));
  const pages = Object.fromEntries(query.pages.map((p) => [p.title, p.revisions?.[0].slots.main.content]));
  for (const t of lot) { let f = t; while (vers[f] && vers[f] !== f) f = vers[f]; textes.set(t, pages[f] && net(pages[f])); }
}
let manques = 0;
for (const q of liste) {
  const t = textes.get(q.source), lignes = [];
  if (!t) { manques++; console.log(`${q.id} ARTICLE ABSENT ${q.source}`); continue; }
  let trou = false;
  for (const p of q.preuves) {
    const i = t.toLowerCase().indexOf(net(p).toLowerCase());
    if (i < 0) { manques++; trou = true; }
    lignes.push(i < 0 ? `  MANQUE ${p}` : `  ${p}: …${t.slice(Math.max(0, i - 90), i + 110).replace(/\n/g, ' ')}…`);
  }
  if (trou || montrer.includes(q.id)) console.log(`${q.id} [${q.source}]\n${lignes.join('\n')}`);
}
console.log(`${liste.length} fiches, preuves manquantes : ${manques}`);
