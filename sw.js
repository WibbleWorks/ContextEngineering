const CACHE = 'context-engineering-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './main.js',
  './course-bundle.js',
  './course-data.js',
  './capstone.json',
  './icon.svg',
  './manifest.webmanifest',
  './js/course.js',
  './js/progress.js',
  './js/navigation.js',
  './js/quiz.js',
  './js/capstone.js',
  './js/capstone-shared.js',
  './js/labs.js',
  './js/tokenomics.js',
  './js/study-tools.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('context-engineering-') && key !== CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put('./index.html', response.clone())));
          return response;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, response.clone())));
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html'))),
  );
});
