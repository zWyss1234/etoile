import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hardNeuf, partieNeuve, questionHard, repondreHard, finiHard, cloreHard, relireHard, niveauHard, rythme, signaler, recordDe, revanchesDues, RETOURS, THEMES_HARD, MODES } from '../js/hard.js';
import { etatNeuf, relire } from '../js/memoire.js';
const banque = JSON.parse(readFileSync(new URL('../data/banque.json', import.meta.url), 'utf8'));

test('la banque tient ses promesses', () => {
  const tout = banque.themes.flat(2);
  assert.ok(tout.length > 6000); assert.equal(banque.themes.length, THEMES_HARD.length);
  for (const t of banque.themes) { assert.equal(t.length, 4); for (const l of t) assert.ok(l.length >= 28, String(l.length)); }
  assert.equal(new Set(tout.map((q) => JSON.stringify(q[0]))).size, tout.length, 'énoncés en double');
  for (const [enonce, bonne, fausses, sujet] of tout) {
    assert.ok(sujet === undefined || banque.fiches[sujet]);
    const noms = [bonne, ...fausses].map((i) => banque.fiches[i][1]);
    assert.equal(new Set(noms).size, 4, String(enonce));
    if (typeof enonce !== 'string') assert.equal(new Set(enonce).size, 4, noms[0]);
    const mot = typeof enonce === 'string' ? null : new RegExp(`(?<!\\p{L})${noms[0].replace(/[^\p{L}\p{N} ]/gu, '.')}(?!\\p{L})`, 'iu');
    for (const t of [].concat(enonce)) { assert.ok(!/undefined|null|NaN|\bQ\d{2,}/.test(t), t); assert.ok(!mot?.test(t), `${noms[0]} dans « ${t} »`); }
  }
  for (const [id, nom, qui] of banque.fiches) assert.ok(/^(Q\d+$|w:)/.test(id) && nom && qui, nom);
});
test('des questions qui amusent, pas des fiches d’état civil', () => {
  const ecriteA = (q) => banque.fiches[q[1]][0].startsWith('w:');
  for (const q of banque.themes.flat(2)) for (const t of [].concat(q[0])) assert.ok(!/^Je suis née? (à|en|au)\b|^J’ai vécu de|^Mon genre|^Mon studio|je suis morte? (à|en)\b/i.test(t), t);
  for (const t of banque.themes) for (const l of t.slice(0, 3)) assert.ok(l.slice(0, 9).filter(ecriteA).length >= 5, 'les questions écrites passent devant');
  for (const q of banque.themes.flat(2).filter(ecriteA)) for (const i of [q[1], ...q[2]]) assert.ok(banque.fiches[i][1].length <= 46, banque.fiches[i][1]);
});
test('une nouvelle banque se joue depuis le début, sans toucher aux records', () => {
  const h = hardNeuf(); h.v = 3; h.rangs[6][1] = 57; h.records[1][7] = 88; h.partie = partieNeuve(6, 1);
  questionHard(h, banque); assert.equal(h.v, banque.v); assert.equal(h.rangs[6][1], 0); assert.equal(recordDe(h, 6, 1), 88);
});
test('aucune question ne revient avant d’avoir vu tout son niveau', () => {
  const h = hardNeuf(), vues = new Set(), total = banque.themes[3][0].length; h.partie = partieNeuve(3, 0);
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
  assert.equal(cloreHard(h), true); assert.equal(recordDe(h, null, 1), 25); assert.equal(recordDe(h, null, 2), 0); assert.equal(h.partie, null);
});
test('tous les thèmes passent avant de revenir', () => {
  const h = hardNeuf(), vus = []; h.partie = partieNeuve();
  for (let i = 0; i < 80; i++) { const q = questionHard(h, banque); assert.equal(questionHard(h, banque).cle, q.cle); vus.push(q.theme); repondreHard(h, q, true, 1); }
  for (let i = 0; i < 80; i += 8) assert.equal(new Set(vus.slice(i, i + 8)).size, 8);
  for (let i = 1; i < 80; i++) assert.notEqual(vus[i], vus[i - 1]);
});
test('chaque thème a son record, une question signalée ne revient pas', () => {
  const h = hardNeuf(); h.records[2][0] = 50; h.partie = partieNeuve(6, 2);
  const q = questionHard(h, banque); signaler(h, q); assert.notEqual(questionHard(h, banque).cle, q.cle);
  repondreHard(h, q, true, 4); assert.equal(cloreHard(h), true); assert.equal(recordDe(h, 6, 2), 4); assert.equal(recordDe(h, null, 2), 50); assert.equal(recordDe(h, 6, 1), 0);
  signaler(h, q); assert.equal(h.signalees.length, 0);
});
test('ça devient plus dur et plus rapide', () => {
  const moyenne = (m, a, b) => { let t = 0; for (let n = a; n < b; n++) t += niveauHard(n, m); return t / (b - a); };
  for (const m of MODES.keys()) {
    assert.ok(moyenne(m, 30, 60) > moyenne(m, 0, 5)); assert.ok(rythme(30, m) < rythme(0, m)); assert.equal(rythme(500, m), [6, 4.5, 3.5][m]);
    if (m) { assert.ok(moyenne(m, 0, 60) > moyenne(m - 1, 0, 60)); assert.ok(rythme(0, m) < rythme(0, m - 1)); }
    for (let n = 0; n < 200; n++) assert.ok([0, 1, 2, 3].includes(niveauHard(n, m)));
  }
  for (let n = 0; n < 10; n++) assert.equal(niveauHard(n, 0), 0);
});
test('la progression de Comète survit à un rechargement, les données abîmées sont écartées', () => {
  const e = etatNeuf(); e.hard.records[2][0] = 42; e.hard.choix = { mode: 0, theme: 7 }; e.hard.partie = partieNeuve(); e.hard.partie.score = 7; e.hard.rangs[2] = [3, 2, 1, 0]; e.hard.records[0][4] = 9; e.hard.tour = [3, 1];
  assert.deepEqual(relire(JSON.parse(JSON.stringify(e)), new Map()).hard, e.hard);
  assert.deepEqual(relireHard({ record: -1, rangs: ['a'], partie: { n: 'x' } }), hardNeuf());
  // Sauvegarde du mode Hard d'avant : le record et la partie en cours passent en Difficile
  const { mode, ...enCours } = partieNeuve(6), v9 = relireHard({ record: 75, parties: 4, justes: 90, records: [1, 2, 3, 4, 5, 6, 7], rangs: Array(7).fill([9, 9, 9]), tour: [6], signalees: [{ cle: 'a', texte: 'b' }], partie: enCours });
  assert.deepEqual(v9.records, [Array(9).fill(0), Array(9).fill(0), [75, 1, 2, 3, 4, 5, 6, 7, 0]]);
  assert.equal(v9.partie.mode, 2); assert.equal(v9.signalees.length, 1); assert.deepEqual(v9.rangs, hardNeuf().rangs);
  assert.deepEqual(relireHard(undefined), hardNeuf()); // sauvegarde d'avant le mode Hard
  assert.equal(relireHard({ partie: { ...partieNeuve(), rates: [['<img>', 'a', 'b']] } }).partie, null);
});
test('une question ratée revient en revanche après 1, 4 puis 12 jours, avec un bonus', () => {
  const h = hardNeuf(); h.partie = partieNeuve(6, 1);
  const q = questionHard(h, banque, Math.random, 100); repondreHard(h, q, false, 2, 100);
  assert.ok(!questionHard(h, banque, Math.random, 100).revanche, 'pas le jour même');
  const rangs = JSON.stringify(h.rangs); let jour = 100;
  for (const attente of RETOURS) {
    jour += attente; h.partie = partieNeuve(6, 1); h.partie.n = 1;
    assert.equal(revanchesDues(h, 6, jour - 1).length, 0); assert.equal(revanchesDues(h, 5, jour).length, 0); assert.equal(revanchesDues(h, null, jour).length, 1);
    const r = questionHard(h, banque, Math.random, jour); assert.equal(r.cle, q.cle); assert.ok(r.revanche);
    repondreHard(h, r, true, 2, jour); assert.equal(h.partie.score, 5); assert.equal(JSON.stringify(h.rangs), rangs);
  }
  assert.equal(h.revanches.length, 0, 'acquise après trois réussites');
});
test('une revanche ratée recommence, une question signalée ou abîmée disparaît', () => {
  const h = hardNeuf(); h.partie = partieNeuve(null, 1);
  const q = questionHard(h, banque, Math.random, 10); repondreHard(h, q, false, 2, 10);
  const r = questionHard(h, banque, Math.random, 11); assert.ok(r.revanche); repondreHard(h, r, false, 2, 11);
  assert.deepEqual([h.revanches.length, h.revanches[0].pas, h.revanches[0].du, 'revanche' in h.revanches[0].q], [1, 0, 12, false]);
  assert.deepEqual(relireHard(JSON.parse(JSON.stringify(h))).revanches, JSON.parse(JSON.stringify(h.revanches)));
  assert.equal(relireHard({ revanches: [{ du: 1, pas: 0, q: { bonne: 'x' } }, null] }).revanches.length, 0);
  signaler(h, q); assert.equal(h.revanches.length, 0);
});
