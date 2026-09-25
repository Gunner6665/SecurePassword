const CACHE_NAME = 'mi-boveda-v1';
const APP_SHELL = [
  './',
  './index.html',
  './dashboard.html',
  './manifest.webmanifest',
  './secure_password_logo.png',
  './css/variables.css',
  './css/global.css',
  './css/dashboard.css',
  './css/login.css',
  './css/record-form.css',
  './css/confirmation-modal.css',
  './css/identifier-form.css',
  './css/identifier-detail.css',
  './js/auth-controller.js',
  './js/config.js',
  './js/crypto-service.js',
  './js/database-service.js',
  './js/session-service.js',
  './js/vault-service.js',
  './js/dashboard-controller.js',
  './js/identifier-form-controller.js',
  './js/identifier-detail-controller.js',
  './js/record-form-controller.js',
  './js/confirmation-modal-service.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((key) => key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        return cached;
      }

      return fetch(event.request).then((response) => {
        const responseClone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone);
        });
        return response;
      }).catch(() => cached);
    })
  );
});
