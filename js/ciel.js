// Une constellation par thème : 12 sommets (10 questions, 2 énigmes) et leurs traits, dans un carré de 100.
import { aspect } from './memoire.js';
import { QUESTIONS, ENIGMES } from '../data/questions.js';

const FORMES = {
  // couronne
  histoire: { p: [[14, 76], [10, 34], [30, 54], [50, 18], [70, 54], [90, 34], [86, 76], [50, 80], [32, 78], [68, 78], [40, 36], [60, 36]],
    t: [[0, 1], [1, 2], [2, 10], [10, 3], [3, 11], [11, 4], [4, 5], [5, 6], [6, 9], [9, 7], [7, 8], [8, 0]] },
  // montagnes
  geo: { p: [[6, 82], [22, 56], [36, 32], [46, 48], [54, 60], [66, 36], [76, 18], [84, 42], [94, 82], [66, 84], [36, 84], [64, 58]],
    t: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 0], [4, 11]] },
  // fiole
  sciences: { p: [[38, 12], [62, 12], [42, 26], [58, 26], [42, 44], [58, 44], [28, 64], [72, 64], [16, 86], [84, 86], [50, 88], [50, 66]],
    t: [[0, 1], [0, 2], [2, 4], [4, 6], [6, 8], [8, 10], [10, 9], [9, 7], [7, 5], [5, 3], [3, 1], [6, 11], [11, 7]] },
  // plume
  arts: { p: [[12, 90], [26, 72], [40, 56], [56, 40], [72, 26], [90, 10], [58, 14], [38, 30], [26, 50], [88, 40], [70, 58], [48, 70]],
    t: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1], [5, 9], [9, 10], [10, 11], [11, 1]] },
  // deux croches
  scene: { p: [[34, 74], [22, 68], [14, 78], [24, 88], [34, 44], [34, 20], [56, 15], [80, 10], [80, 36], [80, 64], [66, 62], [70, 78]],
    t: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 9]] },
  // balance
  monde: { p: [[50, 10], [50, 24], [50, 54], [50, 84], [32, 90], [68, 90], [20, 30], [80, 30], [8, 58], [32, 58], [68, 58], [92, 58]],
    t: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [1, 6], [1, 7], [6, 8], [6, 9], [8, 9], [7, 10], [7, 11], [10, 11]] },
};

export const etoilesDe = (theme) => [...QUESTIONS, ...ENIGMES].filter((q) => q.theme === theme);

/** Dessin SVG. nouvelles : identifiants à faire apparaître un par un. */
export function dessiner(etat, theme, jour, { boutons = false, nouvelles = [] } = {}) {
  const { p, t } = FORMES[theme], liste = etoilesDe(theme);
  const etats = p.map((_, i) => (liste[i] ? aspect(etat, liste[i].id, jour) : 'inconnue'));
  const lie = (i) => etats[i] === 'allumee' || etats[i] === 'pale';
  const traits = t.map(([a, b]) => `<line class="trait${lie(a) && lie(b) ? ' lie' : ''}" x1="${p[a][0]}" y1="${p[a][1]}" x2="${p[b][0]}" y2="${p[b][1]}"/>`).join('');
  const points = p.map(([x, y], i) => {
    const q = liste[i];
    if (!q) return '';
    const eclat = etat.etoiles[q.id]?.eclat ?? 0, r = etats[i] === 'inconnue' ? 0.9 : etats[i] === 'ratee' ? 1.7 : 2 + eclat * 0.35;
    const rang = nouvelles.indexOf(q.id);
    const cible = boutons && etats[i] !== 'inconnue' ? ` data-etoile="${q.id}"` : '';
    return `<g class="astre ${etats[i]}${rang >= 0 ? ' neuve' : ''}"${rang >= 0 ? ` style="--rang:${rang}"` : ''}${cible}>${cible ? `<circle cx="${x}" cy="${y}" r="7" fill="transparent"/>` : ''}<circle class="halo" cx="${x}" cy="${y}" r="${r * 2.3}"/><circle class="coeur" cx="${x}" cy="${y}" r="${r}"/></g>`;
  }).join('');
  return `<svg class="constellation" viewBox="0 0 100 100" aria-hidden="true">${traits}${points}</svg>`;
}
