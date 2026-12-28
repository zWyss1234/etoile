// Télécharge depuis Wikidata (CC0) les faits du mode Hard : d'abord les listes, puis les faits. Relançable sans risque.
// Usage : node outils/banque-faits.mjs <dossier de travail> ; puis node outils/banque.mjs <dossier de travail>/f
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs';
mkdirSync(process.argv[2], { recursive: true }); process.chdir(process.argv[2]);
async function sparql(q,essais=3){for(let k=0;;k++){try{const r=await fetch('https://query.wikidata.org/sparql',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/sparql-results+json','User-Agent':'quiz-builder/1.0'},body:'query='+encodeURIComponent(q),signal:AbortSignal.timeout(58000)});if(r.status===429||r.status>=500)throw Error('http '+r.status);if(!r.ok)throw Error('bad '+(await r.text()).slice(0,200));return (await r.json()).results.bindings.map(b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.value.replace('http://www.wikidata.org/entity/','')])))}catch(e){if(k>=essais-1)throw e;await new Promise(s=>setTimeout(s,4000*(k+1)))}}}
const R =(cls,a,b)=>`SELECT DISTINCT ?x ?n WHERE { ?x wikibase:sitelinks ?n. hint:Prior hint:rangeSafe true. FILTER(?n>=${a} && ?n<${b}) VALUES ?c {${cls.split(' ').map(c=>'wd:'+c).join(' ')}} ?x wdt:P31 ?c. }`;
const D=(cls,n)=>`SELECT DISTINCT ?x ?n WHERE { VALUES ?c {${cls.split(' ').map(c=>'wd:'+c).join(' ')}} ?x wdt:P31 ?c; wikibase:sitelinks ?n. FILTER(?n>=${n}) }`;
const L=[['pays',D('Q3624078',90)],['element',D('Q11344',60)],['capitale',`SELECT DISTINCT ?x ?n WHERE { ?p wdt:P31 wd:Q3624078; wdt:P36 ?x. ?x wikibase:sitelinks ?n }`],['ville',R('Q1549591 Q515 Q1637706 Q200250 Q484170 Q747074',130,400)],['tableau',R('Q3305213',30,400)],['tableau2',R('Q3305213',20,30)],['fleuve',R('Q4022 Q55659167',65,400)],['montagne',R('Q8502 Q8072',60,400)],['bataille',R('Q178561 Q188055',38,400)],['dieu',D('Q22989102 Q11688446 Q113103481 Q146083',45)],['ile',R('Q23442',75,400)],['oeuvre',R('Q7725634 Q47461344 Q8261 Q25379 Q1344 Q49084 Q25372 Q35760',45,400)],
 ['jeu',D('Q7889',28)],['serie',D('Q5398426 Q1259759 Q581714 Q63952888',35)],['manga',D('Q21198342 Q1107 Q8274',25)],['chanson',D('Q7366 Q134556 Q105543609',30)],['album',D('Q482994',35)],['groupe',D('Q215380 Q5741069 Q216337 Q641066 Q2088357',45)],
 ['club',D('Q476028 Q13393265 Q17270000 Q20639856',50)],['plat',D('Q746549 Q19861951 Q10943 Q2095 Q182940 Q28803 Q1778821',25)],['entreprise',D('Q4830453 Q891723 Q6881511',85)],['perso',D('Q15632617 Q95074 Q15773347 Q15773317 Q1114461 Q3658341 Q80447738',30)],['lune',D('Q2537 Q634 Q3504248 Q1086783',30)],
 ['animal',`SELECT DISTINCT ?x ?n WHERE { ?x wikibase:sitelinks ?n. hint:Prior hint:rangeSafe true. FILTER(?n>=75) ?x wdt:P31 wd:Q16521; wdt:P105 wd:Q7432. }`],['animal2',D('Q55983715',60)],['race',D('Q39367 Q43577',28)],
 ['monument',D('Q4989906 Q570116 Q23413 Q16560 Q33506 Q12280 Q2977 Q16970 Q12518 Q839954 Q9259 Q483110 Q35112127 Q811979',48)],['monument2',R('Q32815 Q44613 Q24354 Q483453 Q44539 Q41176 Q57821 Q44782',45,900)],['invention',`SELECT DISTINCT ?x ?n WHERE { ?x wdt:P61 ?i; wikibase:sitelinks ?n. FILTER(?n>=55) }`],
 ['langue',D('Q34770 Q1288568',75)],['instrument',D('Q110295396 Q1254773 Q34379',40)],['tournoi',`SELECT DISTINCT ?x ?n WHERE { VALUES ?s {wd:Q19317 wd:Q260858 wd:Q18756 wd:Q5389 wd:Q18123741} ?x wdt:P31|wdt:P3450 ?s; wdt:P1346 ?g; wikibase:sitelinks ?n }`]].filter(e=>!existsSync(`ids-${e[0]}.json`));
async function wIds(){let e;while(e=L.shift()){const t=Date.now();try{const r=await sparql(e[1],1);writeFileSync(`ids-${e[0]}.json`,JSON.stringify(r));console.log(e[0],r.length,Date.now()-t,'ms')}catch(x){console.log(e[0],'ECHEC',String(x).slice(0,120),Date.now()-t)}}}
await Promise.all([wIds(),wIds(),wIds()]);

mkdirSync('f',{recursive:true});
const P={humain:'P21 P569 P570 P19 P20 P106 P27 P800 P166 P69 P39 P54 P641 P1303 P26 P22 P607 P742 P1477 P119 P463 P101',
 film:'P57 P161 P577 P495 P136 P166 P840 P86 P144',oeuvre:'P50 P577 P495 P136 P840 P674 P407 P86 P571 P170',tableau:'P170 P276 P195 P571 P180 P186',
 pays:'P36 P38 P30 P47 P610 P37 P1082 P571 P2046 P206',ville:'P17 P206 P1082 P1376 P30 P571',element:'P246 P1086 P61 P575 P138',fleuve:'P403 P2043 P17 P885 P30',montagne:'P2044 P17 P4552 P30',bataille:'P585 P276 P361 P710 P17 P580 P582',dieu:'P22 P25 P26 P40 P31 P2925 P101',ile:'P17 P2046 P206 P30 P1082',
 jeu:'P178 P123 P577 P136 P179 P495 P674',serie:'P57 P170 P161 P577 P580 P495 P840 P449 P58 P136',manga:'P50 P577 P123 P136 P580 P170',chanson:'P175 P577 P86 P676 P495 P361',album:'P175 P577',groupe:'P527 P495 P571 P136 P740 P576',club:'P17 P115 P159 P571 P118 P641 P1449',
 plat:'P495 P527 P186 P2012',entreprise:'P112 P571 P159 P17 P452 P1056',perso:'P170 P1441 P1080 P21 P40 P26 P22 P175',lune:'P397 P61 P575 P31',animal:'P225 P141 P171 P183 P105',race:'P495 P17 P31',monument:'P17 P131 P84 P571 P1619 P88 P2048 P31',invention:'P61 P575 P571 P31 P50 P170',langue:'P17 P282 P2341 P31',instrument:'P495 P279 P61',tournoi:'P1346 P17 P585 P580 P31 P3450'};
const S={humain:['humain','humain2','humain3'],film:['film'],oeuvre:['roman','oeuvre'],tableau:['tableau','tableau2'],ville:['ville','capitale'],animal:['animal','animal2'],monument:['monument','monument2']};
const B=[];for(const k in P){const vus=new Set();for(const f of S[k]??[k])if(existsSync(`ids-${f}.json`))for(const o of JSON.parse(readFileSync(`ids-${f}.json`)))if(/^Q\d+$/.test(o.x))vus.add(o.x);const l=[...vus];for(let i=0;i<l.length;i+=150)B.push([k,i,l.slice(i,i+150)])}
const tot=B.length;let ok=0,ko=0;
async function w(){let e;while(e=B.shift()){const [k,i,l]=e,v=l.map(x=>'wd:'+x).join(' ');
 for(const [suf,q] of [['a',`SELECT ?x ?l ?d ?n WHERE { VALUES ?x {${v}} ?x wikibase:sitelinks ?n; rdfs:label ?l. FILTER(lang(?l)="fr") OPTIONAL{?x schema:description ?d. FILTER(lang(?d)="fr")} }`],['b',`SELECT ?x ?p ?v ?l ?n WHERE { VALUES ?x {${v}} VALUES ?p {${P[k].split(' ').map(p=>'wdt:'+p).join(' ')}} ?x ?p ?v. OPTIONAL{?v rdfs:label ?l. FILTER(lang(?l)="fr")} OPTIONAL{?v wikibase:sitelinks ?n} }`]]){
  const f=`f/${k}-${i}-${suf}.json`;if(existsSync(f))continue;try{writeFileSync(f,JSON.stringify(await sparql(q)));ok++}catch(x){ko++;console.log(f,String(x).slice(0,90))}}}}
const t=Date.now();await Promise.all([w(),w(),w(),w()]);console.log('lots',tot,'ok',ok,'ko',ko,Math.round((Date.now()-t)/1000)+'s');

// Beaucoup de noms (Eminem, Beyoncé…) ne sont pas en français mais en « toutes langues » (mul) : on les récupère à part.
import { readdirSync } from 'node:fs';
if(!existsSync('f/mul.json')){const a=new Map(),besoin=new Set(),x=new Set();
 for(const f of readdirSync('f')){const l=JSON.parse(readFileSync('f/'+f));if(f.endsWith('-a.json'))for(const r of l)a.set(r.x,1);else if(f.endsWith('-b.json'))for(const r of l){x.add(r.x);if(/^Q\d+$/.test(r.v)&&!r.l&&+(r.n??0)>0)besoin.add(r.v)}}
 for(const i of x)if(!a.has(i))besoin.add(i);
 const l=[...besoin],lots=[],mul={};for(let i=0;i<l.length;i+=400)lots.push(l.slice(i,i+400));console.log('noms à chercher',l.length);
 const m=async()=>{let q;while(q=lots.shift())for(const r of await sparql(`SELECT ?x ?l ?d ?n WHERE { VALUES ?x {${q.map(i=>'wd:'+i).join(' ')}} ?x rdfs:label ?l; wikibase:sitelinks ?n. FILTER(lang(?l)="mul") OPTIONAL{?x schema:description ?d. FILTER(lang(?d)="fr")} }`))mul[r.x]={l:r.l,d:r.d,n:+r.n}};
 await Promise.all([m(),m(),m()]);writeFileSync('f/mul.json',JSON.stringify(mul));console.log('noms trouvés',Object.keys(mul).length)}
