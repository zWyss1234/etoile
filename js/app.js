import { jourDe, repondre, aspect, compterNuit, serieVisible } from './memoire.js';
import * as P from './partie.js';
import { QUESTIONS, ENIGMES, THEMES, TOUT } from '../data/questions.js';
import * as stock from './stockage.js';
import { dessiner, etoilesDe } from './ciel.js';
import * as son from './sons.js';

const ecran = document.getElementById('ecran'), feuille = document.getElementById('feuille'), annonce = document.getElementById('annonce');
let etat = stock.charger();
let partie = null;   // Nuit ou Ascension libre en cours
let suite = 0;       // bonnes réponses d'affilée, pour la hauteur du son
let arreter = null;  // coupe le chrono en cours
let vueCiel = false;
son.reglage.actif = etat.reglages.sons;

const aujourdhui = () => jourDe(new Date());
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lenteur = () => (etat.reglages.lent ? 2 : 1);
const s = (n, un, des = un + 's') => `${n} ${n > 1 ? des : un}`;
const txt = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '’').replace(/ ([?!:;»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const dire = (t) => { annonce.textContent = ''; setTimeout(() => { annonce.textContent = t; }, 60); };

function afficher(html, classe) {
  arreter?.(); arreter = null; vueCiel = false;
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
function ciel() {
  const j = aujourdhui(), serie = serieVisible(etat, j), n = etat.nuit;
  const finie = n?.jour === j && n.etape === 'fini', enCours = n?.jour === j && !finie;
  const ids = [...TOUT.keys()], lumieres = ids.filter((id) => ['allumee', 'pale'].includes(aspect(etat, id, j))).length;
  const pales = ids.filter((id) => aspect(etat, id, j) === 'pale').length;
  const demain = ids.filter((id) => id in etat.etoiles && etat.etoiles[id].du <= j + 1).length;
  let message;
  if (!etat.nuits && !enCours) message = 'Ton ciel est encore vide. Chaque bonne réponse y allume une étoile.';
  else if (finie) message = demain ? `Nuit terminée. Demain, ${s(demain, 'étoile')} à rallumer.` : 'Nuit terminée. À demain.';
  else if (pales) message = `${s(pales, 'étoile')} ${pales > 1 ? 'pâlissent' : 'pâlit'} dans ton ciel.`;
  else message = 'Trois manches, cinq minutes.';
  const libre = P.libreOuvert(etat);
  afficher(`
    <header class="tete">
      <h1 data-titre tabindex="-1">Étoile</h1>
      <button class="rond" id="reglages" aria-label="Réglages"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="8.5" cy="17" r="2.3"/></svg></button>
    </header>
    <p class="chiffres"><span><b>${lumieres}</b> ${lumieres > 1 ? 'étoiles' : 'étoile'}</span><span><b>${serie}</b> ${serie > 1 ? 'nuits' : 'nuit'} de suite</span><span>Record <b>${etat.record}</b></span></p>
    ${stock.enregistre ? '' : '<p class="alerte">Cet appareil ne garde pas ta progression. Quitte la navigation privée pour la conserver.</p>'}
    <div class="voute">${Object.entries(THEMES).map(([t, nom]) => {
      const l = etoilesDe(t), k = l.filter((q) => ['allumee', 'pale'].includes(aspect(etat, q.id, j))).length;
      return `<button class="theme" data-theme="${t}" aria-label="${nom}, ${k} sur ${l.length}">${dessiner(etat, t, j)}<span class="nom">${nom}</span><span class="compte">${k} / ${l.length}</span></button>`;
    }).join('')}</div>
    <footer class="bas"><p>${message}</p>
      ${finie ? (libre ? '<button class="principal" id="libre">Rejouer l’Ascension</button>' : '')
        : `<button class="principal" id="jouer">${enCours ? 'Reprendre la Nuit' : 'Jouer la Nuit'}</button>`}
    </footer>`, 'ciel');
  vueCiel = true;
  surClic('#jouer', () => {
    if (!enCours) { etat.nuit = P.creerNuit(etat, QUESTIONS, ENIGMES, aujourdhui()); stock.sauver(etat); }
    partie = etat.nuit; suite = 0; intro();
  });
  surClic('#libre', () => { partie = P.creerLibre(aujourdhui()); suite = 0; intro(); });
  surClic('#reglages', reglages);
  ecran.querySelectorAll('.theme').forEach((b) => b.addEventListener('click', () => constellation(b.dataset.theme)));
}

/* ---------- Manches ---------- */
const MANCHES = {
  rallumer: ['Rallumer', 'Six questions, sans chrono. Prends ton temps.'],
  duel: ['Duel', 'Les indices tombent un par un. Touche « Je sais » le plus tôt possible.'],
  ascension: ['Ascension', 'Une question par étage, de plus en plus dure. Trois erreurs et tu redescends.'],
};
const etapeDe = () => (partie.libre ? 'ascension' : partie.etape);

function intro() {
  const e = etapeDe();
  if (e === 'fini') return bilan();
  const num = Object.keys(MANCHES).indexOf(e) + 1;
  afficher(`<button class="rond fermer" id="quitter" aria-label="Revenir au ciel">${croix}</button>
    <div class="centre"><p class="petit">${partie.libre ? 'Jeu libre' : `Manche ${num} sur 3`}</p><h1 data-titre tabindex="-1">${MANCHES[e][0]}</h1><p>${txt(partie.libre ? 'Seulement des questions que tu as déjà vues. Trois erreurs et tu redescends.' : MANCHES[e][1])}</p>
    ${e === 'ascension' && !partie.libre && etat.record ? `<p class="petit">Ton record : étage ${etat.record}</p>` : ''}</div>
    <footer class="bas"><button class="principal" id="go">C’est parti</button></footer>`, 'intro');
  surClic('#go', suivante); surClic('#quitter', ciel);
}
const croix = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

function suivante() {
  const e = etapeDe();
  if (e === 'rallumer') {
    if (partie.i < partie.rallumer.length) return poser(TOUT.get(partie.rallumer[partie.i]));
    return changer('duel');
  }
  if (e === 'duel') {
    if (partie.i < partie.duels.length) return duel(TOUT.get(partie.duels[partie.i]));
    return changer('ascension');
  }
  const fin = P.finAscension(partie), q = fin ? null : P.questionAscension(etat, QUESTIONS, partie, partie.jour);
  if (q) return poser(q, 20 * lenteur());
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

function barre() {
  const e = etapeDe();
  let milieu;
  if (e === 'ascension') {
    milieu = `<span class="etage">Étage ${partie.etage + 1}</span><span class="vies" role="img" aria-label="${s(P.VIES - partie.erreurs, 'vie')}">${Array.from({ length: P.VIES }, (_, i) => `<i class="${i < P.VIES - partie.erreurs ? '' : 'perdue'}"></i>`).join('')}</span>`;
  } else {
    const n = e === 'duel' ? partie.duels.length : partie.rallumer.length;
    milieu = `<span class="pas" role="img" aria-label="Question ${partie.i + 1} sur ${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < partie.i ? 'fait' : i === partie.i ? 'ici' : ''}"></i>`).join('')}</span>`;
  }
  return `<header class="barre"><button class="rond" id="quitter" aria-label="Quitter, ta partie est gardée">${croix}</button>${milieu}</header>`;
}
const lireReponse = (b) => b.dataset.r;
function preparerReponses(q, zone, f) {
  const choix = P.melanger([q.bonne, ...q.fausses]);
  zone.innerHTML = choix.map((r) => `<button class="reponse"><span>${txt(r)}</span></button>`).join('');
  zone.querySelectorAll('button').forEach((b, i) => { b.dataset.r = choix[i]; b.addEventListener('click', () => f(b), { once: true }); });
}

function poser(q, secondes = 0) {
  const connue = q.id in etat.etoiles;
  afficher(`${barre()}<div class="jeu"><p class="theme-q">${THEMES[q.theme]}${connue ? ', déjà vue' : ''}</p>
    ${secondes ? '<div class="temps"><i></i></div>' : ''}
    <h2 data-titre tabindex="-1">${txt(q.question)}</h2><div class="reponses"></div></div>`, 'partie');
  surClic('#quitter', ciel);
  preparerReponses(q, ecran.querySelector('.reponses'), (b) => valider(q, b, 2));
  if (secondes) {
    const t = ecran.querySelector('.temps i');
    chrono(secondes, (r) => { t.style.transform = `scaleX(${r})`; t.classList.toggle('presse', r < 0.25); }, () => valider(q, null, 2));
  }
}

function duel(q) {
  afficher(`${barre()}<div class="jeu"><p class="theme-q">${THEMES[q.theme]}</p><div class="temps"><i></i></div>
    <h2 data-titre tabindex="-1">Qui suis-je ?</h2><ol class="indices"></ol><div class="reponses deux"></div></div>
    <footer class="bas"><button class="principal" id="sais">Je sais</button></footer>`, 'partie');
  surClic('#quitter', ciel);
  const liste = ecran.querySelector('.indices'), t = ecran.querySelector('.temps i');
  const tic = (r) => { t.style.transform = `scaleX(${r})`; };
  let n = 0;
  const choisir = () => {
    stopChrono();
    const eclat = 5 - n;
    ecran.querySelector('.bas').remove();
    preparerReponses(q, ecran.querySelector('.reponses'), (b) => valider(q, b, eclat));
    ecran.querySelector('.reponses').scrollIntoView({ block: 'nearest' });
    t.classList.add('presse');
    chrono(5 * lenteur(), tic, () => valider(q, null, eclat));
  };
  const indice = () => {
    const li = document.createElement('li'); li.innerHTML = txt(q.indices[n++]); liste.append(li);
    if (n > 1) son.indice();
    dire(li.textContent);
    chrono((n < 4 ? 5 : 8) * lenteur(), tic, n < 4 ? indice : choisir);
  };
  surClic('#sais', choisir); indice();
}

function valider(q, bouton, eclat) {
  stopChrono();
  const juste = bouton !== null && lireReponse(bouton) === q.bonne, j = partie.jour, avant = aspect(etat, q.id, j), e = etapeDe();
  if (e === 'ascension') { if (avant === 'inconnue') partie.neuves++; partie.utilisees.push(q.id); }
  repondre(etat, q.id, juste, j, eclat);
  if (juste && avant !== 'allumee' && aspect(etat, q.id, j) === 'allumee') partie.gagnees.push(q.id);
  if (!juste && !partie.apprises.includes(q.id)) partie.apprises.push(q.id);
  if (e === 'ascension') { if (juste) partie.etage++; else partie.erreurs++; } else partie.i++;
  stock.sauver(etat);

  ecran.querySelectorAll('.reponse').forEach((b) => {
    b.disabled = true;
    const r = lireReponse(b);
    if (r === q.bonne) b.classList.add('bonne'); else if (b === bouton) b.classList.add('fausse'); else b.classList.add('eteinte');
  });
  if (juste) { son.juste(suite++); eclater(bouton); navigator.vibrate?.(12); } else { son.faux(); suite = 0; navigator.vibrate?.([20, 40, 20]); }
  ecran.querySelectorAll('.vies i').forEach((v, i) => v.classList.toggle('perdue', i >= P.VIES - partie.erreurs));
  const verdict = juste ? (q.indices ? ['', 'Trouvé au dernier indice.', 'Bien vu.', 'Très fort.', 'Dès le premier indice !'][eclat] : 'Bonne réponse.') : `${bouton ? 'Raté' : 'Temps écoulé'}. C’était : ${q.bonne}.`;
  const bas = document.createElement('footer');
  bas.className = 'bas explication';
  bas.innerHTML = `<p><b>${txt(verdict)}</b> ${txt(q.explication)}</p><button class="principal">Continuer</button>`;
  ecran.append(bas); dire(`${verdict} ${q.explication}`);
  // Laisse un instant pour ne pas valider par erreur avec le même geste
  const c = bas.querySelector('button'); setTimeout(() => c.addEventListener('click', suivante, { once: true }), 250);
  // L'explication ne doit pas cacher la bonne réponse
  const cache = ecran.querySelector('.bonne').getBoundingClientRect().bottom - (innerHeight - bas.offsetHeight) - 4;
  if (cache > 0) scrollBy({ top: cache, behavior: calme() ? 'auto' : 'smooth' });
}

function eclater(bouton) {
  if (calme()) return;
  for (let i = 0; i < 10; i++) {
    const p = document.createElement('i'); p.className = 'grain'; bouton.append(p);
    const a = (i / 10) * Math.PI * 2, d = 40 + (i % 3) * 22;
    p.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d * 1.8}px,${Math.sin(a) * d}px) scale(.2)`, opacity: 0 }],
      { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => p.remove();
  }
}

/* ---------- Bilan ---------- */
function bilan() {
  const p = partie, j = p.jour, touches = Object.keys(THEMES).filter((t) => p.gagnees.some((id) => TOUT.get(id).theme === t));
  const titre = p.libre ? `Étage ${p.etage}` : p.gagnees.length ? `${s(p.gagnees.length, 'étoile')} ${p.gagnees.length > 1 ? 'allumées' : 'allumée'}` : 'Nuit terminée';
  const fin = p.libre ? (P.finAscension(p) ? 'Trois erreurs, tu redescends. Tu peux recommencer.' : 'Tu as revu toutes les questions que tu connais.') : P.finAscension(p) === 'sommet' ? 'Tu as atteint le sommet de la Nuit.' : p.battu ? `Nouveau record : étage ${p.etage}.` : `Ascension : étage ${p.etage}. Record : ${etat.record}.`;
  afficher(`<div class="jeu bilan"><h1 data-titre tabindex="-1">${titre}</h1><p>${fin}${p.libre || etat.serie.n < 2 ? '' : ` ${etat.serie.n} nuits de suite.`}</p>
    <div class="voute">${touches.map((t) => `<div class="theme">${dessiner(etat, t, j, { nouvelles: p.gagnees })}<span class="nom">${THEMES[t]}</span></div>`).join('')}</div>
    ${p.apprises.length ? `<h2>Ce que tu as appris</h2><ul class="appris">${p.apprises.map((id) => { const q = TOUT.get(id); return `<li><b>${txt(q.bonne)}</b><span>${txt(q.indices ? q.indices[3] : q.question)}</span><span>${txt(q.explication)}</span></li>`; }).join('')}</ul>` : '<p>Aucune erreur. Rien ne t’a échappé.</p>'}</div>
    <footer class="bas"><button class="principal" id="retour">Voir mon ciel</button></footer>`, 'fin');
  surClic('#retour', () => { partie = null; ciel(); });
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
  const j = aujourdhui(), l = etoilesDe(t), vues = l.filter((q) => q.id in etat.etoiles);
  ouvrir(`<h2 id="feuille-titre" data-titre tabindex="-1" autofocus>${THEMES[t]}</h2>${dessiner(etat, t, j, { boutons: true })}
    <p class="petit">${vues.length ? `${s(vues.length, 'étoile découverte', 'étoiles découvertes')} sur ${l.length}. Touche une étoile pour la revoir.` : 'Aucune étoile découverte ici pour l’instant.'}</p>
    ${vues.map((q) => { const a = aspect(etat, q.id, j); return `<details class="fiche" id="f-${q.id}"><summary><span class="point ${a}"></span><span>${txt(q.indices ? q.indices[3] : q.question)}</span><em>${LIBELLES[a]}</em></summary><p><b>${txt(q.bonne)}</b></p><p>${txt(q.explication)}</p><p><a href="https://fr.wikipedia.org/wiki/${encodeURIComponent(q.source.replace(/ /g, '_'))}" target="_blank" rel="noopener">En savoir plus sur Wikipédia</a></p></details>`; }).join('')}`);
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
    <h3>Sauvegarde</h3><p class="petit">Ta progression reste sur cet appareil. Garde une copie dans tes notes pour ne pas la perdre.</p>
    <button class="second" id="copier">Copier ma sauvegarde</button>
    <label class="champ"><span>Reprendre une sauvegarde</span><textarea id="collage" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Colle ici ta copie"></textarea></label>
    <div id="suite-import"></div>
    <p class="petit">Jeu personnel, inspiré des soirées de culture générale du streamer Étoiles. Sans lien officiel avec lui. Aucun compte, aucun suivi : rien ne quitte ton appareil.</p>`);
  const $ = (x) => feuille.querySelector(x);
  $('#r-sons').addEventListener('change', (e) => { etat.reglages.sons = son.reglage.actif = e.target.checked; stock.sauver(etat); son.juste(0); });
  $('#r-lent').addEventListener('change', (e) => { etat.reglages.lent = e.target.checked; stock.sauver(etat); });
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
if ('serviceWorker' in navigator && !new URLSearchParams(location.search).has('dev')) navigator.serviceWorker.register('sw.js').catch(() => {});
