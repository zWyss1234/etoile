// Combien de fois chaque sujet est lu sur le Wikipédia français en 60 jours : c'est ce qui décide des questions « facile ».
// Usage : node outils/notoriete.mjs <dossier des faits>, après un premier passage de outils/banque.mjs. Reprend là où il s'est arrêté.
import fs from 'node:fs';
import path from 'node:path';
const d = process.argv[2], sortie = path.join(d, 'vues.json');
const vues = fs.existsSync(sortie) ? JSON.parse(fs.readFileSync(sortie, 'utf8')) : {};
const ids = JSON.parse(fs.readFileSync(path.join(d, 'sujets.json'), 'utf8')).filter((i) => !(i in vues));
const attendre = (s) => new Promise((r) => setTimeout(r, s * 1000));
async function lire(site, p) {
  for (let k = 0; k < 10; k++) {
    try {
      const r = await fetch(`https://${site}/w/api.php?format=json&formatversion=2&${new URLSearchParams(p)}`, { headers: { 'User-Agent': 'quiz-builder/1.0' }, signal: AbortSignal.timeout(30000) });
      if (r.ok) { await attendre(1.5); return await r.json(); }
      await attendre((+(r.headers.get('retry-after') ?? 0) || 15 * (k + 1)) + 1); // Wikipédia demande de ralentir
    } catch { await attendre(2 * (k + 1)); }
  }
  throw Error('Wikipédia ne répond pas');
}
const lots = []; for (let i = 0; i < ids.length; i += 50) lots.push(ids.slice(i, i + 50));
let faits = 0;
async function lot(l) {
  const e = await lire('www.wikidata.org', { action: 'wbgetentities', props: 'sitelinks', sitefilter: 'frwiki', ids: l.join('|') });
  const titres = new Map(); for (const [id, x] of Object.entries(e.entities)) if (x.sitelinks?.frwiki) titres.set(x.sitelinks.frwiki.title, id);
  const compte = Object.fromEntries(l.map((i) => [i, 0]));
  let suite = {};
  while (titres.size && suite) {
    const r = await lire('fr.wikipedia.org', { action: 'query', prop: 'pageviews', pvipdays: 60, titles: [...titres.keys()].join('|'), ...suite });
    for (const p of r.query?.pages ?? []) if (p.pageviews && titres.has(p.title)) compte[titres.get(p.title)] = Object.values(p.pageviews).reduce((a, b) => a + (b ?? 0), 0);
    suite = r.continue ?? null;
  }
  Object.assign(vues, compte);
  fs.writeFileSync(sortie, JSON.stringify(vues)); console.log(`${++faits} faits, reste ${lots.length}`);
}
while (lots.length) await lot(lots.shift()); // une demande à la fois
fs.writeFileSync(sortie, JSON.stringify(vues));
console.log(Object.keys(vues).length, 'sujets, dont', Object.values(vues).filter((v) => !v).length, 'sans lecture');
