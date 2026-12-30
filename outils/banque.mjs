// Fabrique data/banque.json (mode Hard) à partir de faits Wikidata (CC0) déjà téléchargés.
// Usage : node outils/banque.mjs <dossier des faits> ; voir outils/banque-faits.mjs pour les télécharger.
import fs from 'node:fs';
import path from 'node:path';
import { ECRITES } from './ecrites.mjs';
const dossier = process.argv[2], sortie = new URL('../data/banque.json', import.meta.url);
const lire = (f) => JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8').replaceAll('Dyonisos', 'Dionysos')); // faute dans Wikidata
let g = 20261227; const alea = () => ((g = (g * 1103515245 + 12345) % 2147483648) / 2147483648);
const melanger = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

/* ---- Lecture : x = { id, nom, qui, n, P: { P19: [{ id, nom, n }] } } ---- */
const M = {}, parId = new Map(), MUL = fs.existsSync(path.join(dossier, 'mul.json')) ? lire('mul.json') : {};
for (const f of fs.readdirSync(dossier)) {
  const m = f.match(/^(\w+)-(\d+)-a\.json$/); if (!m) continue;
  M[m[1]] ??= new Map();
  for (const r of lire(f)) if (!M[m[1]].has(r.x)) { const x = { id: r.x, nom: r.l, qui: (r.d ?? '').replace(/\s+/g, ' ').trim(), n: +r.n, P: {} }; M[m[1]].set(r.x, x); parId.set(r.x, x); }
  const b = f.replace('-a.', '-b.'); if (!fs.existsSync(path.join(dossier, b))) continue;
  for (const r of lire(b)) {
    let x = M[m[1]].get(r.x);
    if (!x && MUL[r.x]) { const u = MUL[r.x]; x = { id: r.x, nom: u.l, qui: (u.d ?? '').trim(), n: u.n, P: {} }; M[m[1]].set(r.x, x); parId.set(r.x, x); }
    if (!x) continue; const p = r.p.split('/').pop(); (x.P[p] ??= []).push({ id: /^Q\d+$/.test(r.v) ? r.v : null, nom: /^Q\d+$/.test(r.v) ? r.l ?? MUL[r.v]?.l ?? null : r.v, n: +(r.n ?? 0) }); }
}
for (const x of parId.values()) for (const p in x.P) { const vus = new Set(); x.P[p] = x.P[p].filter((v) => v.nom && !/^(Q\d+|http|t\d+$)/.test(v.nom) && !vus.has(v.id ?? v.nom) && vus.add(v.id ?? v.nom)).sort((a, b) => b.n - a.n); }
const tous = (k) => [...(M[k]?.values() ?? [])];

