import test from 'node:test';
import assert from 'node:assert/strict';
import { jourDe, etatNeuf, repondre, aspect, compterNuit, serieVisible, relire } from '../js/memoire.js';

test('la journée change à 4 h', () => {
  const a = jourDe(new Date(2026, 11, 28, 3, 59)), b = jourDe(new Date(2026, 11, 28, 4, 0));
  assert.equal(b - a, 1);
  assert.equal(jourDe(new Date(2026, 11, 27, 22)), a);
  assert.equal(jourDe(new Date(2027, 2, 29, 12)) - jourDe(new Date(2027, 2, 27, 12)), 2); // changement d'heure
});
test('une étoile revient après 1, 3, 7, 16, 35 puis 35 jours', () => {
  const e = etatNeuf(); let j = 100; const ecarts = [];
  for (let i = 0; i < 6; i++) { const r = repondre(e, 'h1', true, j); ecarts.push(r.du - j); j = r.du; }
  assert.deepEqual(ecarts, [1, 3, 7, 16, 35, 35]);
});
test('une erreur la ramène le lendemain, une réussite en avance ne repousse rien', () => {
  const e = etatNeuf();
  repondre(e, 'h1', true, 10); repondre(e, 'h1', true, 11);
  repondre(e, 'h1', true, 12); assert.equal(e.etoiles.h1.du, 14);
  repondre(e, 'h1', false, 12); assert.equal(e.etoiles.h1.du, 13);
  assert.equal(aspect(e, 'h1', 12), 'ratee');
});
test('pâle à la date prévue, jamais disparue', () => {
  const e = etatNeuf(); repondre(e, 'h1', true, 10);
  assert.equal(aspect(e, 'h1', 10), 'allumee'); assert.equal(aspect(e, 'h1', 11), 'pale');
  assert.equal(aspect(e, 'h1', 500), 'pale'); assert.equal(aspect(e, 'h2', 10), 'inconnue');
});
test('série : un jour manqué pardonné par semaine, pas deux', () => {
  const e = etatNeuf();
  compterNuit(e, 10); compterNuit(e, 11); assert.equal(compterNuit(e, 13), 3);
  assert.equal(serieVisible(e, 14), 3); assert.equal(serieVisible(e, 15), 0);
  assert.equal(compterNuit(e, 15), 1);
  const f = etatNeuf(); for (const j of [10, 12, 13, 14, 15, 16, 17, 18]) compterNuit(f, j);
  assert.equal(compterNuit(f, 20), 9);
});
test('jouer deux fois ou reculer l’horloge ne change pas la série', () => {
  const e = etatNeuf(); compterNuit(e, 10); compterNuit(e, 10); compterNuit(e, 5);
  assert.deepEqual([e.serie.n, e.serie.dernier, e.nuits], [1, 10, 1]);
});
test('une sauvegarde abîmée est refusée ou nettoyée', () => {
  for (const x of [null, 3, 'a', {}, { v: 2, etoiles: {} }]) assert.equal(relire(x), null);
  const r = relire({ v: 1, etoiles: { h1: { niveau: 2, du: 5, eclat: 9 }, h2: { niveau: 99, du: 1 }, '<b>': { niveau: 1, du: 1 } }, record: 'x', nuit: { jour: 1 } });
  assert.deepEqual(Object.keys(r.etoiles), ['h1']);
  assert.equal(r.etoiles.h1.eclat, 4); assert.equal(r.record, 0); assert.equal(r.nuit, null);
});
