const CACHE_NAME = 'campusstream-shell-v2';
const STATIC_CACHE_NAME = 'campusstream-assets-v2';

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const allowed = new Set([CACHE_NAME, STATIC_CACHE_NAME]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => !allowed.has(key))
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

function isStaticAsset(url, request) {
  if (request.destination === 'image' || request.destination === 'font') {
    return true;
  }
  return /\.(?:js|css|png|jpg|jpeg|svg|webp|ico|woff2?)$/i.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Skip range requests / video streams / YouTube embeds
  if (request.headers.has('range')) return;
  if (
    url.hostname.includes('youtube.com') ||
    url.hostname.includes('googlevideo.com') ||
    url.pathname.endsWith('.mp4')
  ) {
    return;
  }

  // 1. Network-First for /data/movies.json (and any catalog JSON) so GitHub/Vercel updates appear immediately
  if (url.origin === self.location.origin && url.pathname.endsWith('.json') && url.pathname.startsWith('/data/')) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // 2. Network-First for HTML document navigations
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match('/index.html'))
        )
    );
    return;
  }

  // 3. Cache-First for static assets & images (including YouTube thumbnail images)
  if (
    url.origin === self.location.origin ||
    url.hostname === 'img.youtube.com' ||
    url.hostname === 'i.ytimg.com'
  ) {
    if (isStaticAsset(url, request)) {
      event.respondWith(
        caches.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request)
            .then((response) => {
              if (response && (response.ok || response.type === 'opaque')) {
                const copy = response.clone();
                caches.open(STATIC_CACHE_NAME).then((cache) => cache.put(request, copy));
              }
              return response;
            })
            .catch(() => cached);
        })
      );
    }
  }
});