/* ---- Français ---- */
const Maj = (t) => t[0].toUpperCase() + t.slice(1);
const nu = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const VIDES = new Set('dans avec pour comte prince saint sainte grand grande king queen the premier deuxieme bataille guerre mont lac ile iles republique royaume film ville'.split(' '));
const mots = (t) => nu(t).split(/[^a-z0-9]+/).filter((m) => m.length >= 4 && !VIDES.has(m));
/** L'indice trahit-il la réponse ? On compare le début des mots : « Suède » et « suédois ». */
const trahit = (indice, nom) => { const a = mots(indice), b = mots(nom); return b.some((m) => a.some((k) => k.slice(0, 5) === m.slice(0, 5) || (m.length === 4 && k.startsWith(m)))) || (new RegExp(`(^|[^a-z])${nu(nom).replace(/[^a-z0-9 ]/g, '.')}([^a-z]|$)`).test(nu(indice))); };
const a = (lieu) => (/^Le /.test(lieu) ? 'au ' + lieu.slice(3) : /^Les /.test(lieu) ? 'aux ' + lieu.slice(4) : 'à ' + lieu);
const annee = (v) => { const m = v?.nom.match(/^(-?)0*(\d+)-/); return m ? (m[1] ? -m[2] : +m[2]) : null; };
const dit = (n) => (n <= 0 ? `${1 - n} av. J.-C.` : String(n));
// Une date au 1er janvier est souvent une simple approximation : on écarte les siècles ronds, on écrit « vers » avant 1500.
const unique = (x, p) => { const l = [...new Set((x.P[p] ?? []).map(annee))].filter((n) => n !== null), j = /-01-01T/.test(x.P[p]?.[0]?.nom); return l.length === 1 && !(j && l[0] % 100 === 0) ? l[0] : null; };
const enAn = (x, p) => { const n = unique(x, p); return `${n < 1500 && /-01-01T/.test(x.P[p][0].nom) ? 'vers' : 'en'} ${dit(n)}`; };
const milliers = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f');
const liste = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l.at(-1)}`);
const qui1 = (x) => x.qui.replace(/\s*\([^)]*\)/g, '').replace(/(?<!J\.-C)[.;]\s*$/, '').replace(/J\.-C$/, 'J.-C.').trim();
const propre = (t) => t && !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(t);
const TABOU = /porno|tueur|tueuse|terroris|criminel|nazi|génocid|pédo|violeur|esclavag|assassin |jihad|djihad|dictateur|collaborat|viol\b|SS\b/i;

const TABOU_NOM = /^(Jésus|Mahomet|Dieu$)|Hitler|Himmler|Goebbels|Göring|Goering|Rosenberg|Eichmann|Heydrich|Mengele|Ribbentrop|Bormann|Rudolf Hess|Speer|Epstein|Mussolini|Ceaușescu|Pol Pot|ben Laden/i;
const fiches = [], rang = new Map(), questions = [];
const fiche = (x) => { if (!rang.has(x.id)) { rang.set(x.id, fiches.length); fiches.push([x.id, /^(id |i[A-Z]|e[A-Z])/.test(x.nom) ? x.nom : Maj(x.nom), qui1(x) || x.defaut || '']); } return rang.get(x.id); };
// Un thème par question : 0 histoire, 1 géographie, 2 sciences, 3 arts et lettres, 4 cinéma et musique, 5 monde et société, 6 sport, 7 jeux vidéo
const THEME = { film: 4, réalisateur: 4, auteur: 3, compositeur: 4, peintre: 3, capitale: 1, pays: 1, ville: 1, symbole: 2, élément: 2, fleuve: 1, montagne: 1, bataille: 0, mythologie: 3, personnage_fiction: 4, jeu: 7, série: 4, groupe: 4, club: 6, stade: 6, entreprise: 5, animal: 2, drapeau: 1, maillots: 6 };
const ajouter = (enonce, x, fausses, type, n = x.n) => {
  if (fausses.length !== 3 || [x, ...fausses].some((f) => f.nom.length > 46) || (Array.isArray(enonce) && new Set(enonce).size !== 4) || new Set([x.nom, ...fausses.map((f) => f.nom)]).size !== 4 || !(qui1(x) || x.defaut)) return;
  questions.push({ n, type, sujets: [x.id], theme: THEME[type] ?? THEME_GENS[x.g], q: [enonce, fiche(x), fausses.map(fiche)] });
};
/** Trois pièges : les plus proches selon une distance, avec un peu de hasard. */
const pieges = (x, l, distance, interdit = () => false, large = 14) => melanger(l.filter((y) => y !== x && y.nom !== x.nom && !trahit(y.nom, x.nom) && !interdit(y)).map((y) => [distance(y), y]).sort((p, q) => p[0] - q[0]).slice(0, large).map((p) => p[1])).slice(0, 3);

/* ---- Œuvres rattachées à leurs auteurs ---- */
const oeuvres = new Map(); // personne → [{ id, titre, n, verbe }]
const rattacher = (k, p, verbe) => { for (const o of tous(k)) for (const c of (o.P[p] ?? []).slice(0, p === 'P161' ? 4 : 3)) if (c.id) { if (!oeuvres.has(c.id)) oeuvres.set(c.id, []); oeuvres.get(c.id).push({ id: o.id, nom: o.nom, n: o.n, verbe, an: annee(o.P.P577?.[0]) }); } };
rattacher('film', 'P57', 'J’ai réalisé'); rattacher('film', 'P161', 'J’ai joué dans'); rattacher('film', 'P86', 'J’ai composé la musique de');
rattacher('oeuvre', 'P50', 'J’ai écrit'); rattacher('oeuvre', 'P86', 'J’ai composé'); rattacher('tableau', 'P170', 'J’ai peint'); rattacher('chanson', 'P175', 'J’ai chanté'); rattacher('album', 'P175', 'J’ai sorti l’album'); rattacher('manga', 'P50', 'J’ai créé le manga');

/* ---- Personnages ---- */
const THEME_GENS = { foot: 6, sport: 6, peintre: 3, lettres: 3, philo: 3, musique: 4, cinema: 4, science: 2, religion: 0, roi: 0, pouvoir: 0, explo: 0, autre: 5 };
const GROUPES = [['foot', /footballeu/], ['sport', /joueu|athl|marathon|sauteu|catcheu|karaté|judoka|arbitre|entraîneu|champion|nageu|coureu|pilote|cyclis|boxeu|gymnas|tennis|basket|patineu|sprint|échecs/], ['peintre', /peintre|sculpt|architect|graveur|dessinat|photograph/], ['musique', /composit|chant|musicien|rappeu|guitarist|pianist|chef d'orchestre|violon|DJ/], ['cinema', /act(eur|rice)|réalisat|cinéast|humoriste|mannequin|animat/], ['science', /physic|chimis|neurolog|savant|virolog|paléontolog|anthropolog|zoolog|géolog|médec|chirurg|chercheu|mathém|biolog|astrono|naturalis|médecin|ingénieu|inventeu|informatic|généticien|botanis|psych|économis|géograph|historien|cosmonaute|astronaute|scientif/], ['philo', /philosoph|théolog|penseu/], ['lettres', /écrivain|poète|poétesse|roman|dramaturg|journalis|autrice|auteur|conteu/], ['religion', /pape|saint|prophèt|apôtre|évêque|relig|moine|martyr|patriarch/], ['roi', /roi\b|reine|empereur|impératrice|sultan|tsar|pharaon|prince|duc\b|duchesse|souverain|monarque|calife|khan|dynast/], ['pouvoir', /politi|présid|dirigeant|pasteur|syndical|gouverneu|sénateur|juge|résistant|activiste|ministre|général|militaire|homme d'État|femme d'État|révolution|diplomat|avocat|chanceli|militant/], ['explo', /explorat|navigat|conquist|aviat/]];
const gens = tous('humain').filter((x) => propre(x.nom) && qui1(x).length > 5 && !TABOU.test(x.qui) && !TABOU_NOM.test(x.nom) && x.P.P21?.length === 1);
for (const x of gens) { x.g = GROUPES.find(([, r]) => r.test(x.qui))?.[0] ?? 'autre'; x.f = /féminin/.test(x.P.P21[0].nom); x.ne = annee(x.P.P569?.[0]); }
const cle = (x) => (x.cle ??= new Set(mots(qui1(x)).map((m) => m.slice(0, 7))));
const commun = (x, y) => [...cle(x)].some((m) => cle(y).has(m));
const PRIX = [[/^prix Nobel/, 'J’ai reçu le '], [/^Oscar (d|du|de la)/, 'J’ai reçu l’'], [/^(prix (Goncourt|Pulitzer|Turing|Abel|Médicis|Renaudot|Femina|Cervantes|Pritzker))|^prix d'interprétation/, 'J’ai reçu le '], [/^médaille Fields/, 'J’ai reçu la '], [/^Ballon d'or/, 'J’ai gagné le '], [/^César (d|du|de la)/, 'J’ai reçu le '], [/^Palme d'or/, 'J’ai reçu la ']];
const MASC = { 'écrivain': 'écrivaine', 'auteur': 'autrice', 'compositeur': 'compositrice' };
const k0 = (o) => o.an !== null;
const ROMAINS = ' I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split(' ');
const EXCLUS_OEUVRE = /^(liste|discographie|bibliographie)/i;
for (const x of gens) {
  const e = x.f ? 'e' : '', ne = unique(x, 'P569'), mort = unique(x, 'P570'), pub = [];
  const ville = (p) => x.P[p]?.length === 1 && /^[A-ZÉÎÀ]/.test(x.P[p][0].nom) && !/^(Maison|Château|Palais|Hôpital|Domaine|Prison|Fort|Bithynie|Comté|District|Province|Arrondissement|Canton|Raïon|Oblast|Région|Royaume|Empire)|Hospital|Medical|Square|Clinic/.test(x.P[p][0].nom) && x.P[p][0], lieu = ville('P19'), tombe = ville('P20');
  const ok = (t) => t && t.length < 135 && propre(t) && !trahit(t, x.nom);
  if (x.g === 'foot' && ne > 1935) { // les maillots portés : les plus connus d'abord, et aucun piège n'est passé par ces deux clubs
    const passe = (y) => (y.P.P54 ?? []).map((v) => v.nom), c2 = [...new Map((x.P.P54 ?? []).filter((v) => v.n > 60 && !/équipe|sélection|réserve|moins de|Olympique d|espoirs|junior|youth/i.test(v.nom)).map((v) => [v.nom, v])).values()].sort((p, q) => q.n - p.n).slice(0, 2).map((v) => v.nom);
    if (c2.length === 2) ajouter(`Quel footballeur a porté ces deux maillots : ${liste(c2)} ?`, x, pieges(x, gens.filter((y) => y.g === 'foot' && y.f === x.f && unique(y, 'P569')), (y) => Math.abs(unique(y, 'P569') - ne) + Math.abs(y.n - x.n) * 0.4 + (passe(y).some((v) => c2.includes(v)) ? 0 : 12), (y) => c2.every((v) => passe(y).includes(v)) || !passe(y).length), 'maillots');
  }
  const debut = [lieu && ne ? `Je suis né${e} ${a(lieu.nom)} ${enAn(x, 'P569')}.` : null, ne && mort ? `J’ai vécu de ${dit(ne)} à ${dit(mort)}${/vers/.test(enAn(x, 'P569') + enAn(x, 'P570')) ? ' environ' : ''}.` : ne ? `Je suis né${e} ${enAn(x, 'P569')}.` : null].filter(ok);
  if (!debut.length) continue;
  const milieu = [], prix = (x.P.P166 ?? []).map((v) => { const r = PRIX.find(([re]) => re.test(v.nom)); return r && r[1] + v.nom + '.'; }).find(Boolean);
  if (tombe && mort) milieu.push(`Je suis mort${e} ${a(tombe.nom)} ${enAn(x, 'P570')}.`);
  const vrai = (x.P.P1477 ?? []).map((v) => v.nom).filter((t) => propre(t) && t.length < 45 && /^\p{Lu}\S* .*\p{Lu}/u.test(t) && !trahit(t, x.nom))[0];
  if (vrai && (x.g === 'musique' || x.g === 'cinema')) milieu.push(`Mon nom de naissance est ${vrai}.`);
  const famille = (p) => (x.P[p] ?? []).find((v) => v.n >= 45 && propre(v.nom) && parId.has(v.id));
  const pere = famille('P22'), mere = null, epoux = famille('P26');
  if (pere) milieu.push(`Je suis ${x.f ? 'la fille' : 'le fils'} de ${pere.nom}.`.replace(/ de ([AEIOUYÉÈÊH])/, ' d’$1'));
  if (epoux) milieu.push(`J’ai épousé ${epoux.nom}.`);
  if (prix) milieu.push(prix);
  if ((x.P.P463 ?? []).some((v) => v.nom === 'Académie française')) milieu.push('J’ai siégé à l’Académie française.');
  const clubs = (x.P.P54 ?? []).filter((v) => v.n > 40 && !/équipe|sélection|réserve|moins de/i.test(v.nom)).slice(0, 2).map((v) => v.nom);
  if (clubs.length) milieu.push(`${clubs.length > 1 ? 'Parmi mes clubs' : 'Un de mes clubs'} : ${liste(clubs)}.`);
  const m = milieu.filter(ok);
  let q = qui1(x); if (x.f) q = q.replace(/^(écrivain|auteur|compositeur)\b/, (t) => MASC[t]);
  const desc = [/^\d|^(fils|fille|frère|sœur|épouse|époux|mère|père|unique|seul|veuve|fondat|cofondat|premi|deuxi|troisi|quatri|cinqui|sixi|septi|huiti|neuvi|dixi|dernier|dernière)/.test(q) ? `Je suis ${x.f ? 'la' : 'le'} ${q}.` : /^(le|la|les|l'|un|une) /i.test(q) ? `Je suis ${q[0].toLowerCase() + q.slice(1)}.` : `Je suis ${x.f || /^(personnalité|personne|star|figure|idole|légende)/.test(q) ? 'une' : 'un'} ${/^[A-ZÉ][a-zé]/.test(q) ? q[0].toLowerCase() + q.slice(1) : q}.`].filter(ok)[0];
  const faits = [...(oeuvres.get(x.id) ?? [])].filter((o) => !EXCLUS_OEUVRE.test(o.nom) && propre(o.nom) && !(k0(o) && mort !== null && o.an > mort + 2)).sort((p, r) => r.n - p.n);
  let oeuvre = null, titres = [];
  if (faits.length) { const v = faits[0].verbe; titres = faits.filter((o) => o.verbe === v && !trahit(o.nom, x.nom)).slice(0, 2); if (titres.length) oeuvre = `${v} ${liste(titres.map((o) => `« ${o.nom} »`))}.`; }
  if (!oeuvre) { titres = (x.P.P800 ?? []).filter((o) => o.n >= 12 && propre(o.nom) && !trahit(o.nom, x.nom)).slice(0, 2); if (titres.length) oeuvre = `On me doit ${liste(titres.map((o) => `« ${o.nom[0].toUpperCase() + o.nom.slice(1)} »`))}.`; }
  if (!ok(oeuvre)) oeuvre = null;
  if (!desc || /^prix/.test(q) || (!x.f && /^(actrice|chanteuse|mannequin et actrice|femme|reine|danseuse|joueuse)/.test(q))) continue;
  // Pas d'état civil (lieu de naissance, dates) : une époque au plus, et surtout ce que la personne a fait. Sans matière, pas de question.
  const seules = titres.length > 1 ? titres.map((o) => `${faits.length && oeuvre && !/^On me doit/.test(oeuvre) ? faits[0].verbe : 'On me doit'} « ${Maj(o.nom)} ».`).filter(ok) : [];
  const siecle = ne && ne < 1900 ? `J’ai vécu ${ne <= 0 ? 'avant notre ère' : `au ${['', 'Ier'][Math.floor((ne + 30) / 100) + 1] ?? `${ROMAINS[Math.floor((ne + 30) / 100) + 1]}e`} siècle`}.` : null;
  const vivant = m.filter((t) => !/^(Je suis mort|J’ai vécu)/.test(t)), faitsDits = [...vivant, ...(seules.length === 2 ? seules : oeuvre ? [oeuvre] : [])];
  if (faitsDits.length < 2) continue;
  const tout4 = [...(siecle && faitsDits.length < 4 ? [siecle] : []), ...faitsDits.slice(0, 3)]; if (tout4.length < 3) continue;
  pub.push(...tout4.slice(-3)); pub.splice(2, 0, desc);
  const coT = new Set(titres.map((o) => o.id));
  const f = pieges(x, gens.filter((y) => y.g === x.g && y.f === x.f && y.ne), (y) => Math.abs(y.ne - (x.ne ?? 0)) + Math.abs(y.n - x.n) * 0.3 + (commun(x, y) ? 0 : 35), (y) => qui1(y) === qui1(x) || (oeuvres.get(y.id) ?? []).some((o) => coT.has(o.id)) || pub.some((t) => trahit(t, y.nom)));
  // beaucoup de pages dans le monde ne veut pas dire connu : sans œuvre ni prix repéré, un artiste passe en « pointu »
  const obscur = !prix && x.n < 170 && (x.g === 'cinema' ? !faits.length : x.g === 'musique' && !oeuvre);
  ajouter(pub.map((t) => t.replace(/([a-zA-Z])\.\.$/, '$1.')), x, f, 'personnage', obscur ? 0 : x.n);
}

/* ---- Films et livres ---- */
const cherche = (id) => parId.get(id);
const auteurs = (k, p) => { const s = new Set(); for (const o of tous(k)) for (const c of o.P[p] ?? []) if (cherche(c.id)?.ne) s.add(cherche(c.id)); return [...s]; };
const direct = (k, p, phrase, type) => {
  const l = auteurs(k, p);
  const titres = {}; for (const o of tous(k)) titres[nu(o.nom)] = (titres[nu(o.nom)] ?? 0) + 1;
  for (const o of tous(k)) {
    if ((titres[nu(o.nom)] > 1 && p !== 'P57') || o.P[p]?.length !== 1 || !propre(o.nom)) continue;
    const c = cherche(o.P[p][0].id); if (!c?.ne || trahit(o.nom, c.nom)) continue;
    const t = phrase(o); if (!t || trahit(t, c.nom)) continue;
    const f = pieges(c, l.filter((y) => y.f === c.f || l.length < 60), (y) => Math.abs(y.ne - c.ne));
    if (f.length === 3) questions.push({ n: o.n, type, sujets: [o.id, c.id], theme: THEME[type], q: [t, fiche(c), f.map(fiche)] });
  }
};
// Sujets traités par beaucoup de peintres : sans date, la question serait ambiguë
const SUJETS = /portrait|annonciation|crucifi|vierge|madone|adoration|nativité|piet|cène|famille|madeleine|judith|vénus|suzanne|jérôme|baptême|résurrection|descente|déposition|jugement|david|salomé|assomption|ecce|baigneu|nature morte|bacchus|danaé|grâces|enlèvement|saint|christ|sommeil|léda|lucrèce|printemps|nu |odalisque|moulin|tournesol|samson|sacrifice|ascension|massacre|fuite|triomphe/i;
const an = (x, p) => { const l = (x.P[p] ?? []).map(annee).filter((n) => n !== null); return l.length ? Math.min(...l) : null; };
direct('film', 'P57', (o) => an(o, 'P577') && `Qui a réalisé « ${o.nom} », sorti en ${an(o, 'P577')} ?`, 'réalisateur');
direct('oeuvre', 'P50', (o) => `Qui a écrit « ${o.nom} » ?`, 'auteur');
direct('oeuvre', 'P86', (o) => `Qui a composé « ${o.nom} » ?`, 'compositeur');
direct('tableau', 'P170', (o) => (o.P.P571?.length === 1 ? `Qui a peint « ${o.nom} », vers ${annee(o.P.P571[0])} ?` : SUJETS.test(o.nom) ? null : `Qui a peint « ${o.nom} » ?`), 'peintre');
const films = tous('film').filter((o) => propre(o.nom) && an(o, 'P577'));
for (const o of films) {
  o.an = an(o, 'P577'); o.defaut = `film sorti en ${o.an}`;
}
const decor = (o) => { // de quoi varier le deuxième indice
  const livre = (o.P.P144 ?? []).find((v) => propre(v.nom) && !trahit(v.nom, o.nom)), lieu = (o.P.P840 ?? []).find((v) => /^\p{Lu}/u.test(v.nom) && !trahit(v.nom, o.nom)), genre = (o.P.P136 ?? []).find((v) => /^film /.test(v.nom) && v.nom.length > 9);
  return [livre && `Je suis tiré de cette œuvre : ${livre.nom}.`, lieu && lieu.n < 400 && `Mon histoire passe par ici : ${lieu.nom}.`, genre && `Mon genre : ${genre.nom.replace(/^film (ou|et) téléfilm/, 'film')}.`].filter(Boolean)[0];
};
for (const o of films) {
  const r = o.P.P57, c = (o.P.P161 ?? []).filter((v) => propre(v.nom) && v.id !== r?.[0]?.id && ['cinema', 'musique', 'sport', undefined].includes(cherche(v.id)?.g));
  if (c.length < 4 || r?.length !== 1) continue;
  const e = `Quel film réunit ${c[0].nom} et ${c[1].nom}, devant la caméra de ${r[0].nom} ?`; if (trahit(e, o.nom)) continue;
  ajouter(e, o, pieges(o, films, (y) => Math.abs(y.an - o.an) * 3 + Math.abs(y.n - o.n) * 0.2, (y) => y.P.P57?.some((v) => v.id === r[0].id) || y.P.P161?.some((v) => v.id === c[0].id || v.id === c[1].id)), 'film');
}

/* ---- Pays, villes, éléments, géographie ---- */
const maj = (k) => { for (const x of tous(k)) x.nom = x.nom[0].toUpperCase() + x.nom.slice(1); }; ['element', 'montagne', 'fleuve'].forEach(maj);
const ILES = /insulaire|archipel|îles/i;
const pays = tous('pays').filter((x) => x.id !== 'Q29999' && x.P.P36?.length && !/empire|union soviétique|ancien|royaume de Grande|Deux Nations/i.test(x.qui + x.nom));
for (const x of pays) x.nom = { 'République populaire de Chine': 'Chine', 'États fédérés de Micronésie': 'Micronésie', 'État de Palestine': 'Palestine' }[x.nom] ?? Maj(x.nom);
const lesPays = new Map(pays.map((x) => [x.id, x])), voisins = (x) => (x.P.P47 ?? []).filter((v) => lesPays.has(v.id) && !(ILES.test(x.qui) && v.n > 0));
const cont = (x) => x.P.P30?.[0]?.nom;
for (const x of pays) {
  x.defaut = `pays, capitale ${x.P.P36[0].nom}`;
  const f = () => pieges(x, pays, (y) => (cont(y) === cont(x) ? 0 : 100) + Math.abs(y.n - x.n) * 0.05, () => false, 12);
  if (x.P.P36.length === 1 && !trahit(x.P.P36[0].nom, x.nom)) ajouter(`Quel pays a pour capitale ${x.P.P36[0].nom} ?`, x, f(), 'capitale');
  const pop = Math.max(0, ...(x.P.P1082 ?? []).map((v) => +v.nom));
  const L = [x.P.P610?.length === 1 && `Mon point culminant : ${x.P.P610[0].nom}.`, x.P.P38?.length === 1 && `Ma monnaie : ${x.P.P38[0].nom}.`, pop > 3e5 && `Je compte environ ${pop >= 2e6 ? `${Math.round(pop / 1e6)} millions d’habitants` : `${milliers(Math.round(pop / 1e5) * 1e5)} habitants`}.`, x.P.P37?.length && x.P.P37.length < 4 && `Langue${x.P.P37.length > 1 ? 's' : ''} officielle${x.P.P37.length > 1 ? 's' : ''} : ${liste(x.P.P37.map((v) => v.nom))}.`, voisins(x).length > 1 && `J’ai pour voisins : ${liste(voisins(x).slice(0, 3).map((v) => v.nom))}.`].filter((t) => t && !trahit(t, x.nom) && t.length < 130);
  const cap = `Ma capitale est ${x.P.P36[0].nom}.`;
  if (L.length >= 3 && x.P.P36.length === 1 && !trahit(cap, x.nom)) ajouter([...L.slice(0, 1), ...L.slice(-2), cap], x, f(), 'pays');
}
const natifs = new Map(); for (const x of gens) if (x.P.P19?.length === 1) { const v = x.P.P19[0].id; if (!natifs.has(v)) natifs.set(v, []); natifs.get(v).push(x); }
const villes = tous('ville').filter((x) => x.P.P17?.length);
for (const x of villes) x.defaut = `ville (${x.P.P17[0].nom})`;
for (const x of villes) {
  const nes = (natifs.get(x.id) ?? []).filter((y) => !trahit(y.nom, x.nom)).sort((p, q) => p.n - q.n), pop = Math.max(0, ...(x.P.P1082 ?? []).map((v) => +v.nom));
  const p0 = x.P.P17.find((v) => pays.some((y) => y.id === v.id)); if (!p0) continue;
  const eau = (x.P.P206 ?? []).filter((v) => !trahit(v.nom, x.nom)).slice(0, 2);
  const L = [nes.length >= 3 && `${nes[0].nom} et ${nes[1].nom} sont nés chez moi.`.replace('sont nés', nes[0].f && nes[1].f ? 'sont nées' : 'sont nés'), !(nes.length >= 3) && pop > 1e5 && `Je compte environ ${pop >= 2e6 ? `${Math.round(pop / 1e6)} millions d’habitants` : `${milliers(Math.round(pop / 1e4) * 1e4)} habitants`}.`, eau.length && `Sur mes rives : ${liste(eau.map((v) => v.nom))}.`, nes.length && `${nes.at(-1).nom} est né${nes.at(-1).f ? 'e' : ''} chez moi.`, `Mon pays : ${p0.nom}.`].filter(Boolean);
  if (L.length !== 4 || L.some((t) => trahit(t, x.nom))) continue;
  ajouter(L, x, pieges(x, villes, (y) => (y.P.P17[0].id === p0.id ? 0 : y.P.P30?.[0]?.id === x.P.P30?.[0]?.id ? 40 : 100) + Math.abs(y.n - x.n) * 0.1), 'ville');
}
const elements = tous('element').filter((x) => x.P.P246?.length === 1 && x.P.P1086?.length === 1 && +x.P.P1086[0].nom < 113);
for (const x of elements) { x.z = +x.P.P1086[0].nom; x.defaut = `élément chimique, symbole ${x.P.P246[0].nom}`; x.qui = x.defaut + `, numéro ${x.z}`; }
for (const x of elements) {
  const f = () => pieges(x, elements, (y) => Math.abs(y.z - x.z), () => false, 16), d = an(x, 'P575'), i = x.P.P61 ?? [];
  ajouter(`Quel élément chimique a pour symbole ${x.P.P246[0].nom} ?`, x, f(), 'symbole');
  if (d > 1600 && x.P.P575.length === 1 && i.length && i.length < 4 && i.every((v) => cherche(v.id)?.ne && !trahit(v.nom, x.nom) && (annee(cherche(v.id)?.P.P569?.[0]) ?? 0) < d - 15)) ajouter([`Je suis un élément chimique découvert en ${d}.`, `On attribue ma découverte à ${liste(i.map((v) => v.nom))}.`, `Mon numéro atomique est ${x.z}.`, `Mon symbole est ${x.P.P246[0].nom}.`], x, f(), 'élément');
}
const nature = (k, mesure, phrase) => {
  const l = tous(k).filter((x) => propre(x.nom));
  for (const x of l) { const L = phrase(x); if (!L || L.some((t) => !t || trahit(t, x.nom))) continue; ajouter(L, x, pieges(x, l, (y) => (y.P.P30?.[0]?.id === x.P.P30?.[0]?.id ? 0 : 60) + Math.abs(y.n - x.n) * 0.1, (y) => (y.P.P17 ?? []).map((v) => v.id).sort().join() === (x.P.P17 ?? []).map((v) => v.id).sort().join() && k === 'montagne'), k); }
};
const nb = (x, p) => (x.P[p]?.length === 1 ? +x.P[p][0].nom : null);
nature('fleuve', 'P2043', (x) => { const l = nb(x, 'P2043'), p = x.P.P17; return l > 200 && l < 7200 && p?.length && x.P.P403?.length === 1 && x.P.P885?.length && [`Je suis un cours d’eau long d’environ ${milliers(Math.round(l / 10) * 10)} km.`, `Je prends ma source ici : ${x.P.P885[0].nom}.`, `Pays où je passe : ${liste(p.slice(0, 4).map((v) => v.nom))}.`, `Je finis dans : ${x.P.P403[0].nom}.`]; });
nature('montagne', 'P2044', (x) => { const h = nb(x, 'P2044'); return h > 500 && h < 8900 && x.P.P17?.length && [`Je suis un sommet d’environ ${milliers(Math.round(h / 10) * 10)} mètres.`, x.P.P30?.length === 1 ? `Mon continent : ${cont(x)}.` : x.P.P30?.length ? `Je touche à deux continents : ${liste(x.P.P30.slice(0, 2).map((v) => v.nom))}.` : 'Je suis un sommet célèbre.', x.P.P4552?.length ? `Mon massif : ${x.P.P4552[0].nom}.` : null, `Pays : ${liste(x.P.P17.map((v) => v.nom))}.`]; });
const batailles = tous('bataille').filter((x) => /^bataille/i.test(x.nom)).map((x) => Object.assign(x, { an: an(x, 'P585') ?? an(x, 'P580') })).filter((x) => x.an !== null);
for (const x of batailles) { x.nom = x.nom[0].toUpperCase() + x.nom.slice(1); x.defaut = `bataille, ${dit(x.an)}`; }
for (const x of batailles) { const g0 = (x.P.P361 ?? []).filter((v) => /guerre|croisade|campagne|conquête/i.test(v.nom) && !trahit(v.nom, x.nom))[0]; if (!g0) continue;
  ajouter(`Quelle bataille a eu lieu en ${dit(x.an)} ? (${g0.nom})`, x, pieges(x, batailles, (y) => Math.abs(y.an - x.an), (y) => Math.abs(y.an - x.an) < 2, 8), 'bataille'); }
const dieux = tous('dieu').filter((x) => propre(x.nom) && qui1(x).length > 8 && !TABOU.test(x.qui));
for (const x of dieux) { const L = [x.P.P25?.length && `Ma mère : ${x.P.P25[0].nom}.`, x.P.P22?.length && `Mon père : ${x.P.P22[0].nom}.`, x.P.P40?.length && `Parmi mes enfants : ${liste(x.P.P40.slice(0, 2).map((v) => v.nom))}.`, x.P.P26?.length && `J’ai partagé la vie de ${x.P.P26[0].nom}.`].filter((t) => t && !trahit(t, x.nom)).slice(0, 3); const d = `Qui je suis : ${qui1(x)}.`;
  if (L.length === 3 && !trahit(d, x.nom)) ajouter([...L, d], x, pieges(x, dieux, (y) => Math.abs(y.n - x.n), (y) => [...L, d].some((t) => trahit(t, y.nom)), 30), 'mythologie'); }

/* ---- Jeux vidéo, séries, mangas, chansons, sport, cuisine, animaux, monuments… ---- */
const court = (t) => t.length <= 46;
/** Une réponse sans fiche complète (studio, monnaie, langue…) : on lui en fabrique une. */
const libres = new Map(), libre = (v, qui) => { const deja = parId.get(v.id) ?? libres.get(v.id); if (deja) { deja.defaut ??= qui; return deja; } const x = { id: v.id, nom: v.nom, qui: '', defaut: qui, n: v.n, P: {} }; libres.set(v.id, x); return x; };
/** Question directe dont la réponse n'est pas le sujet : l'explication parle alors du sujet. */
const sur = (type, theme, enonce, sujet, bonne, fausses) => {
  if (!enonce || !bonne || fausses.length !== 3 || !propre(enonce) || !propre(bonne.nom) || trahit(enonce, bonne.nom) || trahit(sujet.nom, bonne.nom) || new Set([bonne.nom, ...fausses.map((f) => f.nom)]).size !== 4 || ![bonne, ...fausses].every((f) => court(f.nom) && (qui1(f) || f.defaut)) || !(qui1(sujet) || sujet.defaut) || !court(sujet.nom)) return;
  questions.push({ n: sujet.n, type, sujets: [sujet.id, bonne.id], theme, q: [enonce, fiche(bonne), fausses.map(fiche), fiche(sujet)] });
};
const hasard = (x, l, cout = () => 0, large = 14, interdit) => pieges(x, l, cout, interdit, large);
const seul = (x, p, n = 0) => (x.P[p]?.length === 1 && x.P[p][0].id && x.P[p][0].n >= n ? x.P[p][0] : null);
const debut = (x) => { const l = ['P577', 'P580', 'P571'].map((p) => an(x, p)).filter((v) => v !== null); return l.length ? Math.min(...l) : null; };
const FAUX = /gravitation|frybread|halogène/i; // attributions fausses ou discutées, repérées en relisant
const utiles = (k) => tous(k).filter((x) => propre(x.nom) && court(x.nom) && !TABOU.test(x.qui + x.nom) && !TABOU_NOM.test(x.nom) && !FAUX.test(x.nom) && !/camp de|extermination/i.test(x.qui + x.nom));
const SEUILS = { jeu: [45, 34], studio: [45, 34], série: [70, 50], manga: [45, 32], chanson: [45, 36], hymne: [60, 40], album: [45, 38], groupe: [90, 62], club: [90, 64], stade: [85, 62], plat: [50, 35], 'race de chien': [45, 35], fondateur: [110, 90], entreprise: [110, 90], personnage_fiction: [60, 40], créateur: [60, 40], lune: [70, 45], animal: [110, 88], lieu: [80, 60], île: [110, 88], découverte: [110, 75], 'ville et pays': [175, 145], 'mont et pays': [100, 72], monnaie: [250, 205], langue: [250, 205], drapeau: [260, 215], tournoi: [75, 50], maillots: [95, 72] };

// Jeux vidéo
const jeux = utiles('jeu').map((x) => Object.assign(x, { an: debut(x) })).filter((x) => x.an);
for (const x of jeux) x.defaut = `jeu vidéo de ${x.an}`;
const studios = [...new Set(jeux.map((x) => seul(x, 'P178', 12)).filter(Boolean).map((v) => libre(v, 'studio de jeux vidéo')))];
for (const x of jeux) {
  const s0 = seul(x, 'P178', 12), genre = x.P.P136?.find((v) => propre(v.nom) && v.nom.length > 5), heros = (x.P.P674 ?? []).filter((v) => propre(v.nom) && !trahit(v.nom, x.nom)).slice(0, 2), ed = x.P.P123?.find((v) => propre(v.nom)), p0 = seul(x, 'P495');
  if (s0) sur('studio', 7, `Quel studio a développé le jeu « ${x.nom} », sorti en ${x.an} ?`, x, libre(s0), hasard(libre(s0), studios, (y) => Math.abs(y.n - s0.n) * 0.3));
  const e = heros.length > 1 && `Dans quel jeu croise-t-on ${liste(heros.map((v) => v.nom))} ?`; // le genre, le pays et l'année n'amusent personne
  if (e && !trahit(e, x.nom)) ajouter(e, x, hasard(x, jeux, (y) => Math.abs(y.an - x.an) * 2 + ((y.P.P136 ?? []).some((v) => v.id === genre?.id) ? 0 : 6), 14, (y) => (y.P.P178 ?? []).some((v) => (x.P.P178 ?? []).some((w) => w.id === v.id)) || (y.P.P674 ?? []).some((v) => heros.some((w) => w.id === v.id))), 'jeu');
}
// Séries
const series = utiles('serie').map((x) => Object.assign(x, { an: debut(x) })).filter((x) => x.an && (/s[ée]rie|sitcom|feuilleton|anim|t[ée]l[ée]|dessin/i.test(x.qui) || !x.qui));
for (const x of series) x.defaut = `série de ${x.an}`;
for (const x of series) {
  const joue = (x.P.P161 ?? []).filter((v) => propre(v.nom) && ['cinema', 'musique', undefined].includes(cherche(v.id)?.g) && !trahit(v.nom, x.nom)), cre = x.P.P170?.[0], ch = x.P.P449?.length === 1 && x.P.P449[0], p0 = seul(x, 'P495'), lieu = x.P.P840?.find((v) => /^\p{Lu}/u.test(v.nom) && v.n < 400);
  const e = joue.length > 3 && `Quelle série réunit ${joue[0].nom} et ${joue[1].nom} ?`;
  if (e && !trahit(e, x.nom)) ajouter(e, x, hasard(x, series, (y) => Math.abs(y.an - x.an) * 2 + (y.P.P495?.[0]?.id === x.P.P495?.[0]?.id ? 0 : 12), 14, (y) => joue.slice(0, 2).some((v) => (y.P.P161 ?? []).some((w) => w.id === v.id)) || (cre && (y.P.P170 ?? []).some((v) => v.id === cre.id))), 'série');
}
// Mangas
const mangas = utiles('manga').filter((x) => /manga/i.test(x.qui)), auteursManga = [...new Set(mangas.map((x) => seul(x, 'P50')).filter(Boolean).map((v) => libre(v, 'auteur de mangas')))];
for (const x of mangas) { const v = seul(x, 'P50'); if (v) sur('manga', 3, `Qui a créé le manga « ${x.nom} » ?`, x, libre(v), hasard(libre(v), auteursManga, () => 0, 40)); }
// Chansons, albums, hymnes, groupes
const CHANTE = (k, q) => { const l = utiles(k).filter((x) => seul(x, 'P175', 25) && !/hymne|noël/i.test(x.qui) && an(x, 'P577') > 1900), voix = [...new Set(l.map((x) => libre(x.P.P175[0], 'artiste')))].filter((x) => !TABOU.test(x.qui));
  for (const x of l) { x.an = an(x, 'P577'); x.defaut = `${k} de ${x.an}`; const v = libre(x.P.P175[0]), groupe = (y) => !y.P?.P21; sur(k, 4, q(x), x, v, hasard(v, voix.filter((y) => groupe(y) === groupe(v) && y.f === v.f), (y) => Math.abs((y.ne ?? 1970) - (v.ne ?? 1970)) + Math.abs(y.n - v.n) * 0.1)); } };
CHANTE('chanson', (x) => `Qui a sorti la chanson « ${x.nom} » en ${x.an} ?`); CHANTE('album', (x) => `Qui a sorti l’album « ${x.nom} » en ${x.an} ?`);
const nomme = (t, p) => new RegExp(`(^|[^\\p{L}])${p.nom.replace(/[^\p{L} -]/gu, '.')}($|[^\\p{L}-])`, 'u').test(t);
const paysProches = (p, l = pays) => hasard(p, l, (y) => (cont(y) === cont(p) ? 0 : 60) + Math.abs(y.n - p.n) * 0.1, 14);
for (const x of tous('chanson').filter((o) => /^hymne national/.test(o.qui) && propre(o.nom))) { const p = pays.filter((y) => nomme(x.qui, y)); if (p.length === 1) sur('hymne', 5, `De quel pays « ${x.nom} » est-il l’hymne national ?`, x, p[0], paysProches(p[0])); }
const groupes = utiles('groupe').map((x) => Object.assign(x, { an: an(x, 'P571') })).filter((x) => x.an > 1900 && /group|duo|trio|boys|girl/i.test(x.qui));
for (const x of groupes) {
  const m = (x.P.P527 ?? []).filter((v) => propre(v.nom) && !trahit(v.nom, x.nom)), o = (oeuvres.get(x.id) ?? []).filter((v) => /chanté|album/.test(v.verbe) && !trahit(v.nom, x.nom)).sort((p, q) => q.n - p.n), ou = x.P.P740?.length === 1 && x.P.P740[0], p0 = seul(x, 'P495'), genre = x.P.P136?.find((v) => propre(v.nom));
  const e = m.length > 1 && `Dans quel groupe trouve-t-on ${m[0].nom} et ${m[1].nom} ?`;
  if (e && !trahit(e, x.nom)) ajouter(e, x, hasard(x, groupes, (y) => Math.abs(y.an - x.an) + (y.P.P495?.[0]?.id === x.P.P495?.[0]?.id ? 0 : 10), 14, (y) => (y.P.P527 ?? []).some((v) => m.some((w) => w.id === v.id))), 'groupe');
}
// Clubs, stades, grandes compétitions
const clubs = utiles('club').filter((x) => x.P.P17?.length === 1 && /football/i.test(x.qui)).map((x) => Object.assign(x, { an: an(x, 'P571') })), nbStade = {};
for (const x of clubs) for (const v of x.P.P115 ?? []) nbStade[v.id] = (nbStade[v.id] ?? 0) + 1;
for (const x of clubs) {
  const st = seul(x, 'P115'), surnom = (x.P.P1449 ?? []).find((v) => propre(v.nom) && v.nom.length > 4), autres = () => hasard(x, clubs, (y) => (y.P.P17[0].id === x.P.P17[0].id ? 0 : 30) + Math.abs(y.n - x.n) * 0.1);
  if (st && nbStade[st.id] === 1) { const e = `Quel club de football joue à domicile ici : ${st.nom} ?`; if (!trahit(e, x.nom)) ajouter(e, x, autres(), 'stade'); }
  if (surnom && !trahit(surnom.nom, x.nom) && !/^(The |Les |Los |I )?(Blues|Reds|Whites|Rouges|Bleus|Blancs|Tricolor|Albion)$/i.test(surnom.nom)) ajouter(`Quel club de football surnomme-t-on « ${surnom.nom} » ?`, x, autres(), 'club');
}
for (const x of tous('tournoi')) {
  const g1 = seul(x, 'P1346'), foot = /^équipe (d'|de |du |des )(.+?) de football$/.exec(g1?.nom ?? '');
  if (foot && /^Coupe du monde de football \d{4}$/.test(x.nom)) { const p = pays.find((y) => y.nom === foot[2]); if (p && +x.nom.slice(-4) < 2027) sur('tournoi', 6, `Quel pays a gagné la ${x.nom.replace('football ', 'football en ')} ?`, x, p, melanger(['Brésil', 'Argentine', 'Allemagne', 'France', 'Italie', 'Espagne', 'Uruguay'].map((n) => pays.find((y) => y.nom === n)).filter((y) => y && y !== p)).slice(0, 3)); }
  const c = g1 && clubs.find((y) => y.id === g1.id);
  if (c && /^(Ligue des champions|Coupe des clubs champions)/.test(x.nom) && court(x.nom)) sur('tournoi', 6, `Quel club a gagné cette édition : ${x.nom} ?`, x, c, hasard(c, clubs.filter((y) => y.n > 80), (y) => Math.abs(y.n - c.n), 10));
}
// Cuisine, chiens, entreprises
const dansPays = (v) => v && lesPays.get(v.id);
// L'origine d'un plat se dispute souvent : on ne garde que ceux dont la description confirme le pays, et lui seul.
const RACINES = { Turquie: 'turc|turque', 'États-Unis': 'américain|états-unis', 'Royaume-Uni': 'britann|anglais|écoss|gallois|anglet', Grèce: 'grec', Allemagne: 'alleman|allemagne|bavar', 'Pays-Bas': 'néerland|holland', Espagne: 'espagn|catalan', 'Corée du Sud': 'corée|coréen', Vietnam: 'vietnam|viêt', Suisse: 'suisse', Japon: 'japon', Chine: 'chin(e|ois)', Inde: 'inde|indien' };
const cite = (qui, p) => new RegExp(`(^|[^\\p{L}])(${RACINES[p.nom] ?? nu(p.nom).slice(0, 5)})`, 'iu').test(RACINES[p.nom] ? qui : nu(qui));
const confirme = (x, p) => cite(qui1(x), p) && pays.filter((y) => y !== p && y.n > 200 && !/^(Guin|Nig|Cor|Dom|Rép|Mal|Sou)/.test(y.nom) && cite(qui1(x), y)).length === 0;
for (const x of utiles('plat')) { const p = dansPays(seul(x, 'P495')); if (p && confirme(x, p) && !/^(vin|eau|lait|pain|thé|bière|riz)$/i.test(x.nom)) sur('plat', 5, `De quel pays vient cette spécialité : ${x.nom} ?`, x, p, paysProches(p)); }
for (const x of utiles('race')) { const p = dansPays(seul(x, 'P495')); if (p && /chien/i.test(x.qui) && !/Pyrénées/.test(x.nom)) sur('race de chien', 2, `De quel pays vient cette race de chien : ${x.nom} ?`, x, p, paysProches(p, pays.filter((y) => y.n > 230))); }
const boites = utiles('entreprise'), patrons = [...new Set(boites.flatMap((x) => (x.P.P112?.length === 1 ? [libre(x.P.P112[0], 'entrepreneur')] : [])))];
for (const x of boites) {
  const p = x.P.P112?.length === 1 && libre(x.P.P112[0]), prod = (x.P.P1056 ?? []).filter((v) => propre(v.nom) && !trahit(v.nom, x.nom)).slice(0, 2), sect = x.P.P452?.find((v) => propre(v.nom)), siege = x.P.P159?.[0], a0 = an(x, 'P571');
  if (p && p.nom.includes(' ')) sur('fondateur', 5, `Qui a fondé cette entreprise : ${x.nom} ?`, x, p, hasard(p, patrons.filter((y) => y.nom.includes(' ')), () => 0, 30));
}
// Personnages de fiction
const heros = utiles('perso').filter((x) => qui1(x).length > 8 && !/^univers/.test(x.qui)), parents = [...new Set(heros.flatMap((x) => (x.P.P170?.length === 1 && propre(x.P.P170[0].nom) ? [libre(x.P.P170[0], 'auteur')] : [])))].filter((y) => !heros.includes(y) && !/personnage/.test(y.qui));
for (const x of heros) {
  const c = x.P.P170 ?? [], a1 = (x.P.P175 ?? []).filter((v) => propre(v.nom) && v.n > 25), o = (x.P.P1441 ?? []).filter((v) => propre(v.nom) && v.n < 200 && !trahit(v.nom, x.nom)).filter((v, i, l) => l.findIndex((w) => w.nom === v.nom) === i), d = `Qui je suis : ${qui1(x)}.`;
  if (c.length === 1 && parents.includes(libre(c[0]))) sur('créateur', 4, `Qui a créé ce personnage : ${x.nom} ?`, x, libre(c[0]), hasard(libre(c[0]), parents, (y) => Math.abs((y.ne ?? 1930) - (libre(c[0]).ne ?? 1930)), 14));
  const L = [c.length && c.length < 3 && `Mon créateur : ${liste(c.map((v) => v.nom))}.`.replace('Mon créateur', c.length > 1 ? 'Mes créateurs' : 'Mon créateur'), a1.length && `${a1.length > 1 ? 'Ils m’ont prêté leur visage ou leur voix' : 'Mon visage ou ma voix'} : ${liste(a1.slice(0, 2).map((v) => v.nom))}.`, o.length && `On me croise ici : « ${o[0].nom} ».`, o.length > 1 && `Et aussi là : « ${o[1].nom} ».`, d.length < 130 && d].filter((v) => v && !trahit(v, x.nom));
  if (L.length >= 4 && L.at(-1) === d) ajouter([...L.slice(0, 3), d], x, hasard(x, heros.filter((y) => y.P.P21?.[0]?.id === x.P.P21?.[0]?.id), (y) => ((y.P.P170 ?? []).some((v) => c.some((w) => w.id === v.id)) ? 0 : 10) + (commun(x, y) ? 0 : 8), 14, (y) => (y.P.P175 ?? []).some((v) => a1.slice(0, 2).some((w) => w.id === v.id))), 'personnage_fiction');
}
// Lunes et animaux
const planetes = [...new Set(tous('lune').map((x) => seul(x, 'P397')).filter((v) => v && v.nom !== 'Soleil').map((v) => libre(v, 'planète')))].filter((x) => /^(Terre|Mars|Jupiter|Saturne|Uranus|Neptune|Pluton)$/.test(x.nom));
for (const x of tous('lune')) { const v = seul(x, 'P397'), p = v && planetes.find((y) => y.id === v.id); if (p && /satellite/i.test(x.qui)) { sur('lune', 2, `Autour de quel astre tourne cette lune : ${x.nom} ?`, x, p, melanger(planetes.filter((y) => y !== p)).slice(0, 3)); } }
const VIVANTS = [['mammifère', /mammif|félin|canid|primat|singe|cervid|bovid|antilop|rongeur|cétacé|baleine|dauphin|ours|marsup|phoque|chauve/i], ['oiseau', /oiseau|passereau|rapace|manchot|canard/i], ['poisson', /poisson|requin|raie/i], ['reptile', /reptil|serpent|lézard|tortue|crocod|amphib|grenouille|crapaud/i], ['insecte', /insect|papillon|araign|coléopt|scarab|abeille/i], ['plante', /plante|arbre|fleur|arbuste|herbe|conifère|palmier|légum|fruit/i]];
const betes = utiles('animal').map((x) => Object.assign(x, { nom: Maj(x.nom), latin: x.P.P225?.length === 1 && x.P.P225[0].nom, r: VIVANTS.find(([, re]) => re.test(x.qui))?.[0] })).filter((x) => x.latin && x.r && x.latin.includes(' ') && nu(x.latin) !== nu(x.nom));
for (const x of betes) ajouter(`Quel${x.r === 'plante' ? 'le plante' : ` ${x.r}`} porte ce nom scientifique : ${x.latin} ?`, x, hasard(x, betes.filter((y) => y.r === x.r), (y) => Math.abs(y.n - x.n), 24, (y) => y.latin === x.latin || trahit(x.latin, y.nom) || y.latin.split(' ')[0] === x.latin.split(' ')[0]), 'animal');
// Où est-ce ?
const ou = (k, type, enonce, filtre = () => true) => { const vus = new Set(); for (const x of utiles(k)) { const p = dansPays(seul(x, 'P17')); if (!p || !filtre(x) || vus.has(x.id) || nomme(x.nom, p)) continue; vus.add(x.id); sur(type, 1, enonce(x), x, p, paysProches(p)); } };
const capitales = new Set(pays.flatMap((p) => p.P.P36.map((v) => v.id)));
ou('monument', 'lieu', (x) => `Dans quel pays se trouve ce lieu : ${x.nom} ?`, (x) => qui1(x) && !/détruit|disparu|en projet/i.test(x.qui));
ou('ile', 'île', (x) => `À quel pays appartient cette île : ${x.nom} ?`);
ou('ville', 'ville et pays', (x) => `Dans quel pays se trouve cette ville : ${x.nom} ?`, (x) => !capitales.has(x.id));
ou('montagne', 'mont et pays', (x) => `Dans quel pays se dresse ce sommet : ${x.nom} ?`);
// Monnaies, langues, écritures, drapeaux
const parPays = (p, type, enonce, quoi) => { const l = pays.map((x) => [x, seul(x, p)]).filter(([, v]) => v && propre(v.nom)), rep = [...new Set(l.map(([, v]) => libre(v, quoi)))]; for (const [x, v] of l) if (v.nom !== 'euro' && !/^(anglais|français|espagnol|portugais|arabe)$/.test(v.nom)) sur(type, type === 'monnaie' ? 5 : 1, enonce(x), x, libre(v), hasard(libre(v), rep, () => 0, 60, (y) => trahit(y.nom, x.nom) || x.P[p].some((w) => w.id === y.id))); };
parPays('P38', 'monnaie', (x) => `Quelle est la monnaie de ce pays : ${x.nom} ?`, 'monnaie'); parPays('P37', 'langue', (x) => `Quelle est la langue officielle de ce pays : ${x.nom} ?`, 'langue officielle');
const noms = new Intl.DisplayNames(['fr'], { type: 'region' }), codes = new Map(); for (let i = 65; i < 91; i++) for (let j = 65; j < 91; j++) { const k = String.fromCharCode(i, j), nm = noms.of(k); if (nm !== k) codes.set(nu(nm).replace(/[^a-z]/g, ''), k); }
for (const [n, k] of Object.entries({ micronesie: 'FM', republiqueducongo: 'CG', republiquedemocratiqueducongo: 'CD', birmanie: 'MM', kirghizistan: 'KG', palestine: 'PS', vatican: 'VA' })) codes.set(n, k);
const JUMEAUX = ['Tchad Roumanie Moldavie Andorre', 'Indonésie Monaco Pologne', 'Irlande|Côte d\'Ivoire', 'Pays-Bas Luxembourg', 'Nouvelle-Zélande Australie', 'Mali Guinée Sénégal', 'Norvège Islande', 'Slovénie Slovaquie Russie Serbie', 'Équateur Colombie Venezuela', 'Qatar Bahreïn', 'Inde Niger', 'Honduras Salvador Nicaragua Guatemala'].map((l) => l.split(l.includes('|') ? '|' : ' '));
for (const x of pays) { const k = codes.get(nu(x.nom).replace(/[^a-z]/g, '')); if (!k) { console.log('sans drapeau', x.nom); continue; }
  ajouter([...k].map((l) => String.fromCodePoint(127397 + l.charCodeAt(0))).join(''), x, hasard(x, pays, (y) => (cont(y) === cont(x) ? 0 : 40) + Math.abs(y.n - x.n) * 0.05, 14, (y) => JUMEAUX.some((g1) => g1.some((n) => x.nom.includes(n)) && g1.some((n) => y.nom.includes(n)))), 'drapeau'); }
// Inventions et découvertes
const CIEL = /astéroïde|nébuleuse|amas|galaxie|satellite|comète|étoile|lune|objet|élément chimique|île|archipel/i, decouvreurs = [...new Set(tous('invention').flatMap((x) => (x.P.P61?.length === 1 ? [cherche(x.P.P61[0].id)] : [])))].filter((x) => x?.ne && ['science', 'autre', 'explo', 'philo'].includes(x.g));
for (const x of utiles('invention')) { const c = x.P.P61?.length === 1 && cherche(x.P.P61[0].id), a0 = seul(x, 'P575') === null && x.P.P575?.length === 1 ? annee(x.P.P575[0]) : null; if (!c?.ne || !c.g || CIEL.test(x.qui) || !qui1(x) || (a0 && a0 < c.ne + 12)) continue; sur('découverte', 2, `Qui a inventé ou découvert ceci : ${x.nom}${a0 > 1000 ? ` (${a0})` : ''} ?`, x, c, hasard(c, decouvreurs, (y) => Math.abs(y.ne - c.ne), 16)); }
const NOMS_THEMES = ['Histoire', 'Géographie', 'Sciences', 'Arts et lettres', 'Cinéma et musique', 'Monde et société', 'Sport', 'Jeux vidéo'];

/* ---- Quatre paliers, mélangés sans regrouper les genres ---- */
const seuils = (type) => ({ personnage: [115, 82], film: [70, 50], réalisateur: [70, 50], auteur: [60, 38], compositeur: [60, 40], peintre: [45, 30], capitale: [250, 200], pays: [0, 0], ville: [190, 150], symbole: [140, 100], élément: [170, 120], fleuve: [120, 85], montagne: [110, 75], bataille: [70, 50], mythologie: [90, 60], ...SEUILS }[type]);
const compte = {}; for (const q of questions) { const k = JSON.stringify(q.q[0]); compte[k] = (compte[k] ?? 0) + 1; }
for (let i = questions.length - 1; i >= 0; i--) if (compte[JSON.stringify(questions[i].q[0])] > 1) questions.splice(i, 1); // même énoncé, deux réponses : ambigu
const VUES = fs.existsSync(path.join(dossier, 'vues.json')) ? lire('vues.json') : {};
const vuesDe = (q) => VUES[q.sujets[0]] ?? 0;
// Les genres les plus secs sont rares : au-delà du plafond, on ne garde que les sujets les plus connus
const PLAFONDS = { maillots: 260, studio: 40, stade: 30, tournoi: 30, animal: 24, symbole: 16, élément: 14, 'ville et pays': 110, lune: 12, monnaie: 14, langue: 6, ville: 110, capitale: 130, réalisateur: 350, auteur: 600, fleuve: 40, 'créateur': 150, 'race de chien': 45, bataille: 50 };
const SECS = new Set(['studio', 'stade', 'animal', 'symbole', 'élément', 'lune', 'monnaie', 'langue', 'tournoi', 'bataille']); // passent après toutes les autres
for (const [type, max] of Object.entries(PLAFONDS)) { const garde = new Set(questions.filter((q) => q.type === type).sort((a, b) => vuesDe(b) - vuesDe(a) || b.n - a.n).slice(0, max)); for (let i = questions.length - 1; i >= 0; i--) if (questions[i].type === type && !garde.has(questions[i])) questions.splice(i, 1); }
// Palier 0, « facile » : dans chaque thème, les sujets les plus lus sur le Wikipédia français (outils/notoriete.mjs), sans qu'un genre prenne toute la place
for (const q of questions) { const [a, b] = q.sujets.map((i) => VUES[i] ?? 0); q.vues = b === undefined ? a : Math.min(a, b * 3); }
// Certains genres restent durs même sur un sujet connu (studio d'un jeu, nom scientifique) : jamais en facile
const PAR_THEME = 280, PAR_GENRE = 120, ASSEZ_LU = { maillots: 15000, personnage: 8000, film: 8000, réalisateur: 8000, auteur: 2500, série: 6000, stade: 25000, club: 9000, tournoi: 3000, studio: Infinity, jeu: 1000, animal: Infinity, symbole: 4000, élément: 4000, lune: 4000, découverte: 2500, bataille: 4500, hymne: 2500, fondateur: 5000, entreprise: 5000, monnaie: 4000, peintre: 3500, manga: 3500, 'race de chien': 6000, lieu: 4000, île: 5000 };
NOMS_THEMES.forEach((_, t) => { const c = {}; let k = 0; for (const q of questions.filter((x) => x.theme === t && x.vues >= (ASSEZ_LU[x.type] ?? 1500)).sort((a, b) => b.vues - a.vues)) { if (k >= PAR_THEME) break; if ((c[q.type] = (c[q.type] ?? 0) + 1) > PAR_GENRE) continue; q.facile = true; k++; } });
const files = NOMS_THEMES.map(() => [[], [], [], []]);
for (const q of questions) { const [h, m] = seuils(q.type); const p = q.type === 'studio' || q.type === 'animal' ? (q.n >= h ? 2 : 3) : q.n >= h ? 1 : q.n >= m ? 2 : 3, peuLu = q.sujets[0] in VUES && VUES[q.sujets[0]] < (q.type === 'personnage' ? 1200 : 300); files[q.theme][q.facile ? 0 : Math.min(3, p + peuLu)].push(q); } // connu ailleurs, peu lu en France : un cran plus dur
fs.writeFileSync(path.join(dossier, 'sujets.json'), JSON.stringify([...new Set([0, 1].flatMap((k) => [7, 6, 2, 5, 1, 0, 3, 4].flatMap((th) => questions.flatMap((q) => (q.theme === th && q.n >= seuils(q.type)[k] ? q.sujets : [])))))])); // pour outils/notoriete.mjs
// Chaque palier garde de quoi jouer longtemps : au besoin, on y monte les questions les plus connues du palier suivant
for (const f of files) for (const [p, but] of [[2, 270], [1, 150]]) { const poids = (q) => q.n / (seuils(q.type)[1] || 1) + Math.min(1, (VUES[q.sujets[0]] ?? 0) / 5000); f[p + 1].sort((a, b) => poids(b) - poids(a)); while (f[p].length < but && f[p + 1].length > 110) f[p].push(f[p + 1].shift()); }
/** Les genres rares sont répartis tôt dans la file, pour que les films et les portraits ne prennent pas toute la place. */
const etaler = (l) => { const par = {}; for (const q of melanger(l)) (par[q.type] ??= []).push(q); return Object.values(par).flatMap((g1) => g1.map((q, i) => [(i + alea()) / g1.length ** 0.55, q])).sort((p, q) => p[0] - q[0]).map((p) => p[1]); };
// Les questions écrites à la main passent devant : deux pour une question fabriquée, jusqu'à épuisement
const texte = (e) => (Array.isArray(e) ? e.map((t) => t.replace(/([^.])\.\.$/, '$1.')) : e), ligneFiche = (id, nom, qui) => fiches.push([id, nom, qui]) - 1;
const PALIER = new Map(NOMS_THEMES.flatMap((_, t) => { let k = 0; return ECRITES.filter((q) => q.theme === t).map((q) => [q, q.niveau < 3 ? q.niveau - 1 : k++ % 5 < 3 ? 2 : 3]); })); // les plus dures se partagent les deux derniers paliers
const ecrites = (t, p) => melanger(ECRITES.filter((q) => q.theme === t && PALIER.get(q) === p)).sort((a, b) => b.lot - a.lot).map((q) => [q.enonce, ligneFiche(`w:${q.article}`, q.bonne, q.plus), q.fausses.map((f) => ligneFiche('w:', f, '–'))]);
const themes = files.map((f, t) => f.map((l, p) => { const main = ecrites(t, p), auto = [...etaler(l.filter((q) => !SECS.has(q.type))), ...etaler(l.filter((q) => SECS.has(q.type)))].map((q) => [texte(q.q[0]), ...q.q.slice(1)]), tout = []; while (main.length) { tout.push(...main.splice(0, 2)); if (auto.length) tout.push(auto.shift()); } return [...tout, ...auto]; }));
// On n'emporte que les fiches qui servent
const place = new Map(), utilesF = [], num = (i) => { if (!place.has(i)) { place.set(i, utilesF.length); utilesF.push(fiches[i]); } return place.get(i); };
for (const q of themes.flat(2)) { q[1] = num(q[1]); q[2] = q[2].map(num); if (q[3] !== undefined) q[3] = num(q[3]); }
for (const [i, k] of place) if (!utilesF[k][2]) utilesF[k] = [...fiches[i].slice(0, 2), '–']; // une mauvaise réponse n'a pas besoin de description
fs.writeFileSync(sortie, JSON.stringify({ v: 5, fiches: utilesF, themes }));
if (process.argv[3] === 'faciles') files.forEach((f, i) => { console.log(NOMS_THEMES[i]); const l = [...f[0]].sort((a, b) => a.vues - b.vues); for (const q of [...l.slice(0, 7), ...melanger(l).slice(0, 7)]) console.log(`  ${q.vues} [${q.type}] ${[].concat(q.q[0]).join(' / ').slice(0, 170)} → ${fiches[q.q[1]][1]} | ${q.q[2].map((k) => fiches[k][1]).join(', ')}`); });
const c = {}; for (const q of questions) c[q.type] = (c[q.type] ?? 0) + 1;
console.log(questions.length + ECRITES.length, 'questions, dont', ECRITES.length, 'écrites à la main', c, utilesF.length, 'fiches', Math.round(fs.statSync(sortie).size / 1024) + ' Ko');
themes.forEach((f, i) => console.log(NOMS_THEMES[i], f.map((l) => l.length).join(' / ')));
if (+process.argv[3]) { const [n, type] = [+process.argv[3], process.argv[4]]; for (const q of melanger(questions.filter((x) => !type || type.split(',').includes(x.type))).slice(0, n)) console.log(`[${q.type} ${q.n}] ${[].concat(q.q[0]).join(' / ')}  → ${fiches[q.q[1]][1]} (${fiches[q.q[1]][2]}) | ${q.q[2].map((i) => fiches[i][1]).join(', ')}${q.q[3] !== undefined ? ` {${fiches[q.q[3]][1]} : ${fiches[q.q[3]][2]}}` : ''}`); }
