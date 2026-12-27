import { etatNeuf, relire } from './memoire.js';
import { TOUT } from '../data/questions.js';
const CLE = 'etoile';
export let enregistre = true; // faux si l'appareil refuse de garder la progression

export function charger() {
  let texte = null;
  try { texte = localStorage.getItem(CLE); } catch { enregistre = false; }
  if (!texte) return etatNeuf();
  const etat = lireTexte(texte);
  if (etat) return etat;
  try { localStorage.setItem(CLE + '-abimee', texte); } catch { /* tant pis pour la copie */ }
  return etatNeuf();
}
export function sauver(etat) {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); enregistre = true; } catch { enregistre = false; }
}
export function lireTexte(texte) {
  let etat;
  try { etat = relire(JSON.parse(texte)); } catch { return null; }
  if (!etat) return null;
  // Une question retirée du jeu ne doit pas bloquer la progression
  for (const id of Object.keys(etat.etoiles)) if (!TOUT.has(id)) delete etat.etoiles[id];
  const n = etat.nuit;
  if (n && ![...n.rallumer, ...n.duels, ...n.utilisees, ...n.gagnees, ...n.apprises].every((id) => TOUT.has(id))) etat.nuit = null;
  return etat;
}
