// Cherche les preuves de chaque question écrite à la main dans son article Wikipédia. Usage : node outils/verifier-ecrites.mjs <fichier où garder les articles>
import fs from 'node:fs';
import { ECRITES } from './ecrites.mjs';
const cache = process.argv[2], textes = fs.existsSync(cache) ? JSON.parse(fs.readFileSync(cache)) : {};
const net = (s) => s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\{\{(?:unité|nombre|nobr|nb|date-?|formatnum:?)\|?([^{}]*)\}\}/gi, (_, x) => x.replace(/\|/g, ' ')).replace(/'{2,}/g, '').replace(/&nbsp;|[\u00a0\u202f]/g, ' ').replace(/’/g, "'");
const plat = (t) => net(t).toLowerCase().replace(/(\d) (?=\d{3})/g, '$1'), attendre = (s) => new Promise((f) => setTimeout(f, s * 1000));
const titres = [...new Set(ECRITES.map((q) => q.article))].filter((t) => !(t in textes));
const lots = []; for (let i = 0; i < titres.length; i += 20) lots.push(titres.slice(i, i + 20));
async function lire(lot) {
  const demander = () => fetch('https://fr.wikipedia.org/w/api.php', { method: 'POST', headers: { 'User-Agent': 'verificateur-de-quiz/1.0' }, signal: AbortSignal.timeout(30000), body: new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: 1, format: 'json', formatversion: 2, titles: lot.join('|') }) });
  let r = await demander(); for (let k = 1; r.status === 429 && k < 8; k++) { await attendre(+(r.headers.get('retry-after') ?? 0) || 10 * k); r = await demander(); }
  if (!r.ok) throw new Error(`Wikipédia répond ${r.status}`);
  const { query } = await r.json(), vers = Object.fromEntries([...(query.normalized ?? []), ...(query.redirects ?? [])].map((x) => [x.from, x.to]));
  const pages = Object.fromEntries(query.pages.map((p) => [p.title, p.revisions?.[0].slots.main.content ?? '']));
  for (const t of lot) { let f = t; while (vers[f] && vers[f] !== f) f = vers[f]; if (pages[f] !== undefined) textes[t] = pages[f]; }
  fs.writeFileSync(cache, JSON.stringify(textes));
}
await Promise.all([0, 1, 2].map(async () => { while (lots.length) await lire(lots.shift()); })); // trois à la fois, pas plus : Wikipédia est partagée
let trous = 0;
for (const q of ECRITES) { const t = plat(textes[q.article] ?? ''), m = t.length < 400 ? [`ARTICLE ${t ? 'court ou homonymie' : 'absent'}`] : q.preuves.filter((p) => !t.includes(plat(p))); if (m.length) { trous++; console.log(`${q.theme} [${q.article}] ${m.join(' ; ')} — ${q.bonne}`); } }
console.log(`${ECRITES.length} questions, ${trous} à revoir`);
