// Minimal pass-through service worker so Android/Chrome recognizes Cantify as an installable PWA.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Let the browser handle all requests normally without stale caching.
});
