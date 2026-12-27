import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { QUESTIONS, ENIGMES, THEMES } from '../data/questions.js';

test('60 questions et 12 énigmes, bien réparties', () => {
  assert.equal(QUESTIONS.length, 60); assert.equal(ENIGMES.length, 12);
  assert.equal(new Set([...QUESTIONS, ...ENIGMES].map((q) => q.id)).size, 72);
  for (const t of Object.keys(THEMES)) {
    assert.deepEqual([1, 2, 3].map((n) => QUESTIONS.filter((q) => q.theme === t && q.niveau === n).length), [4, 3, 3]);
    assert.equal(ENIGMES.filter((q) => q.theme === t).length, 2);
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
