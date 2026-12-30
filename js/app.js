import { jourDe, repondre, aspect, compterNuit, serieVisible } from './memoire.js';
import * as P from './partie.js';
import * as H from './hard.js';
import * as D from './defi.js';
import { dessin } from './dessins.js';
import { QUESTIONS, ENIGMES, THEMES, TOUT } from '../data/questions.js';
import * as stock from './stockage.js';
import { dessiner, etoilesDe, chapitreDe, etoile } from './ciel.js';
import * as son from './sons.js';

const ecran = document.getElementById('ecran'), feuille = document.getElementById('feuille'), annonce = document.getElementById('annonce'), maree = document.getElementById('maree');
let etat = stock.charger();
let partie = null;   // Nuit ou Ascension libre en cours
let suite = 0;       // bonnes réponses d'affilée, pour la hauteur du son
let arreter = null;  // coupe le chrono en cours
let vueCiel = false, themeVu = null;
son.reglage.actif = etat.reglages.sons;

const aujourdhui = () => jourDe(new Date());
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lenteur = () => (etat.reglages.lent ? 2 : 1);
const s = (n, un, des = un + 's') => `${n} ${n > 1 ? des : un}`;
const txt = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '’').replace(/ ([?!:;»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const dire = (t) => { annonce.textContent = ''; setTimeout(() => { annonce.textContent = t; }, 60); };
const trace = (d) => `<svg class="trace" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const croix = trace('M6 6l12 12M18 6L6 18'), coche = trace('M5 12.5l4.6 4.6L19 7.5');

/** La couleur du thème remplit la page, et les barres de Safari suivent. */
function teinter(fond) {
  document.body.style.removeProperty('--fond'); document.body.classList.remove('suit');
  document.body.dataset.fond = fond;
  document.querySelector('meta[name=theme-color]').content = COULEURS[fond];
}
const COULEURS = { histoire: '#8b2573', geo: '#0b6e4b', sciences: '#2443c4', arts: '#a8281c', scene: '#ad4306', monde: '#0a6680', rallumer: '#5a2cb4', duel: '#b8174f', ascension: '#0a56b8', hard: '#ffc21a', defi: '#b5e3ff', sport: '#4f6b08', jeux: '#6d2ac4' };
const monter = (r) => { maree.style.transform = `scaleY(${r})`; };

/** jeu : 'comete' ou 'defi', dont la couleur habille alors les boutons sur le fond du thème. */
function afficher(html, classe, fond, jeu = '') {
  arreter?.(); arreter = null; vueCiel = false; monter(0);
  teinter(fond); document.body.dataset.jeu = jeu;
  ecran.className = classe; ecran.innerHTML = html; scrollTo(0, 0);
  ecran.querySelector('[data-titre]')?.focus({ preventScroll: true });
}
const surClic = (sel, f) => ecran.querySelector(sel)?.addEventListener('click', f);

/** Chrono qui se met en pause quand l'appli est cachée. */
function chrono(secondes, surTic, surFin) {
  let reste = secondes * 1000, avant = null, id;
  const pas = (t) => {
    if (avant !== null) reste -= Math.min(t - avant, 250);
    avant = t;
    if (reste <= 0) { surTic(0); arreter = null; surFin(); return; }
    surTic(reste / (secondes * 1000)); id = requestAnimationFrame(pas);
  };
  id = requestAnimationFrame(pas);
  arreter = () => cancelAnimationFrame(id);
}
const stopChrono = () => { arreter?.(); arreter = null; };

/* ---------- Ciel ---------- */
const NOMS = Object.keys(THEMES);
function ciel() {
  const j = aujourdhui(), serie = serieVisible(etat, j), n = etat.nuit;
  const finie = n?.jour === j && n.etape === 'fini', enCours = n?.jour === j && !finie;
  const ids = [...TOUT.keys()], allumee = (id) => ['allumee', 'pale'].includes(aspect(etat, id, j));
  const lumieres = ids.filter(allumee).length, pales = ids.filter((id) => aspect(etat, id, j) === 'pale').length;
  const demain = ids.filter((id) => id in etat.etoiles && etat.etoiles[id].du <= j + 1).length;
  const defi = D.defiDuJour(etat, j), date = D.dateDe(j), dues = H.revanchesDues(etat.hard, null, j).length;
  let message;
  if (!etat.nuits && !enCours) message = 'Six questions, deux duels, une ascension. Chaque bonne réponse allume une étoile.';
  else if (finie) message = demain ? `Nuit terminée. Demain, ${s(demain, 'étoile')} à rallumer.` : 'Nuit terminée. À demain.';
  else if (pales) message = `${s(pales, 'étoile')} ${pales > 1 ? 'pâlissent' : 'pâlit'}. Ce soir, on rallume.`;
  else message = 'De nouvelles étoiles t’attendent ce soir.';
  const h = etat.hard, record = H.recordDe(h, h.choix.theme, h.choix.mode);
  const infoHard = h.partie ? `En cours, ${s(h.partie.score, 'point')}` : dues ? s(dues, 'revanche') : record ? `Record ${record}` : 'Sans fin';
  const infoDefi = !defi || !defi.res.length ? 'Dix questions' : D.finiDefi(defi) ? `${D.justesDe(defi)} sur ${D.TAILLE_DEFI}` : `Question ${defi.res.length + 1} sur ${D.TAILLE_DEFI}`;
  const tuiles = `<div class="tuiles"><button class="tuile vers-hard" id="hard">${dessin('comete')}<b>Comète</b><span>${infoHard}</span></button><button class="tuile vers-defi" id="defi" aria-label="Défi du ${date.texte}. ${infoDefi}"><i class="jour">${date.n}</i><b>Défi</b><span>${infoDefi}</span></button></div>`;
  const semaine = Array.from({ length: 7 }, (_, i) => j - 6 + i), jouees = semaine.filter((d) => etat.jours.includes(d)).length;
  themeVu ??= NOMS.find((t) => etoilesDe(t).some((q) => allumee(q.id))) ?? NOMS[0];
  afficher(`
    <header class="tete"><h1 data-titre tabindex="-1">Étoile</h1>
      <button class="rond" id="reglages" aria-label="Réglages">${trace('M4 7h7m6 0h3M4 17h3m6 0h7M14 4.8v4.4M10 14.8v4.4')}</button></header>
    <div class="semaine" role="img" aria-label="${s(jouees, 'Nuit jouée', 'Nuits jouées')} ces sept derniers jours">${semaine.map((d) => `<span class="${etat.jours.includes(d) ? 'jouee' : ''}${d === j ? ' ce-soir' : ''}">${etoile()}${'LMMJVSD'[(d + 3) % 7]}</span>`).join('')}</div>
    <p class="chiffres"><span>${s(lumieres, 'étoile')}</span>${serie ? `<span>${s(serie, 'nuit')} de suite</span>` : ''}</p>
    ${stock.enregistre ? '' : '<p class="alerte">Cet appareil ne garde pas ta progression. Quitte la navigation privée pour la conserver.</p>'}
    <div class="galerie">${NOMS.map((t) => {
      const c = chapitreDe(etat, t), l = etoilesDe(t, c), k = l.filter((q) => allumee(q.id)).length;
      return `<button class="toile" data-theme="${t}">${dessiner(etat, t, j)}<span class="nom">${THEMES[t]}</span><span class="compte">${c === 2 ? 'Constellation 2 : ' : ''}${k} ${k > 1 ? 'étoiles' : 'étoile'} sur ${l.length}${trace('M9 5l7 7-7 7')}</span></button>`;
    }).join('')}</div>
    <nav class="points" aria-label="Thèmes">${NOMS.map((t) => `<button data-vers="${t}" aria-label="${THEMES[t]}"><i></i></button>`).join('')}</nav>
    <footer class="bas"><p>${message}</p>
      ${finie ? `${tuiles}<button class="second" id="libre">Rejouer l’Ascension</button>` : `<button class="principal carte" id="jouer"><b>${enCours ? 'Reprendre la Nuit' : 'Jouer la Nuit'}</b><span>${enCours ? MANCHES[n.etape][0] : '5 minutes'}</span></button>${tuiles}`}
    </footer>`, 'ciel', themeVu);
  vueCiel = true;
  galerie();
  surClic('#jouer', () => {
    if (!enCours) { etat.nuit = P.creerNuit(etat, QUESTIONS, ENIGMES, aujourdhui()); stock.sauver(etat); }
    partie = etat.nuit; suite = 0; intro();
  });
  surClic('#libre', () => { partie = P.creerLibre(aujourdhui()); suite = 0; intro(); });
  surClic('#hard', introHard); surClic('#defi', introDefi);
  surClic('#reglages', reglages);
  ecran.querySelectorAll('.toile').forEach((b) => b.addEventListener('click', () => constellation(b.dataset.theme)));
}
/** La couleur du ciel suit le doigt d'un thème à l'autre. */
function galerie() {
  const g = ecran.querySelector('.galerie'), points = [...ecran.querySelectorAll('.points button')];
  const marquer = () => points.forEach((b) => b.setAttribute('aria-current', b.dataset.vers === themeVu));
  g.scrollLeft = NOMS.indexOf(themeVu) * g.clientWidth; marquer();
  g.addEventListener('scroll', () => {
    const x = Math.min(Math.max(g.scrollLeft / g.clientWidth, 0), NOMS.length - 1), i = Math.floor(x), reste = x - i;
    const proche = NOMS[Math.round(x)];
    if (proche !== themeVu) { themeVu = proche; marquer(); }
    if (reste < 0.005 || reste > 0.995) return teinter(themeVu);
    document.body.classList.add('suit');
    document.body.style.setProperty('--fond', `color-mix(in oklab, ${COULEURS[NOMS[i + 1]]} ${(reste * 100).toFixed(1)}%, ${COULEURS[NOMS[i]]})`);
  }, { passive: true });
  points.forEach((b, i) => b.addEventListener('click', () => g.scrollTo({ left: i * g.clientWidth, behavior: calme() ? 'auto' : 'smooth' })));
}

/* ---------- Manches ---------- */
const MANCHES = {
  rallumer: ['Rallumer', 'Six questions, sans chrono. Prends ton temps.'],
  duel: ['Duel', 'Les indices tombent un par un. Buzze le plus tôt possible.'],
  ascension: ['Ascension', 'Une question par étage, de plus en plus dure. Trois erreurs et tu redescends.'],
};
const etapeDe = () => (partie.libre ? 'ascension' : partie.etape);
const affiche = (mot, haut, texte, bas = '', fond = etoile('astre-geant')) => `${fond}<button class="rond" id="quitter" aria-label="Revenir au ciel">${croix}</button>
  <div class="centre"><p class="petit">${haut}</p><h1 data-titre tabindex="-1" style="--long:${mot.length}">${mot}</h1><p>${txt(texte)}</p>${bas ? `<p class="petit">${bas}</p>` : ''}</div>`;

function intro() {
  const e = etapeDe();
  if (e === 'fini') return bilan();
  afficher(`${affiche(MANCHES[e][0], partie.libre ? 'Jeu libre' : `Manche ${Object.keys(MANCHES).indexOf(e) + 1} sur 3`,
    partie.libre ? 'Seulement des questions que tu as déjà vues. Trois erreurs et tu redescends.' : MANCHES[e][1],
    e === 'ascension' && !partie.libre && etat.record ? `Ton record : étage ${etat.record}` : '')}
    <footer class="bas"><button class="principal" id="go">C’est parti</button></footer>`, 'intro', e);
  surClic('#go', suivante); surClic('#quitter', ciel);
}
function suivante() {
  const e = etapeDe();
  if (e === 'rallumer') {
    if (partie.i < partie.rallumer.length) return poserNuit(TOUT.get(partie.rallumer[partie.i]));
    return changer('duel');
  }
  if (e === 'duel') {
    if (partie.i < partie.duels.length) return duelNuit(TOUT.get(partie.duels[partie.i]));
    return changer('ascension');
  }
  const fin = P.finAscension(partie), q = fin ? null : P.questionAscension(etat, QUESTIONS, partie, partie.jour);
  if (q) return poserNuit(q, 20 * lenteur());
  finir();
}
function changer(etape) { partie.etape = etape; partie.i = 0; suite = 0; stock.sauver(etat); intro(); }
function finir() {
  if (!partie.libre) { // le record se joue dans la Nuit, pas sur des questions qu'on vient de revoir
    partie.battu = partie.etage > etat.record;
    etat.record = Math.max(etat.record, partie.etage);
    partie.etape = 'fini'; compterNuit(etat, partie.jour);
  }
  stock.sauver(etat); son.final(); bilan();
}

const vies = (perdues, total) => `<span class="vies" role="img" aria-label="${s(total - perdues, 'vie')}">${Array.from({ length: total }, (_, i) => etoile(i < total - perdues ? '' : 'perdue')).join('')}</span>`;
const barre = (milieu) => `<header class="barre"><button class="rond" id="quitter" aria-label="Quitter, ta partie est gardée">${croix}</button>${milieu}</header>`;
function barreNuit() {
  const e = etapeDe();
  if (e === 'ascension') return barre(`<span class="etage">Étage ${partie.etage + 1}</span>${vies(partie.erreurs, P.VIES)}`);
  const n = e === 'duel' ? partie.duels.length : partie.rallumer.length;
  return barre(`<span class="pas" role="img" aria-label="Question ${partie.i + 1} sur ${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < partie.i ? 'fait' : i === partie.i ? 'ici' : ''}"></i>`).join('')}</span>`);
}
const lireReponse = (b) => b.dataset.r;
function preparerReponses(q, zone, f) {
  const choix = P.melanger([q.bonne, ...q.fausses]);
  zone.innerHTML = choix.map((r) => `<button class="reponse"><span>${txt(r)}</span></button>`).join('');
  zone.querySelectorAll('button').forEach((b, i) => { b.dataset.r = choix[i]; b.addEventListener('click', () => f(b), { once: true }); });
}

const DRAPEAU = /^\p{RI}{2}$/u;
/** Question directe. repondu(bouton ou null) est appelé une seule fois. */
function poser(q, { tete, legende, fond, jeu, secondes = 0, repondu, quitter }) {
  const long = q.question.length, drapeau = DRAPEAU.test(q.question);
  afficher(`${dessin(fond)}${tete}<div class="jeu"><p class="theme-q">${legende}</p>
    <h2 class="${long > 75 ? 'long' : long > 46 ? 'moyen' : ''}" data-titre tabindex="-1">${drapeau ? 'Quel est ce pays ?' : txt(q.question)}</h2>${drapeau ? `<p class="drapeau" aria-hidden="true">${q.question}</p>` : ''}<div class="reponses"></div></div>`, 'partie', fond, jeu);
  surClic('#quitter', quitter);
  preparerReponses(q, ecran.querySelector('.reponses'), repondu);
  if (secondes) chrono(secondes, (r) => monter(1 - r), () => repondu(null));
}
/** depart : nombre d'indices montrés d'entrée ; les premiers ne rapportent alors rien de plus. */
/** Quatre indices, du plus dur au plus facile, puis un choix en temps limité. repondu(bouton ou null, valeur de 4 à 1). */
function portrait(q, { tete, legende, fond, jeu, secondes, choix = 5, depart = 1, repondu, quitter }) {
  afficher(`${dessin(fond)}${tete}<div class="jeu"><p class="theme-q">${legende}</p><h2 class="invisible" data-titre tabindex="-1">Qui suis-je ?</h2>
    <ol class="indices">${[4, 3, 2, 1].map((v) => `<li class="a-venir">${v > 5 - depart ? '<b></b>' : `<b aria-label="${s(v, 'point')}">${v}</b>`}<span></span></li>`).join('')}</ol><div class="reponses deux"><button class="buzzer" style="grid-column:1/-1" id="sais"><span>Je<br>sais</span><small></small></button></div></div>`, 'partie', fond, jeu);
  surClic('#quitter', quitter);
  const liste = ecran.querySelector('.indices'), zone = ecran.querySelector('.reponses');
  let n = 0;
  const choisir = () => {
    stopChrono(); son.buzz();
    const valeur = 5 - n;
    ecran.classList.add('choix');
    preparerReponses(q, zone, (b) => repondu(b, valeur));
    zone.scrollIntoView({ block: 'nearest' });
    chrono(choix * lenteur(), (r) => monter(1 - r), () => repondu(null, valeur));
  };
  for (; n < depart - 1; n++) { const li = liste.children[n]; li.className = 'vu'; li.lastElementChild.innerHTML = txt(q.indices[n]); dire(q.indices[n]); }
  const indice = () => {
    liste.querySelector('.grand')?.classList.remove('grand');
    const li = liste.children[n]; li.className = `vu grand${q.indices[n].length > 85 ? ' long' : ''}`; li.lastElementChild.innerHTML = txt(q.indices[n++]);
    if (n > depart) son.indice();
    dire(li.lastElementChild.textContent);
    ecran.querySelector('#sais small').textContent = `+${5 - n}`;
    chrono((n < 4 ? secondes : secondes * 1.5) * lenteur(), (r) => monter(1 - r), n < 4 ? indice : choisir);
  };
  surClic('#sais', choisir); indice();
}

const poserNuit = (q, secondes) => poser(q, { tete: barreNuit(), legende: THEMES[q.theme] + (q.id in etat.etoiles ? ', déjà vue' : ''), fond: q.theme, secondes, repondu: (b) => valider(q, b, 2), quitter: ciel });
const duelNuit = (q) => portrait(q, { tete: barreNuit(), legende: `${THEMES[q.theme]}. Qui suis-je ?`, fond: q.theme, secondes: 5, repondu: (b, v) => valider(q, b, v), quitter: ciel });

const VERDICTS = ['', 'Trouvé au dernier indice.', 'Bien vu.', 'Très fort.', 'Dès le premier indice !'];
function valider(q, bouton, eclat) {
  const juste = bouton !== null && lireReponse(bouton) === q.bonne, j = partie.jour, avant = aspect(etat, q.id, j), e = etapeDe();
  if (e === 'ascension') { if (avant === 'inconnue') partie.neuves++; partie.utilisees.push(q.id); }
  repondre(etat, q.id, juste, j, eclat);
  if (juste && avant !== 'allumee' && aspect(etat, q.id, j) === 'allumee') partie.gagnees.push(q.id);
  if (!juste && !partie.apprises.includes(q.id)) partie.apprises.push(q.id);
  if (e === 'ascension') { if (juste) partie.etage++; else partie.erreurs++; } else partie.i++;
  stock.sauver(etat);
  const verdict = juste ? (q.indices ? VERDICTS[eclat] : 'Bonne réponse.') : `${bouton ? 'Raté' : 'Temps écoulé'}. C’était : ${q.bonne}.`;
  reveler(q, bouton, juste, verdict, q.explication, partie.erreurs, suivante);
}

/** Montre la bonne réponse, puis l'explication. */
function reveler(q, bouton, juste, verdict, explication, erreurs, apres, signalement = '') {
  stopChrono();
  const boutons = [...ecran.querySelectorAll('.reponse')], avant = new Map(boutons.map((b) => [b, b.getBoundingClientRect()]));
  boutons.forEach((b) => {
    b.disabled = true;
    const r = lireReponse(b);
    if (r === q.bonne) { b.classList.add('bonne'); b.insertAdjacentHTML('beforeend', coche); } else if (b === bouton) { b.classList.add('fausse'); b.insertAdjacentHTML('beforeend', croix); } else b.classList.add('eteinte');
  });
  if (juste) { son.juste(suite++); navigator.vibrate?.(12); } else { son.faux(); suite = 0; navigator.vibrate?.([20, 40, 20]); }
  ecran.querySelectorAll('.vies svg').forEach((v, i, l) => v.classList.toggle('perdue', i >= l.length - erreurs));
  ecran.querySelectorAll('.indices .a-venir').forEach((li, i, l) => { li.className = 'apres'; li.lastElementChild.innerHTML = txt(q.indices[4 - l.length + i]); }); // les indices qu'on n'a pas attendus, pour apprendre
  const bas = document.createElement('footer');
  bas.className = `tenue ${juste ? 'gagne' : 'perdu'}`;
  bas.innerHTML = `<div class="explication"><p><b>${txt(verdict)}</b> ${txt(explication)}</p><button class="principal">Continuer</button>${signalement}</div>`;
  ecran.append(bas); dire(`${verdict} ${explication}`);
  // Laisse un instant pour ne pas valider par erreur avec le même geste
  const c = bas.querySelector('.principal'), page = new AbortController();
  // Toucher n'importe où fait avancer, sauf sur un autre bouton
  setTimeout(() => ecran.addEventListener('click', (e) => { if (!c.isConnected) return page.abort(); if (c.contains(e.target) || !e.target.closest('button, a')) { page.abort(); apres(); } }, { signal: page.signal }), bouton ? 250 : 900);
  // L'explication ne doit pas cacher la bonne réponse
  const montrer = () => {
    if (!bas.isConnected) return;
    const cache = ecran.querySelector('.bonne').getBoundingClientRect().bottom - (innerHeight - bas.offsetHeight) + 14;
    if (cache > 1) scrollBy({ top: cache, behavior: 'instant' });
  };
  montrer();
  if (!calme()) boutons.forEach((b) => { // les réponses restantes glissent depuis leur place
    const a = avant.get(b), z = b.getBoundingClientRect();
    if (z.height) b.animate([{ transform: `translate(${a.left - z.left}px, ${a.top - z.top}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
  });
  // Certains navigateurs perdent cette position pendant les mouvements : on la vérifie une fois tout posé
  Promise.allSettled([bas, ...boutons].flatMap((e) => e.getAnimations({ subtree: true })).map((a) => a.finished)).then(montrer);
  if (juste) eclater(bouton);
}

function eclater(bouton) {
  if (calme()) return;
  for (let i = 0; i < 9; i++) {
    bouton.insertAdjacentHTML('beforeend', etoile('grain'));
    const p = bouton.lastElementChild, a = (i / 9) * Math.PI * 2 - 1.5, d = 70 + (i % 3) * 30;
    p.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d * 1.5}px,${Math.sin(a) * d}px) scale(${0.7 + (i % 3) * 0.4}) rotate(${i * 50 - 200}deg)`, opacity: 1, offset: 0.7 }, { transform: `translate(${Math.cos(a) * d * 1.6}px,${Math.sin(a) * d * 1.1 + 14}px) scale(0) rotate(${i * 60 - 200}deg)`, opacity: 1 }],
      { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => p.remove();
  }
}

/* ---------- Bilan ---------- */
const wiki = (titre) => `https://fr.wikipedia.org/wiki/${encodeURIComponent(titre.replace(/ /g, '_'))}`;
const lien = (url) => `<a href="${url}" target="_blank" rel="noopener">Lire sur Wikipédia</a>`;
function bilan() {
  const p = partie, j = p.jour, touches = NOMS.filter((t) => p.gagnees.some((id) => TOUT.get(id).theme === t));
  const titre = p.libre ? `Étage ${p.etage}` : p.gagnees.length ? `${s(p.gagnees.length, 'étoile')} ${p.gagnees.length > 1 ? 'allumées' : 'allumée'}` : 'Nuit terminée';
  const fin = p.libre ? (P.finAscension(p) ? 'Trois erreurs, tu redescends. Tu peux recommencer.' : 'Tu as revu toutes les questions que tu connais.') : P.finAscension(p) === 'sommet' ? 'Tu as atteint le sommet de la Nuit.' : p.battu ? `Nouveau record : étage ${p.etage}.` : `Ascension : étage ${p.etage}. Record : ${etat.record}.`;
  afficher(`<div class="jeu bilan"><h1 data-titre tabindex="-1">${titre}</h1><p>${fin}${p.libre || etat.serie.n < 2 ? '' : ` ${etat.serie.n} nuits de suite.`}</p>
    ${touches.length ? `<div class="voute">${touches.map((t) => `<div>${dessiner(etat, t, j, { nouvelles: p.gagnees, chapitre: Math.max(...p.gagnees.map((id) => TOUT.get(id)).filter((q) => q.theme === t).map((q) => q.chapitre)) })}${THEMES[t]}</div>`).join('')}</div>` : ''}
    ${p.apprises.length ? `<section class="lecon"><h2>Ce que tu as appris</h2><ul class="appris">${p.apprises.map((id) => { const q = TOUT.get(id); return `<li><b>${txt(q.bonne)}</b><span>${txt(q.indices ? q.indices[3] : q.question)}</span><span>${txt(q.explication)}</span></li>`; }).join('')}</ul></section>` : '<p>Aucune erreur. Rien ne t’a échappé.</p>'}</div>
    <footer class="bas"><button class="principal" id="retour">Voir mon ciel</button></footer>`, 'fin', 'rallumer');
  surClic('#retour', () => { if (touches.length) themeVu = touches[0]; partie = null; ciel(); });
}

/* ---------- Comète (l'ancien mode Hard) ---------- */
let banque = null;
// Le numéro change avec la forme de la banque : un téléphone en cours de mise à jour ne mélange pas deux versions
const ADRESSE_BANQUE = 'data/banque.json?v=5';
async function chargerBanque() {
  if (banque) return banque;
  const r = await fetch(ADRESSE_BANQUE);
  if (!r.ok) throw new Error('banque absente');
  return (banque = await r.json());
}
/** Le nom de couleur et de dessin de chaque thème de Comète. */
const CLES = ['histoire', 'geo', 'sciences', 'arts', 'scene', 'monde', 'sport', 'jeux'];
const legendeHard = ({ theme, mode }) => `${H.MODES[mode]}, ${theme === null ? 'tous les thèmes' : H.THEMES_HARD[theme]}`;
const REGLES = ['Des sujets très connus, deux indices d’entrée et du temps. Trois erreurs et c’est fini.', 'Des sujets connus, puis plus pointus, de plus en plus vite. Trois erreurs et c’est fini.', 'Des questions de champion, un rythme serré. Trois erreurs et c’est fini.'];
const recordHard = ({ theme, mode }) => { const r = H.recordDe(etat.hard, theme, mode); return r ? `Ton record\u00a0: ${s(r, 'point')}` : 'Pas encore de record'; };
function introHard() {
  const h = etat.hard, c = h.choix, astre = () => dessin(c.theme === null ? 'comete' : CLES[c.theme], 'dessin geant');
  const attente = () => { const n = H.revanchesDues(h, c.theme, aujourdhui()).length; return n ? `${s(n, 'revanche')} ${n > 1 ? 't’attendent' : 't’attend'}. ` : ''; };
  if (h.partie) { c.theme = h.partie.theme; c.mode = h.partie.mode; }
  const radio = (nom, v, texte, oui) => `<label${nom === 'theme' && v !== '' ? ` data-fond="${CLES[v]}"` : ''}><input type="radio" name="${nom}" value="${v}" ${oui ? 'checked' : ''}><span>${texte}</span></label>`;
  afficher(`${affiche('Comète', 'Sans fin', REGLES[c.mode], `<span id="record">${attente()}${recordHard(c)}</span>`, astre())}
    ${h.partie ? '' : `<fieldset class="choix-mode"><legend class="invisible">Difficulté</legend>${H.MODES.map((m, i) => radio('mode', i, m, i === c.mode)).join('')}</fieldset>
    <fieldset class="choix-theme"><legend class="invisible">Thème</legend>${[null, 0, 1, 2, 3, 4, 6, 5, 7].map((t) => radio('theme', t ?? '', t === null ? 'Tout' : H.THEMES_HARD[t], t === c.theme)).join('')}</fieldset>`}
    <footer class="bas"><button class="principal" id="go">${h.partie ? `Reprendre à ${s(h.partie.score, 'point')}` : 'C’est parti'}</button>${h.partie ? `<p class="petit">Partie en cours : ${legendeHard(h.partie)}.</p><button class="second" id="arreter">Terminer cette partie</button>` : ''}</footer>`, 'intro intro-hard', 'hard');
  surClic('#quitter', ciel);
  ecran.querySelectorAll('[name=theme], [name=mode]').forEach((r) => r.addEventListener('change', () => {
    if (r.name === 'mode') c.mode = +r.value; else c.theme = r.value === '' ? null : +r.value;
    ecran.querySelector('.centre h1 + p').textContent = REGLES[c.mode]; ecran.querySelector('#record').textContent = attente() + recordHard(c);
    if (r.name === 'theme') ecran.querySelector('.geant').outerHTML = astre();
    stock.sauver(etat);
  }));
  surClic('#arreter', () => { const p = { ...h.partie }; p.avant = H.recordDe(h, p.theme, p.mode); p.battu = H.cloreHard(h); stock.sauver(etat); bilanHard(p); });
  const go = ecran.querySelector('#go');
  chargerBanque().catch(() => {}); // prend de l'avance
  go.addEventListener('click', async () => {
    if (!await attendreBanque(go)) return;
    h.partie ??= H.partieNeuve(c.theme, c.mode); suite = 0; stock.sauver(etat); suivanteHard();
  });
}
/** Cinq bonnes réponses de suite donnent 5 points de plus. */
const prime = (serie) => { const k = serie && serie % 5 === 0 ? 5 : serie % 5; return `<div class="prime" role="img" aria-label="${k} sur 5 avant la prime">${Array.from({ length: 5 }, (_, i) => `<i class="${i < k ? 'fait' : ''}"></i>`).join('')}<span>+5</span></div>`; };
const badge = `<b class="badge">Revanche, +${H.BONUS_REVANCHE}</b>`;
function suivanteHard() {
  const h = etat.hard, p = h.partie;
  const q = H.questionHard(h, banque, Math.random, aujourdhui()), t = H.rythme(p.n, p.mode);
  const tete = barre(`<span class="etage">${s(p.score, 'point')}</span>${vies(p.erreurs, H.VIES_HARD)}`) + prime(p.serie);
  stock.sauver(etat);
  const commun = { tete, fond: CLES[q.theme], jeu: 'comete', quitter: () => { stock.sauver(etat); ciel(); } };
  if (q.indices) portrait(q, { ...commun, legende: `${H.THEMES_HARD[q.theme]}. ${q.revanche ? badge : 'Qui suis-je ?'}`, secondes: t, choix: H.CHOIX[p.mode], depart: H.DEPART[p.mode], repondu: (b, v) => validerHard(q, b, v) });
  else poser(q, { ...commun, legende: `${H.THEMES_HARD[q.theme]}. ${q.revanche ? badge : 'Éclair, 2 points'}`, secondes: (t + 4) * lenteur(), repondu: (b) => validerHard(q, b, 2) });
}
const raconter = (q) => `${q.sujet ? `${q.fiche.nom} : ${q.fiche.qui}` : q.fiche.qui[0].toUpperCase() + q.fiche.qui.slice(1)}`.replace(/([^.!?…]|\.\.)$/, (f) => (f === '..' ? '.' : `${f}.`));
function validerHard(q, bouton, valeur) {
  const h = etat.hard, juste = bouton !== null && lireReponse(bouton) === q.bonne, p = H.repondreHard(h, q, juste, valeur, aujourdhui());
  const bonus = juste && p.serie % 5 === 0, plus = q.revanche ? H.BONUS_REVANCHE : 0;
  const verdict = juste ? `+${valeur + plus + (bonus ? 5 : 0)}. ${bonus ? `${p.serie} de suite !` : plus ? 'Revanche gagnée !' : q.indices ? VERDICTS[valeur] : 'Bonne réponse.'}` : `${bouton ? 'Raté' : 'Temps écoulé'}. C’était : ${q.bonne}.`;
  const compteur = ecran.querySelector('.etage'); if (compteur) compteur.textContent = s(p.score, 'point');
  ecran.querySelector('.prime').outerHTML = prime(p.serie);
  const fini = H.finiHard(p) ? { ...p, avant: H.recordDe(h, p.theme, p.mode) } : null;
  if (fini) fini.battu = H.cloreHard(h);
  stock.sauver(etat);
  reveler(q, bouton, juste, verdict, raconter(q), p.erreurs, fini ? () => bilanHard(fini) : suivanteHard, '<button class="signaler">Signaler une erreur</button>');
  if (bonus) feu(p.serie);
  brancherSignalement(q);
}
function brancherSignalement(q) {
  const h = etat.hard;
  surClic('.signaler', (e) => {
    H.signaler(h, q); stock.sauver(etat);
    const oui = H.estSignalee(h, q); e.currentTarget.textContent = oui ? 'Signalée. Annuler' : 'Signaler une erreur'; dire(oui ? 'Question signalée, elle ne reviendra plus.' : 'Signalement annulé.');
  });
}
const lecons = (rates) => `<ul class="appris">${rates.map(([id, nom, qui]) => `<li><b>${txt(nom)}</b><span>${txt(qui)}</span>${lien(id.startsWith('w:') ? `https://fr.wikipedia.org/wiki/${encodeURIComponent(id.slice(2))}` : `https://www.wikidata.org/wiki/Special:GoToLinkedPage/frwiki/${id}`)}</li>`).join('')}</ul>`;
function bilanHard(p) {
  son.final();
  afficher(`<div class="jeu bilan"><h1 data-titre tabindex="-1">${s(p.score, 'point')}</h1>
    <p class="petit">${legendeHard(p)}</p>
    <p>${p.battu ? (p.avant ? `Nouveau record, l’ancien était à ${p.avant}.` : 'Ton premier record.') : !p.avant ? 'Pas encore de record.' : p.avant - p.score < 1 ? 'Record égalé.' : `Il te manquait ${s(p.avant - p.score + 1, 'point')} pour battre ton record.`} ${s(p.justes, 'bonne réponse', 'bonnes réponses')}, ${p.mieux} d’affilée au mieux.</p>
    ${p.rates.length ? `<section class="lecon"><h2>${p.rates.length > 1 ? 'Tes erreurs' : 'Ton erreur'}</h2><p class="petit">${p.rates.length > 1 ? 'Elles reviendront' : 'Elle reviendra'} en revanche dès demain.</p>${lecons(p.rates)}</section>` : ''}</div>
    <footer class="bas"><button class="principal" id="encore">Rejouer</button><div class="paire"><button class="second" id="theme">Changer</button><button class="second" id="retour">Mon ciel</button></div></footer>`, 'fin', 'hard');
  surClic('#theme', introHard);
  surClic('#encore', () => { etat.hard.partie = H.partieNeuve(p.theme, p.mode); suite = 0; stock.sauver(etat); suivanteHard(); });
  surClic('#retour', ciel);
}

/** Cinq de suite : une étoile traverse l'écran. Elle ne bloque aucun geste. */
function feu(n) {
  if (calme()) return;
  document.body.insertAdjacentHTML('beforeend', `<div class="feu" aria-hidden="true">${etoile()}<b>${n}<small>de suite</small></b></div>`);
  const f = document.body.lastElementChild; f.addEventListener('animationend', (e) => { if (e.target === f) f.remove(); });
}

/* ---------- Défi du jour ---------- */
const ADRESSE_JEU = 'https://zwyss1234.github.io/etoile/';
const attendreBanque = async (go) => {
  go.disabled = true;
  try { await chargerBanque(); return go.isConnected; } catch {
    if (!go.isConnected) return false;
    go.disabled = false; go.textContent = 'Réessayer'; dire('Les questions n’ont pas pu être chargées.');
    if (!ecran.querySelector('.alerte')) ecran.querySelector('.centre').insertAdjacentHTML('beforeend', '<p class="alerte">Les questions n’ont pas pu être chargées. Vérifie ta connexion : ce n’est nécessaire que la première fois.</p>');
    return false;
  }
};
function introDefi() {
  const j = aujourdhui(), d = D.defiDuJour(etat, j), date = D.dateDe(j);
  if (d && D.finiDefi(d)) return bilanDefi();
  const mieux = etat.defis.reduce((a, b) => (b.justes > a ? b.justes : a), 0);
  afficher(`${affiche('Défi', `Du ${date.texte}`, 'Dix questions, les mêmes pour tout le monde. Une seule tentative, et rien ne t’arrête avant la dixième.', mieux ? `Ton meilleur défi : ${mieux} sur ${D.TAILLE_DEFI}` : '', `<i class="jour-geant" aria-hidden="true">${date.n}</i>`)}
    <footer class="bas"><button class="principal" id="go">${d?.res.length ? `Reprendre à la question ${d.res.length + 1}` : 'C’est parti'}</button></footer>`, 'intro intro-defi', 'defi');
  chargerBanque().catch(() => {});
  surClic('#quitter', ciel);
  const go = ecran.querySelector('#go');
  go.addEventListener('click', async () => {
    if (!await attendreBanque(go)) return;
    if (!D.defiDuJour(etat, j)) etat.defi = D.defiNeuf(j);
    suite = 0; stock.sauver(etat); suivanteDefi();
  });
}
/** Dix étoiles : pleine quand c'est juste, cerclée quand c'est raté. */
const rangee = (d) => `<span class="rangee" role="img" aria-label="${s(D.justesDe(d), 'bonne réponse', 'bonnes réponses')} sur ${d.res.length}">${Array.from({ length: D.TAILLE_DEFI }, (_, i) => etoile(i >= d.res.length ? (i === d.res.length ? 'ici' : 'a-faire') : d.res[i] ? 'oui' : 'non')).join('')}</span>`;
function suivanteDefi() {
  const d = etat.defi;
  if (D.finiDefi(d)) { son.final(); return bilanDefi(); }
  const q = D.questionDefi(banque, d.jour, d.res.length), nom = H.THEMES_HARD[q.theme];
  const commun = { tete: barre(rangee(d)), fond: CLES[q.theme], jeu: 'defi', quitter: ciel };
  if (q.indices) portrait(q, { ...commun, legende: `${nom}. Qui suis-je ?`, secondes: D.PAS.indice, choix: D.PAS.choix, repondu: (b, v) => validerDefi(q, b, v) });
  else poser(q, { ...commun, legende: nom, secondes: D.PAS.directe * lenteur(), repondu: (b) => validerDefi(q, b, 2) });
}
function validerDefi(q, bouton, valeur) {
  const juste = bouton !== null && lireReponse(bouton) === q.bonne, d = D.repondreDefi(etat, juste, valeur, H.leconDe(q));
  H.marquerFaite(etat.hard, q); if (!juste) H.garderRate(etat.hard, q, aujourdhui());
  stock.sauver(etat);
  ecran.querySelector('.rangee').outerHTML = rangee(d);
  reveler(q, bouton, juste, juste ? `+${valeur}. ${q.indices ? VERDICTS[valeur] : 'Bonne réponse.'}` : `${bouton ? 'Raté' : 'Temps écoulé'}. C’était : ${q.bonne}.`, raconter(q), 0, suivanteDefi, '<button class="signaler">Signaler une erreur</button>');
  brancherSignalement(q);
}
const MOTS_DEFI = ['Demain sera un autre jour.', 'Échauffement terminé.', 'Tu tiens le bon bout.', 'Très solide.', 'Impressionnant.', 'Sans faute !'];
function bilanDefi() {
  const d = etat.defi, n = D.justesDe(d), mot = MOTS_DEFI[n === 10 ? 5 : n >= 9 ? 4 : n >= 7 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0];
  afficher(`<div class="jeu bilan bilan-defi"><p class="petit">Défi du ${D.dateDe(d.jour).texte}</p><h1 data-titre tabindex="-1">${n} <small>sur ${D.TAILLE_DEFI}</small></h1>${rangee(d)}
    <p>${mot} ${s(D.pointsDe(d), 'point')}. Le prochain défi arrive demain.</p>
    ${d.rates.length ? `<section class="lecon"><h2>${d.rates.length > 1 ? 'Tes erreurs' : 'Ton erreur'}</h2><p class="petit">${d.rates.length > 1 ? 'Elles reviendront' : 'Elle reviendra'} en revanche dans Comète.</p>${lecons(d.rates)}</section>` : ''}</div>
    <footer class="bas"><button class="principal" id="envoyer">Envoyer mon résultat</button><button class="second" id="retour">Mon ciel</button></footer>`, 'fin', 'defi');
  surClic('#retour', ciel);
  surClic('#envoyer', async (e) => {
    const b = e.currentTarget, text = D.messageDefi(d, ADRESSE_JEU);
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (x) { if (x.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); b.textContent = 'Résultat copié'; dire('Résultat copié'); } catch { b.textContent = 'La copie n’a pas marché'; }
  });
}

/* ---------- Feuilles ---------- */
function ouvrir(html) {
  feuille.innerHTML = `<div class="contenu"><button class="rond fermer" aria-label="Fermer">${croix}</button>${html}</div>`;
  feuille.querySelector('.fermer').addEventListener('click', () => feuille.close());
  if (!feuille.open) feuille.showModal();
  feuille.scrollTop = 0;
}
feuille.addEventListener('click', (e) => { if (e.target === feuille) feuille.close(); });

const LIBELLES = { allumee: 'Allumée', pale: 'Pâlit', ratee: 'À reconquérir' };
function constellation(t) {
  const j = aujourdhui(), l = etoilesDe(t), vues = l.filter((q) => q.id in etat.etoiles).reverse(), ici = chapitreDe(etat, t);
  ouvrir(`<h2 id="feuille-titre" data-titre tabindex="-1" autofocus>${THEMES[t]}</h2>${[1, 2].map((c) => (c <= ici ? `<div class="vitrine">${dessiner(etat, t, j, { chapitre: c, boutons: true })}</div>` : '')).reverse().join('')}
    <p class="petit">${vues.length ? `${s(vues.length, 'étoile découverte', 'étoiles découvertes')} sur ${l.length}. Touche une étoile pour la revoir.` : 'Aucune étoile découverte ici pour l’instant.'}${ici === 1 ? ' Découvre les 24 premières pour ouvrir une deuxième constellation.' : ''}</p>
    ${vues.map((q) => { const a = aspect(etat, q.id, j); return `<details class="fiche" id="f-${q.id}"><summary>${etoile(`point ${a}`)}<span>${txt(q.indices ? q.indices[3] : q.question)}<em>${LIBELLES[a]}</em></span></summary><p><b>${txt(q.bonne)}</b></p><p>${txt(q.explication)}</p><p>${lien(wiki(q.source))}</p></details>`; }).join('')}`);
  feuille.querySelectorAll('[data-etoile]').forEach((g) => g.addEventListener('click', () => {
    const f = feuille.querySelector(`#f-${g.dataset.etoile}`);
    f.open = true; f.scrollIntoView({ block: 'center', behavior: calme() ? 'auto' : 'smooth' });
  }));
}

function reglages() {
  const nb = Object.keys(etat.etoiles).length;
  ouvrir(`<h2 id="feuille-titre" data-titre tabindex="-1" autofocus>Réglages</h2>
    <label class="ligne"><span>Sons</span><input type="checkbox" id="r-sons" ${etat.reglages.sons ? 'checked' : ''}></label>
    <label class="ligne"><span>Plus de temps<small>Double la durée des chronos</small></span><input type="checkbox" id="r-lent" ${etat.reglages.lent ? 'checked' : ''}></label>
    ${etat.hard.signalees.length ? `<h3>Questions signalées</h3><p class="petit">${s(etat.hard.signalees.length, 'question')} de Comète, à corriger. Ce que tu signales ne t’est plus posé.</p><button class="second" id="liste">Copier la liste</button>` : ''}
    <h3>Sauvegarde</h3><p class="petit">Ta progression reste sur cet appareil. Garde une copie dans tes notes pour ne pas la perdre.</p>
    <button class="second" id="copier">Copier ma sauvegarde</button>
    <label class="champ"><span>Reprendre une sauvegarde</span><textarea id="collage" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Colle ici ta copie"></textarea></label>
    <div id="suite-import"></div>
    <p class="petit">Jeu personnel, inspiré des soirées de culture générale du streamer Étoiles. Sans lien officiel avec lui. Aucun compte, aucun suivi : rien ne quitte ton appareil. Comète : faits issus de Wikidata, données libres (CC0).</p>`);
  const $ = (x) => feuille.querySelector(x);
  $('#r-sons').addEventListener('change', (e) => { etat.reglages.sons = son.reglage.actif = e.target.checked; stock.sauver(etat); son.juste(0); });
  $('#r-lent').addEventListener('change', (e) => { etat.reglages.lent = e.target.checked; stock.sauver(etat); });
  $('#liste')?.addEventListener('click', async (e) => {
    const b = e.target, texte = etat.hard.signalees.map((x) => `- ${x.texte}`).join('\n');
    try { await navigator.clipboard.writeText(texte); b.textContent = 'Liste copiée'; } catch { b.textContent = 'La copie n’a pas marché'; }
  });
  $('#copier').addEventListener('click', async (e) => {
    const texte = JSON.stringify(etat);
    try { await navigator.clipboard.writeText(texte); e.target.textContent = 'Copiée'; } catch { $('#collage').value = texte; $('#collage').select(); e.target.textContent = 'Copie le texte ci-dessous'; }
  });
  $('#collage').addEventListener('input', (e) => {
    const zone = $('#suite-import'), neuf = stock.lireTexte(e.target.value);
    if (!e.target.value.trim()) { zone.innerHTML = ''; return; }
    if (!neuf) { zone.innerHTML = '<p class="alerte">Ce texte n’est pas une sauvegarde d’Étoile. Vérifie qu’il est complet.</p>'; return; }
    zone.innerHTML = `<button class="second danger">Remplacer mes ${s(nb, 'étoile')} par ${s(Object.keys(neuf.etoiles).length, 'étoile')}</button>`;
    zone.querySelector('button').addEventListener('click', () => { etat = neuf; son.reglage.actif = etat.reglages.sons; stock.sauver(etat); feuille.close(); ciel(); });
  });
}

document.addEventListener('visibilitychange', () => { if (!document.hidden && vueCiel && !feuille.open) ciel(); });
ciel();
if ('serviceWorker' in navigator && !new URLSearchParams(location.search).has('dev')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Range la banque de Comète dans l'appareil, sans gêner l'ouverture du jeu
  navigator.serviceWorker.ready.then(() => setTimeout(() => { if (!banque && navigator.serviceWorker.controller) fetch(ADRESSE_BANQUE).catch(() => {}); }, 3000));
}
