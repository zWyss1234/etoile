import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { QUESTIONS, ENIGMES, THEMES } from '../data/questions.js';
import { FORMES, etoilesDe } from '../js/ciel.js';

test('240 questions et 48 énigmes, bien réparties', () => {
  assert.equal(QUESTIONS.length, 240); assert.equal(ENIGMES.length, 48);
  assert.equal(new Set([...QUESTIONS, ...ENIGMES].map((q) => q.id)).size, 288);
  for (const t of Object.keys(THEMES)) for (const c of [1, 2]) {
    assert.deepEqual([1, 2, 3].map((n) => QUESTIONS.filter((q) => q.theme === t && q.chapitre === c && q.niveau === n).length), [8, 6, 6]);
    assert.equal(ENIGMES.filter((q) => q.theme === t && q.chapitre === c).length, 4);
  }
});
test('quatre réponses différentes, une explication, une source', () => {
  for (const q of [...QUESTIONS, ...ENIGMES]) {
    assert.equal(new Set([q.bonne, ...q.fausses]).size, 4, q.id);
    assert.ok(q.explication && q.source && q.preuves.length, q.id);
  }
  for (const e of ENIGMES) assert.equal(e.indices.length, 4);
});
test('le mode sans réseau contient tous les fichiers', () => {
  const racine = new URL('..', import.meta.url), sw = readFileSync(new URL('sw.js', racine), 'utf8');
  for (const d of ['js', 'data', 'icones']) for (const f of readdirSync(new URL(d + '/', racine))) if (!f.startsWith('.')) assert.ok(sw.includes(`${d}/${f}`), `${d}/${f}`);
});
test('chaque étoile a une place, et les premières ne bougent pas', () => {
  for (const [t, l] of Object.entries({ histoire: 'h', geo: 'g', sciences: 's', arts: 'a', scene: 'c', monde: 'm' })) for (const c of [1, 2]) {
    const ids = etoilesDe(t, c).map((q) => q.id), { p, t: traits } = FORMES[t][c - 1];
    if (c === 1) assert.deepEqual(ids.slice(0, 12), [...Array.from({ length: 10 }, (_, i) => `${l}${i + 1}`), `d${l}1`, `d${l}2`]);
    assert.equal(p.length, ids.length);
    p.forEach((a, i) => {
      assert.ok(traits.flat().includes(i), `${t} ${i} sans trait`);
      p.slice(i + 1).forEach((b, k) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 9.5, `${t} ${i}-${i + 1 + k} trop proches`));
    });
  }
});
test('les questions du jeu ne se répètent pas', () => {
  assert.equal(new Set(QUESTIONS.map((q) => q.question)).size, QUESTIONS.length);
  assert.equal(new Set(ENIGMES.map((q) => q.bonne)).size, ENIGMES.length);
});
