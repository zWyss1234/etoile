// Garde le jeu sur l'appareil. Changer VERSION à chaque mise à jour des fichiers.
const VERSION = 'etoile-5';
const FICHIERS = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/app.js', 'js/memoire.js', 'js/partie.js', 'js/stockage.js', 'js/ciel.js', 'js/sons.js', 'data/questions.js',
  'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', (e) => e.waitUntil(
  caches.open(VERSION).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('etoile-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
