# Étoile, première étape : plan

Conception validée le 27/12/2026 : coffre Obsidian, `Projets/Étoile/Étoile – Première version.md`.
Appli web sans dépendance (modules JS), progression dans localStorage, service worker pour jouer sans réseau.

| Fichier | Rôle |
|---|---|
| `js/memoire.js` | règles pures : jour (4 h), rappels 1-3-7-16-35, série, validation de l'état |
| `js/partie.js` | règles pures : choix des questions, Nuit, Ascension |
| `data/questions.js` | 240 questions, 48 énigmes, sources |
| `js/stockage.js` | lire, écrire, copier et reprendre la sauvegarde |
| `js/ciel.js` | dessin des constellations |
| `js/sons.js` | sons fabriqués sur place |
| `js/app.js` | écrans et enchaînement |

Cas à surveiller, chacun avec un test : appli fermée en pleine Nuit ; plusieurs jours sans jouer ;
horloge du téléphone reculée ; sauvegarde abîmée ; toutes les questions déjà vues.

Choix faits en construisant : l'Ascension de la Nuit s'arrête au 15e étage pour rester vers 5 minutes ;
en jeu libre elle continue. Réglage « Plus de temps » pour doubler les chronos.

Mode Hard : `js/hard.js` (règles pures), `data/banque.json` (fabriqué par `outils/banque-faits.mjs` puis `outils/banque.mjs`,
faits Wikidata CC0). La banque a son propre cache dans `sw.js` (`BANQUE`), à renommer seulement si elle change.

Version 9 (28/12/2026). Deux constellations par thème : la seconde s'ouvre quand la première est toute découverte (`chapitre` dans
`data/questions.js`, `ouvertes` dans `js/partie.js`, `chapitreDe` dans `js/ciel.js`). Mode Hard : 7 thèmes au choix, record par thème,
questions signalées écartées (liste à copier dans les réglages). `etat.jours` garde les 14 derniers jours joués pour la semaine de l'accueil.

Version 10 (28/12/2026). Le mode Hard s'appelle Comète à l'écran (le code garde les noms `hard`). Trois difficultés (`mode` 0 à 2) et quatre paliers de
questions : le palier 0, « facile », est choisi selon les lectures du Wikipédia français (`outils/notoriete.mjs`, entre deux passages de `outils/banque.mjs`).
Sport et jeux vidéo sont deux thèmes. Records par difficulté et par thème ; ceux du mode Hard passent en Difficile.

Version 11 (29/12/2026). Comète amuse au lieu de réciter : 579 questions écrites à la main (`outils/ecrites/*.txt`, une ligne chacune, format en tête de
`outils/ecrites.mjs`) passent devant les questions fabriquées, deux pour une. Les fabriquées n'ont plus d'état civil, de genre ni de pays de jeu ; les genres secs
(stades, studios, symboles…) sont rares et en fin de file. Après un ajout : `node outils/verifier-ecrites.mjs <fichier cache>`, puis `node outils/banque.mjs <faits>`.
`h.v` retient la banque jouée : quand elle change, les files repartent du début, les records restent.

Version 12 (30/12/2026). Trois jeux à l'accueil : la Nuit (blanc), Comète (jaune), le Défi (bleu glacier). Les questions de Comète et du Défi prennent la couleur de leur
thème et un grand dessin (`js/dessins.js`) ; `data-jeu` sur `body` donne la couleur des boutons. La feuille de réponse est jaune quand c'est juste, blanche sinon.
- Défi (`js/defi.js`) : dix questions écrites à la main, tirées du numéro du jour, donc identiques pour tous à banque égale. `etat.defi` et `etat.defis`.
- Revanches (`js/hard.js`) : une question ratée, en Comète ou au Défi, revient après 1, 4 puis 12 jours, avec +3 ; `h.faites` évite de reposer dans Comète celles du Défi.
- 864 questions écrites à la main. Une ligne `# Version …` dans `outils/ecrites/*.txt` ouvre un nouveau lot, qui passe devant dans Comète.
