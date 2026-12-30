// Minimal service worker so Android/Chrome recognizes Cantify as an installable PWA
// without intercepting fetch requests (avoids iOS Safari/PWA 206 range-request audio bugs).
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
