// v1.155.0 (Tom, 1 Dec: replacing /portal/, step 4): keeps the Volunteer Portal's page on the device, so it opens at once,
// even offline. It only ever handles this site's own files (the page, its manifest and icons); every request to Google
// (the Portal's data) goes straight through, never kept. The kept page is shown at once and a fresh copy fetched behind it
// for next time; the page itself reloads if the server is newer (events/WebRun.html). scripts/build-pwa.sh fills in the
// version, so each release starts a new store and the old one is cleared.
var CACHE = 'fohms-web-1.176.0';
var FILES = ['./', './manifest.webmanifest', '../icons/events-180.png', '../icons/events-192.png', '../icons/events-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return (k.indexOf('fohms-web-') === 0 && k !== CACHE) || k.indexOf('fohms-events-') === 0; })   /* v1.156.0: and the old shell's store */.map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (u.origin !== self.location.origin || e.request.method !== 'GET') return;   // Google and anything else: straight through
  var page = e.request.mode === 'navigate';
  var key = page ? './' : e.request;   // the page is one file whatever its ?link settings
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key, { ignoreSearch: page }).then(function (kept) {
      var fresh = fetch(e.request).then(function (r) { if (r && r.ok) c.put(key, r.clone()); return r; });
      if (kept) { fresh.catch(function () {}); return kept; }   // at once from the device; the fresh copy is for next time
      return fresh.catch(function () { return c.match('./'); });
    });
  }));
});
