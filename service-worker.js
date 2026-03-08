const CACHE_NAME = 'rastamanos-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/assets/css/os.css',
  '/assets/css/themes.css',
  '/assets/css/desktop.css',
  '/assets/css/apps.css',
  '/assets/css/animations.css',
  '/assets/js/core/boot.js',
  '/assets/js/core/kernel.js',
  '/assets/js/core/filesystem.js',
  '/assets/js/core/terminal.js',
  '/assets/js/core/taskbar.js',
  '/assets/js/core/notifications.js',
  '/assets/js/core/context-menu.js',
  '/assets/js/core/themes.js',
  '/assets/js/core/sound.js',
  '/assets/js/portfolio/about.js',
  '/assets/js/portfolio/projects-data.js',
  '/assets/js/portfolio/skills-data.js',
  '/assets/js/portfolio/experience-data.js',
  '/assets/js/portfolio/contact-data.js',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Cache-first for local assets, network-first for external CDNs
  const url = new URL(event.request.url);

  if (url.origin === self.location.origin) {
    // Local assets: cache first
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
  } else {
    // External (CDNs): network first, cache fallback
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  }
});
