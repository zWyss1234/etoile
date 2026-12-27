// Fabrique data/banque.json (mode Hard) à partir de faits Wikidata (CC0) déjà téléchargés.
// Usage : node outils/banque.mjs <dossier des faits> ; voir outils/banque-faits.mjs pour les télécharger.
import fs from 'node:fs';
import path from 'node:path';
const dossier = process.argv[2], sortie = new URL('../data/banque.json', import.meta.url);
const lire = (f) => JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8'));
let g = 20261227; const alea = () => ((g = (g * 1103515245 + 12345) % 2147483648) / 2147483648);
const melanger = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

/* ---- Lecture : x = { id, nom, qui, n, P: { P19: [{ id, nom, n }] } } ---- */
const M = {}, parId = new Map();
for (const f of fs.readdirSync(dossier)) {
  const m = f.match(/^(\w+)-(\d+)-a\.json$/); if (!m) continue;
  M[m[1]] ??= new Map();
  for (const r of lire(f)) if (!M[m[1]].has(r.x)) { const x = { id: r.x, nom: r.l, qui: (r.d ?? '').replace(/\s+/g, ' ').trim(), n: +r.n, P: {} }; M[m[1]].set(r.x, x); parId.set(r.x, x); }
  const b = f.replace('-a.', '-b.'); if (!fs.existsSync(path.join(dossier, b))) continue;
  for (const r of lire(b)) { const x = M[m[1]].get(r.x); if (!x) continue; const p = r.p.split('/').pop(); (x.P[p] ??= []).push({ id: /^Q\d+$/.test(r.v) ? r.v : null, nom: /^Q\d+$/.test(r.v) ? r.l ?? null : r.v, n: +(r.n ?? 0) }); }
}
for (const x of parId.values()) for (const p in x.P) { const vus = new Set(); x.P[p] = x.P[p].filter((v) => v.nom && !/^(Q\d+|http|t\d+$)/.test(v.nom) && !vus.has(v.id ?? v.nom) && vus.add(v.id ?? v.nom)).sort((a, b) => b.n - a.n); }
const tous = (k) => [...(M[k]?.values() ?? [])];

/* ---- Français ---- */
const nu = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const VIDES = new Set('dans avec pour comte prince saint sainte grand grande king queen the premier deuxieme bataille guerre mont lac ile iles republique royaume film ville'.split(' '));
const mots = (t) => nu(t).split(/[^a-z0-9]+/).filter((m) => m.length >= 4 && !VIDES.has(m));
/** L'indice trahit-il la réponse ? On compare le début des mots : « Suède » et « suédois ». */
const trahit = (indice, nom) => { const a = mots(indice), b = mots(nom); return b.some((m) => a.some((k) => k.slice(0, 5) === m.slice(0, 5) || (m.length === 4 && k.startsWith(m)))) || (nom.length >= 3 && new RegExp(`(^|[^a-z])${nu(nom).replace(/[^a-z0-9 ]/g, '.')}([^a-z]|$)`).test(nu(indice))); };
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
const fiche = (x) => { if (!rang.has(x.id)) { rang.set(x.id, fiches.length); fiches.push([x.id, x.nom, qui1(x) || x.defaut || '']); } return rang.get(x.id); };
const ajouter = (enonce, x, fausses, type, n = x.n) => {
  if (fausses.length !== 3 || [x, ...fausses].some((f) => f.nom.length > 46) || (Array.isArray(enonce) && new Set(enonce).size !== 4) || new Set([x.nom, ...fausses.map((f) => f.nom)]).size !== 4 || !(qui1(x) || x.defaut)) return;
  questions.push({ n, type, q: [enonce, fiche(x), fausses.map(fiche)] });
};
/** Trois pièges : les plus proches selon une distance, avec un peu de hasard. */
const pieges = (x, l, distance, interdit = () => false, large = 14) => melanger(l.filter((y) => y !== x && y.nom !== x.nom && !trahit(y.nom, x.nom) && !interdit(y)).map((y) => [distance(y), y]).sort((p, q) => p[0] - q[0]).slice(0, large).map((p) => p[1])).slice(0, 3);

