import test from 'node:test';
import assert from 'node:assert/strict';
import { etatNeuf, repondre, relire, compterNuit } from '../js/memoire.js';
import * as P from '../js/partie.js';
import { QUESTIONS, ENIGMES } from '../data/questions.js';

const parId = new Map([...QUESTIONS, ...ENIGMES].map((q) => [q.id, q]));
function jouer(etat, jour, reussite) {
  const n = P.creerNuit(etat, QUESTIONS, ENIGMES, jour);
  assert.equal(new Set(n.rallumer).size, 6); assert.equal(new Set(n.duels).size, 2);
  for (const id of [...n.rallumer, ...n.duels]) repondre(etat, id, Math.random() < reussite, jour);
  while (!P.finAscension(n)) {
    const q = P.questionAscension(etat, QUESTIONS, n, jour);
    assert.ok(q, 'toujours une question'); assert.ok(!n.utilisees.includes(q.id));
    if (!(q.id in etat.etoiles)) n.neuves++;
    n.utilisees.push(q.id);
    const ok = Math.random() < reussite;
    repondre(etat, q.id, ok, jour); ok ? n.etage++ : n.erreurs++;
  }
  compterNuit(etat, jour);
  return n;
}
test('première Nuit : thèmes variés, que des questions neuves', () => {
  const n = P.creerNuit(etatNeuf(), QUESTIONS, ENIGMES, 1);
  assert.equal(new Set(n.rallumer.map((id) => parId.get(id).theme)).size, 6);
});
test('les étoiles pâles passent avant les nouvelles, la plus ancienne d’abord', () => {
  const e = etatNeuf(); repondre(e, QUESTIONS[5].id, true, 2); repondre(e, QUESTIONS[7].id, true, 1);
  assert.deepEqual(P.choisirRallumer(e, QUESTIONS, 9).slice(0, 2).map((q) => q.id), [QUESTIONS[7].id, QUESTIONS[5].id]);
});
test('60 jours de suite sans panne, avec bon et mauvais joueur', () => {
  for (const r of [0, 0.4, 0.8, 1]) { const e = etatNeuf(); for (let j = 1; j <= 60; j++) jouer(e, j, r); assert.equal(e.serie.n, 60); }
});
test('la première ascension monte en difficulté', () => {
  const e = etatNeuf(), n = P.creerNuit(e, QUESTIONS, ENIGMES, 1), niv = [];
  while (!P.finAscension(n)) { const q = P.questionAscension(e, QUESTIONS, n, 1); niv.push(q.niveau); n.utilisees.push(q.id); repondre(e, q.id, true, 1); n.etage++; }
  assert.equal(niv.length, P.SOMMET); assert.deepEqual(niv, [...niv].sort());
});
test('la seconde constellation attend que la première soit toute découverte', () => {
  const e = etatNeuf(), geo = QUESTIONS.filter((q) => q.theme === 'geo'), libres = () => P.ouvertes(e, geo).filter((q) => q.chapitre === 2).length;
  geo.filter((q) => q.chapitre === 1).forEach((q) => { assert.equal(libres(), 0); repondre(e, q.id, false, 1); });
  assert.equal(libres(), 20);
});
test('tout finit par être découvert', () => {
  const e = etatNeuf(); for (let j = 1; j <= 120; j++) jouer(e, j, 0.8);
  assert.equal(Object.keys(e.etoiles).length, QUESTIONS.length + ENIGMES.length);
});
test('jeu libre : seulement des questions déjà vues, puis fin', () => {
  const e = etatNeuf(); assert.equal(P.libreOuvert(e), false);
  QUESTIONS.slice(0, 30).forEach((q) => repondre(e, q.id, true, 1)); assert.equal(P.libreOuvert(e), false);
  compterNuit(e, 1); assert.equal(P.libreOuvert(e), true);
  const p = P.creerLibre(1); let q, n = 0;
  while ((q = P.questionAscension(e, QUESTIONS, p, 1))) { assert.ok(q.id in e.etoiles); p.utilisees.push(q.id); p.etage++; n++; }
  assert.equal(n, 30);
});
test('une Nuit interrompue survit à la sauvegarde', () => {
  const e = etatNeuf(); e.nuit = P.creerNuit(e, QUESTIONS, ENIGMES, 1); e.nuit.i = 3;
  assert.deepEqual(relire(JSON.parse(JSON.stringify(e))).nuit, e.nuit);
});
