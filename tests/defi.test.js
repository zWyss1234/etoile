import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { questionDefi, defiNeuf, defiDuJour, repondreDefi, finiDefi, messageDefi, relireDefi, TAILLE_DEFI } from '../js/defi.js';
import { hardNeuf, partieNeuve, questionHard, marquerFaite, ecrite } from '../js/hard.js';
import { etatNeuf, relire } from '../js/memoire.js';
const banque = JSON.parse(readFileSync(new URL('../data/banque.json', import.meta.url), 'utf8'));
const jourDe = (d) => Array.from({ length: TAILLE_DEFI }, (_, i) => questionDefi(banque, d, i));

test('le même jour donne les mêmes dix questions, tous les thèmes passent', () => {
  for (let d = 20817; d < 20900; d++) {
    const l = jourDe(d); assert.deepEqual(l.map((q) => q.cle), jourDe(d).map((q) => q.cle));
    assert.equal(new Set(l.map((q) => q.cle)).size, TAILLE_DEFI); assert.equal(new Set(l.map((q) => q.theme)).size, 8); assert.ok(l.every(ecrite));
    for (let i = 1; i < 10; i++) assert.notEqual(l[i].theme, l[i - 1].theme);
  }
});
test('aucune question ne revient avant au moins un mois', () => {
  const vue = new Map();
  for (let d = 20817; d < 21200; d++) for (const q of jourDe(d)) { if (vue.has(q.cle)) assert.ok(d - vue.get(q.cle) >= 30, `${q.cle} après ${d - vue.get(q.cle)} jours`); vue.set(q.cle, d); }
});
test('une seule tentative, le résultat est gardé et se relit', () => {
  const etat = etatNeuf(); etat.defi = defiNeuf(20817);
  for (let i = 0; i < 12; i++) repondreDefi(etat, i !== 2, 2, ['w:Rome', 'Rome', 'Une ville.']);
  assert.ok(finiDefi(etat.defi)); assert.equal(etat.defis.length, 1); assert.deepEqual(etat.defis[0], { jour: 20817, justes: 9, points: 18 });
  const relu = relire(JSON.parse(JSON.stringify(etat))); assert.deepEqual(relu.defi, etat.defi); assert.deepEqual(relu.defis, etat.defis);
  assert.equal(defiDuJour(relu, 20818), null);
  const m = messageDefi(etat.defi, 'https://exemple.test/'); assert.ok(m.includes('9/10, 18 points') && m.includes('⭐⭐⚫⭐') && !m.includes('Rome'));
  assert.deepEqual(relireDefi({ defi: { jour: 1, res: [9], rates: [] }, defis: [{}] }), { defi: null, defis: [] });
});
test('Comète ne repose pas une question du défi', () => {
  const h = hardNeuf(); h.partie = partieNeuve(6, 1);
  const q = questionHard(h, banque); marquerFaite(h, q); assert.notEqual(questionHard(h, banque).cle, q.cle);
});