/* ---- Œuvres rattachées à leurs auteurs ---- */
const oeuvres = new Map(); // personne → [{ id, titre, n, verbe }]
const rattacher = (k, p, verbe) => { for (const o of tous(k)) for (const c of (o.P[p] ?? []).slice(0, p === 'P161' ? 4 : 3)) if (c.id) { if (!oeuvres.has(c.id)) oeuvres.set(c.id, []); oeuvres.get(c.id).push({ id: o.id, nom: o.nom, n: o.n, verbe, an: annee(o.P.P577?.[0]) }); } };
rattacher('film', 'P57', 'J’ai réalisé'); rattacher('film', 'P161', 'J’ai joué dans'); rattacher('film', 'P86', 'J’ai composé la musique de');
rattacher('oeuvre', 'P50', 'J’ai écrit'); rattacher('oeuvre', 'P86', 'J’ai composé'); rattacher('tableau', 'P170', 'J’ai peint');

/* ---- Personnages ---- */
const GROUPES = [['foot', /footballeu/], ['sport', /joueu|athl|marathon|sauteu|catcheu|karaté|judoka|arbitre|entraîneu|champion|nageu|coureu|pilote|cyclis|boxeu|gymnas|tennis|basket|patineu|sprint|échecs/], ['peintre', /peintre|sculpt|architect|graveur|dessinat|photograph/], ['musique', /composit|chant|musicien|rappeu|guitarist|pianist|chef d'orchestre|violon|DJ/], ['cinema', /act(eur|rice)|réalisat|cinéast|humoriste|mannequin|animat/], ['science', /physic|chimis|neurolog|savant|virolog|paléontolog|anthropolog|zoolog|géolog|médec|chirurg|chercheu|mathém|biolog|astrono|naturalis|médecin|ingénieu|inventeu|informatic|généticien|botanis|psych|économis|géograph|historien|cosmonaute|astronaute|scientif/], ['philo', /philosoph|théolog|penseu/], ['lettres', /écrivain|poète|poétesse|roman|dramaturg|journalis|autrice|auteur|conteu/], ['religion', /pape|saint|prophèt|apôtre|évêque|relig|moine|martyr|patriarch/], ['roi', /roi\b|reine|empereur|impératrice|sultan|tsar|pharaon|prince|duc\b|duchesse|souverain|monarque|calife|khan|dynast/], ['pouvoir', /politi|présid|dirigeant|pasteur|syndical|gouverneu|sénateur|juge|résistant|activiste|ministre|général|militaire|homme d'État|femme d'État|révolution|diplomat|avocat|chanceli|militant/], ['explo', /explorat|navigat|conquist|aviat/]];
const gens = tous('humain').filter((x) => propre(x.nom) && qui1(x).length > 5 && !TABOU.test(x.qui) && !TABOU_NOM.test(x.nom) && x.P.P21?.length === 1);
for (const x of gens) { x.g = GROUPES.find(([, r]) => r.test(x.qui))?.[0] ?? 'autre'; x.f = /féminin/.test(x.P.P21[0].nom); x.ne = annee(x.P.P569?.[0]); }
const cle = (x) => (x.cle ??= new Set(mots(qui1(x)).map((m) => m.slice(0, 7))));
const commun = (x, y) => [...cle(x)].some((m) => cle(y).has(m));
const PRIX = [[/^prix Nobel/, 'J’ai reçu le '], [/^Oscar (d|du|de la)/, 'J’ai reçu l’'], [/^(prix (Goncourt|Pulitzer|Turing|Abel|Médicis|Renaudot|Femina|Cervantes|Pritzker))|^prix d'interprétation/, 'J’ai reçu le '], [/^médaille Fields/, 'J’ai reçu la '], [/^Ballon d'or/, 'J’ai gagné le '], [/^César (d|du|de la)/, 'J’ai reçu le '], [/^Palme d'or/, 'J’ai reçu la ']];
const MASC = { 'écrivain': 'écrivaine', 'auteur': 'autrice', 'compositeur': 'compositrice' };
const k0 = (o) => o.an !== null;
const EXCLUS_OEUVRE = /^(liste|discographie|bibliographie)/i;
for (const x of gens) {
  const e = x.f ? 'e' : '', ne = unique(x, 'P569'), mort = unique(x, 'P570'), pub = [];
  const ville = (p) => x.P[p]?.length === 1 && /^[A-ZÉÎÀ]/.test(x.P[p][0].nom) && !/^(Maison|Château|Palais|Hôpital|Domaine|Prison|Fort|Bithynie|Comté|District|Province|Arrondissement|Canton|Raïon|Oblast|Région|Royaume|Empire)/.test(x.P[p][0].nom) && x.P[p][0], lieu = ville('P19'), tombe = ville('P20');
  const ok = (t) => t && t.length < 135 && propre(t) && !trahit(t, x.nom);
  const debut = [lieu && ne ? `Je suis né${e} ${a(lieu.nom)} ${enAn(x, 'P569')}.` : null, ne && mort ? `J’ai vécu de ${dit(ne)} à ${dit(mort)}${/vers/.test(enAn(x, 'P569') + enAn(x, 'P570')) ? ' environ' : ''}.` : ne ? `Je suis né${e} ${enAn(x, 'P569')}.` : null].filter(ok);
  if (!debut.length) continue;
  const milieu = [], prix = (x.P.P166 ?? []).map((v) => { const r = PRIX.find(([re]) => re.test(v.nom)); return r && r[1] + v.nom + '.'; }).find(Boolean);
  if (tombe && mort) milieu.push(`Je suis mort${e} ${a(tombe.nom)} ${enAn(x, 'P570')}.`);
  const vrai = (x.P.P1477 ?? []).map((v) => v.nom).filter((t) => propre(t) && t.length < 45 && !trahit(t, x.nom))[0];
  if (vrai) milieu.push(`Mon nom de naissance est ${vrai}.`);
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
  const fin = oeuvre ? [desc, oeuvre] : [desc];
  const reste = 4 - fin.length, tete = [];
  tete.push(debut[0]);
  const dispo = m.filter((t) => !(debut[0].includes('né') && /^J’ai vécu/.test(t)));
  tete.push(...dispo.slice(0, reste - 1));
  if (tete.length < reste && debut[1] && !tete.includes(debut[1])) { // on sépare le lieu et la date pour tenir quatre indices
    tete[0] = `Je suis né${e} ${a(lieu.nom)}.`; if (!ok(tete[0])) continue; tete.splice(1, 0, debut[1]);
  }
  if (tete.length !== reste) continue;
  pub.push(...tete, ...fin);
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
    if (f.length === 3) questions.push({ n: o.n, type, q: [t, fiche(c), f.map(fiche)], });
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
for (const o of films) {
  const c = (o.P.P161 ?? []).filter((v) => propre(v.nom)), r = o.P.P57;
  if (c.length < 4 || r?.length !== 1) continue;
  const prix = (o.P.P166 ?? []).find((v) => /^(Oscar du meilleur film$|Palme d'or|Lion d'or|Ours d'or)/.test(v.nom));
  const L = [`Je suis un film sorti en ${o.an}.`, prix && !/Oscar/.test(prix.nom) ? `J’ai reçu ${/^Palme/.test(prix.nom) ? 'la' : /^Lion/.test(prix.nom) ? 'le' : 'l’'}${/^Ours/.test(prix.nom) ? '' : ' '}${prix.nom}.` : `${c[3].nom} joue dans mon histoire.`, `Au générique : ${c[0].nom} et ${c[1].nom}.`, `${r[0].nom} m’a réalisé.`];
  if (L.some((t) => trahit(t, o.nom))) continue;
  ajouter(L, o, pieges(o, films, (y) => Math.abs(y.an - o.an) * 3 + Math.abs(y.n - o.n) * 0.2, (y) => y.P.P57?.some((v) => v.id === r[0].id) || y.P.P161?.some((v) => v.id === c[0].id || v.id === c[1].id)), 'film');
}

/* ---- Pays, villes, éléments, géographie ---- */
const maj = (k) => { for (const x of tous(k)) x.nom = x.nom[0].toUpperCase() + x.nom.slice(1); }; ['element', 'montagne', 'fleuve'].forEach(maj);
const pays = tous('pays').filter((x) => x.id !== 'Q29999' && x.P.P36?.length && !/empire|union soviétique|ancien/i.test(x.qui + x.nom));
const cont = (x) => x.P.P30?.[0]?.nom;
for (const x of pays) {
  x.defaut = `pays, capitale ${x.P.P36[0].nom}`;
  const f = () => pieges(x, pays, (y) => (cont(y) === cont(x) ? 0 : 100) + Math.abs(y.n - x.n) * 0.05, () => false, 12);
  if (x.P.P36.length === 1 && !trahit(x.P.P36[0].nom, x.nom)) ajouter(`Quel pays a pour capitale ${x.P.P36[0].nom} ?`, x, f(), 'capitale');
  const pop = Math.max(0, ...(x.P.P1082 ?? []).map((v) => +v.nom));
  const L = [x.P.P610?.length === 1 && `Mon point culminant : ${x.P.P610[0].nom}.`, x.P.P38?.length === 1 && `Ma monnaie : ${x.P.P38[0].nom}.`, pop > 3e5 && `Je compte environ ${pop >= 2e6 ? `${Math.round(pop / 1e6)} millions d’habitants` : `${milliers(Math.round(pop / 1e5) * 1e5)} habitants`}.`, x.P.P37?.length && x.P.P37.length < 4 && `Langue${x.P.P37.length > 1 ? 's' : ''} officielle${x.P.P37.length > 1 ? 's' : ''} : ${liste(x.P.P37.map((v) => v.nom))}.`, x.P.P47?.length > 1 && `J’ai pour voisins : ${liste(x.P.P47.slice(0, 3).map((v) => v.nom))}.`].filter((t) => t && !trahit(t, x.nom) && t.length < 130);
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

/* ---- Trois niveaux, mélangés sans regrouper les genres ---- */
const seuils = (type) => ({ personnage: [115, 82], film: [70, 50], réalisateur: [70, 50], auteur: [60, 38], compositeur: [60, 40], peintre: [45, 30], capitale: [250, 200], pays: [0, 0], ville: [190, 150], symbole: [140, 100], élément: [170, 120], fleuve: [120, 85], montagne: [110, 75], bataille: [70, 50], mythologie: [90, 60] }[type]);
const compte = {}; for (const q of questions) { const k = JSON.stringify(q.q[0]); compte[k] = (compte[k] ?? 0) + 1; }
for (let i = questions.length - 1; i >= 0; i--) if (compte[JSON.stringify(questions[i].q[0])] > 1) questions.splice(i, 1); // même énoncé, deux réponses : ambigu
const niveaux = [[], [], []];
for (const q of questions) { const [h, m] = seuils(q.type); niveaux[q.n >= h ? 0 : q.n >= m ? 1 : 2].push(q); }
fs.writeFileSync(sortie, JSON.stringify({ v: 1, fiches, niveaux: niveaux.map((l) => melanger(l).map((q) => q.q)) }));
const c = {}; for (const q of questions) c[q.type] = (c[q.type] ?? 0) + 1;
const autres = gens.filter((x) => x.g === 'autre'); console.log('sans groupe', autres.length, melanger(autres).slice(0, 12).map(qui1).join(' ; '));
console.log(questions.length, 'questions', niveaux.map((l) => l.length), c, fiches.length, 'fiches', Math.round(fs.statSync(sortie).size / 1024) + ' Ko');
if (process.argv[3]) for (const q of melanger(questions).slice(0, +process.argv[3])) console.log(`[${q.type} ${q.n}] ${[].concat(q.q[0]).join(' / ')}  → ${fiches[q.q[1]][1]} (${fiches[q.q[1]][2]}) | ${q.q[2].map((i) => fiches[i][1]).join(', ')}`);
