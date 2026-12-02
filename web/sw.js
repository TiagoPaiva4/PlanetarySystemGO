// Cache para o jogo abrir depressa no recreio, mesmo com rede fraca.
const CACHE = 'psgo-kids-v5';

const FILES = [
  './',
  './index.html',
  './professor.html',
  './sensores.html',
  './manifest.json',
  './css/kids.css',
  './data/planets.json',
  './img/icon.svg',
  './img/textures/sol.jpg',
  './img/textures/mercurio.jpg',
  './img/textures/venus.jpg',
  './img/textures/terra.jpg',
  './img/textures/marte.jpg',
  './img/textures/jupiter.jpg',
  './img/textures/saturno.jpg',
  './img/textures/urano.jpg',
  './img/textures/neptuno.jpg',
  './js/main.js',
  './js/ar/components.js',
  './js/ar/sim.js',
  './js/ar/lite.js',
  './js/core/orbits.js',
  './js/core/catching.js',
  './js/core/game.js',
  './js/core/storage.js',
  './js/core/steps.js',
  './js/core/orientation.js',
  './js/core/mode.js',
  './js/core/view.js',
  './js/ui/mascot.js',
  './js/ui/screens.js',
  './js/ui/audio.js',
  './js/ui/debug.js',
  './vendor/aframe.min.js',
  './vendor/qrcode.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Rede primeiro (para apanhar atualizações), cache se não houver rede.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
