// Garde le jeu sur l'appareil. Changer VERSION à chaque mise à jour des fichiers.
const VERSION = 'etoile-12';
// Les milliers de questions de Comète, gardées à part pour ne pas les retélécharger à chaque mise à jour.
// Changer ce nom, et le numéro d'ADRESSE_BANQUE dans js/app.js, si data/banque.json change.
const BANQUE = 'etoile-banque-5';
const FICHIERS = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/app.js', 'js/memoire.js', 'js/partie.js', 'js/hard.js', 'js/defi.js', 'js/dessins.js', 'js/stockage.js', 'js/ciel.js', 'js/sons.js', 'data/questions.js',
  'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', (e) => e.waitUntil(
  caches.open(VERSION).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('etoile-') && k !== VERSION && k !== BANQUE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.endsWith('/data/banque.json')) {
    e.respondWith(caches.open(BANQUE).then(async (c) => {
      const deja = await c.match(e.request); if (deja) return deja;
      const r = await fetch(e.request, { cache: 'reload' }); if (r.ok) await c.put(e.request, r.clone());
      return r;
    }));
    return;
  }
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
