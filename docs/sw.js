'use strict';
const SCOPE = new URL(self.registration.scope);
const FAMILY = `todos-los-dias:${SCOPE.pathname}:`;
const CACHE = `${FAMILY}8a757d3aa3490f`;
const resolve = file => new URL(file, SCOPE).href;
const assets = ['','app.css','app.js','manifest.webmanifest','icon.svg','icon-180.png','icon-192.png','icon-512.png'].map(resolve);
const fixed = new Set(assets);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(assets.map(url => new Request(url, {cache:'reload', credentials:'same-origin', redirect:'error'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(FAMILY) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin) return;
  if (request.mode === 'navigate' && (url.pathname === SCOPE.pathname || url.pathname === new URL('index.html', SCOPE).pathname)) {
    event.respondWith(caches.match(resolve(''), {cacheName:CACHE}).then(hit => hit || fetch(request)));
    return;
  }
  if (fixed.has(url.href)) event.respondWith(caches.match(request, {cacheName:CACHE}).then(hit => hit || fetch(request)));
});
