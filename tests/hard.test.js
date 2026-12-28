import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hardNeuf, partieNeuve, questionHard, repondreHard, finiHard, cloreHard, relireHard, niveauHard, rythme, signaler, recordDe, THEMES_HARD } from '../js/hard.js';
import { etatNeuf, relire } from '../js/memoire.js';
const banque = JSON.parse(readFileSync(new URL('../data/banque.json', import.meta.url), 'utf8'));

test('la banque tient ses promesses', () => {
  const tout = banque.themes.flat(2);
  assert.ok(tout.length > 13000); assert.equal(banque.themes.length, THEMES_HARD.length);
  for (const t of banque.themes) for (const l of t) assert.ok(l.length > 100);
  assert.equal(new Set(tout.map((q) => JSON.stringify(q[0]))).size, tout.length, 'énoncés en double');
  for (const [enonce, bonne, fausses, sujet] of tout) {
    assert.ok(sujet === undefined || banque.fiches[sujet]);
    const noms = [bonne, ...fausses].map((i) => banque.fiches[i][1]);
    assert.equal(new Set(noms).size, 4, String(enonce));
    if (typeof enonce !== 'string') assert.equal(new Set(enonce).size, 4, noms[0]);
    const mot = typeof enonce === 'string' ? null : new RegExp(`(?<!\\p{L})${noms[0].replace(/[^\p{L}\p{N} ]/gu, '.')}(?!\\p{L})`, 'iu');
    for (const t of [].concat(enonce)) { assert.ok(!/undefined|null|NaN|\bQ\d{2,}/.test(t), t); assert.ok(!mot?.test(t), `${noms[0]} dans « ${t} »`); }
  }
  for (const [id, nom, qui] of banque.fiches) assert.ok(/^Q\d+$/.test(id) && nom && qui, nom);
});
test('aucune question ne revient avant d’avoir vu tout son niveau', () => {
  const h = hardNeuf(), vues = new Set(), total = banque.themes[3][0].length; h.partie = partieNeuve(3);
  for (let i = 0; i < total; i++) { h.partie.n = 0; const q = questionHard(h, banque); assert.equal(q.niveau, 0); assert.equal(q.theme, 3); vues.add(q.question ?? q.indices.join()); repondreHard(h, q, true, 2); }
  assert.equal(vues.size, total);
});
test('trois erreurs arrêtent la partie, le record reste', () => {
  const h = hardNeuf(); h.partie = partieNeuve();
  const q = () => questionHard(h, banque, () => 0.5);
  for (let i = 0; i < 5; i++) repondreHard(h, q(), true, 4);
  assert.equal(h.partie.score, 25); // 5 × 4, plus la prime de série
  for (let i = 0; i < 3; i++) { assert.ok(!finiHard(h.partie)); repondreHard(h, q(), false, 4); }
  assert.ok(finiHard(h.partie)); assert.equal(h.partie.rates.length, 3);
  assert.equal(cloreHard(h), true); assert.equal(h.record, 25); assert.equal(h.partie, null);
});
test('tous les thèmes passent avant de revenir', () => {
  const h = hardNeuf(), vus = []; h.partie = partieNeuve();
  for (let i = 0; i < 70; i++) { const q = questionHard(h, banque); assert.equal(questionHard(h, banque).cle, q.cle); vus.push(q.theme); repondreHard(h, q, true, 1); }
  for (let i = 0; i < 70; i += 7) assert.equal(new Set(vus.slice(i, i + 7)).size, 7);
  for (let i = 1; i < 70; i++) assert.notEqual(vus[i], vus[i - 1]);
});
test('chaque thème a son record, une question signalée ne revient pas', () => {
  const h = hardNeuf(); h.record = 50; h.partie = partieNeuve(6);
  const q = questionHard(h, banque); signaler(h, q); assert.notEqual(questionHard(h, banque).cle, q.cle);
  repondreHard(h, q, true, 4); assert.equal(cloreHard(h), true); assert.equal(recordDe(h, 6), 4); assert.equal(h.record, 50);
  signaler(h, q); assert.equal(h.signalees.length, 0);
});
test('ça devient plus dur et plus rapide', () => {
  assert.ok(niveauHard(0) === 0 && niveauHard(40) >= 1);
  assert.ok(rythme(30) < rythme(0) && rythme(500) === 3.5);
});
test('la progression Hard survit à un rechargement, les données abîmées sont écartées', () => {
  const e = etatNeuf(); e.hard.record = 42; e.hard.partie = partieNeuve(); e.hard.partie.score = 7; e.hard.rangs[2] = [3, 2, 1]; e.hard.records[4] = 9; e.hard.tour = [3, 1];
  assert.deepEqual(relire(JSON.parse(JSON.stringify(e)), new Map()).hard, e.hard);
  assert.deepEqual(relireHard({ record: -1, rangs: ['a'], partie: { n: 'x' } }), hardNeuf());
  assert.deepEqual(relireHard(undefined), hardNeuf()); // sauvegarde d'avant le mode Hard
  assert.equal(relireHard({ partie: { ...partieNeuve(), rates: [['<img>', 'a', 'b']] } }).partie, null);
});
