/* sw.js — Service worker APP KID BPPTP SULBAR.
   Aset statis: cache dulu + segarkan di latar. Navigasi: jaringan dulu, cadangan offline.
   Permintaan ke Google Apps Script (API) TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
const VERSI = 'kid-v1.1.0';
const ASET = ['./', './index.html', './css/style.css?v=1.1.0', './js/config.js?v=1.1.0', './js/ikon.js?v=1.1.0', './js/cetak.js?v=1.1.0', './js/inti.js?v=1.1.0',
  './js/hal-panen.js?v=1.1.0', './js/hal-laporan.js?v=1.1.0', './js/hal-kebun.js?v=1.1.0', './js/hal-ba.js?v=1.1.0', './js/hal-admin.js?v=1.1.0',
  './manifest.json', './ikon/ikon-192.png', './ikon/ikon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(VERSI).then((ca) => ca.put('./index.html', c)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  if (url.origin === location.origin || url.hostname.endsWith('fonts.gstatic.com') || url.hostname.endsWith('fonts.googleapis.com')) {
    e.respondWith(caches.match(req).then((hit) => {
      const jar = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(VERSI).then((ca) => ca.put(req, c)); } return r; }).catch(() => hit);
      return hit || jar;
    }));
  }
});
