// Un grand dessin par thème, en papier découpé : « plein » est la forme, « creux » ce qu'on y découpe.
import { ETOILE } from './ciel.js';
const FORMES = {
  histoire: ['<path d="M50 4 98 29v9H2v-9zM11 42h13v38H11zM32 42h13v38H32zM55 42h13v38H55zM76 42h13v38H76zM5 83h90v6H5zM0 92h100v7H0z"/>', '<circle cx="50" cy="24" r="5.5"/>'],
  geo: ['<circle cx="48" cy="42" r="35"/><path d="M80 5A49 49 0 0 1 21 85" class="t" stroke-width="6"/><path d="M45 88h10v5H45zM26 92h48v7H26z"/>', '<path class="t" stroke-width="3" d="M13 42h70M20 22c16 7 40 7 56 0M20 62c16-7 40-7 56 0M48 7v70M48 7c-21 18-21 52 0 70M48 7c21 18 21 52 0 70"/>'],
  sciences: ['<path d="M36 3h28v9h-5v25l30 47q5 14-9 14H20q-14 0-9-14l30-47V12h-5z"/><circle cx="76" cy="16" r="6"/><circle cx="87" cy="33" r="4"/>', '<path class="t" stroke-width="4" d="M25 63q12-7 25 0t25 0"/><circle cx="38" cy="78" r="5"/><circle cx="55" cy="86" r="3.5"/><circle cx="64" cy="74" r="6"/>'],
  arts: ['<path d="M50 8C23 8 3 27 3 52s20 43 43 43c11 0 11-9 7-16-4-9 1-16 11-16h16c11 0 17-8 17-17C97 23 77 8 50 8z"/>', '<circle cx="26" cy="40" r="7.5"/><circle cx="45" cy="25" r="7.5"/><circle cx="68" cy="28" r="7.5"/><circle cx="24" cy="63" r="7.5"/>'],
  scene: ['<rect x="6" y="41" width="88" height="54" rx="6"/><rect x="6" y="20" width="88" height="17" rx="4" transform="rotate(-13 6 37)"/>', '<path d="M42 54l24 14-24 14z"/><g transform="rotate(-13 6 37)"><path d="M20 20h11l-8 17H12zM42 20h11l-8 17H34zM64 20h11l-8 17H56z"/></g>'],
  monde: ['<path d="M50 2C25 2 10 20 10 39c0 19 21 28 29 39h22c8-11 29-20 29-39C90 20 75 2 50 2z"/><path d="M39 84h22l-3 14H42z"/>', '<path class="t" stroke-width="3" d="M50 2c-18 18-18 50-6 76M50 2c18 18 18 50 6 76"/>'],
  sport: ['<path d="M25 4h50v31c0 17-10 27-25 27S25 52 25 35z"/><path class="t" stroke-width="7" d="M26 14H9c0 19 6 28 20 29M74 14h17c0 19-6 28-20 29"/><path d="M44 58h12v20H44zM33 77h34l5 20H28z"/>', `<path d="${ETOILE}" transform="translate(50 32) scale(14)"/>`],
  jeux: ['<path d="M29 24h42c18 0 26 18 28 41 1 18-13 21-21 9l-8-11H30l-8 11C14 86 0 83 1 65c2-23 10-41 28-41z"/>', '<path d="M27 34h7v7h7v7h-7v7h-7v-7h-7v-7h7z"/><circle cx="67" cy="49" r="4.5"/><circle cx="78" cy="39" r="4.5"/>'],
  comete: [`<path class="t" stroke-width="9" d="M36 30 62 4M53 45 95 3M67 61l28-28"/><path d="${ETOILE}" transform="translate(32 66) scale(30)" stroke-width=".24" class="coin"/>`, ''],
};
/** Le dessin d'un thème, décoratif : il n'est jamais lu à voix haute. */
export const dessin = (nom, classe = 'dessin') => {
  const [plein, creux] = FORMES[nom];
  return `<svg class="${classe} d-${nom}" viewBox="0 0 100 100" aria-hidden="true">${creux ? `<mask id="creux-${nom}"><path fill="#fff" d="M-10-10h120v120H-10z"/><g class="creux">${creux}</g></mask>` : ''}<g class="plein"${creux ? ` mask="url(#creux-${nom})"` : ''}>${plein}</g></svg>`;
};
