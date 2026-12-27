import { etatNeuf, relire } from './memoire.js';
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
  try { return relire(JSON.parse(texte)); } catch { return null; }
}
