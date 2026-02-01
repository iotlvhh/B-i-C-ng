const CACHE_NAME = 'ai-photo-restore-v1';

self.addEventListener('install', (event) => {
  // Force the waiting service worker to become the active service worker.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Tell the active service worker to take control of the page immediately.
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // A simple fetch handler is required for PWA installability criteria.
  // We use network-only to ensure fresh API data, but allow browser caching for assets.
  event.respondWith(fetch(event.request));
});