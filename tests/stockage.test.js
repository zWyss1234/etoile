import test from 'node:test';
import assert from 'node:assert/strict';
import { lireTexte } from '../js/stockage.js';
import { etatNeuf } from '../js/memoire.js';
import { creerNuit } from '../js/partie.js';
import { QUESTIONS, ENIGMES } from '../data/questions.js';

test('une question inconnue dans la sauvegarde ne bloque pas le jeu', () => {
  const e = etatNeuf(); e.nuit = creerNuit(e, QUESTIONS, ENIGMES, 1);
  assert.ok(lireTexte(JSON.stringify(e)).nuit);
  e.etoiles = { h1: { niveau: 1, du: 2, eclat: 2 }, zz9: { niveau: 1, du: 2, eclat: 2 } }; e.nuit.apprises = ['zz9'];
  const r = lireTexte(JSON.stringify(e));
  assert.deepEqual(Object.keys(r.etoiles), ['h1']); assert.equal(r.nuit, null);
  assert.equal(lireTexte('pas du JSON'), null);
});
