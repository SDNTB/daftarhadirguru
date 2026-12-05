/* Service Worker - Absensi Guru SDN Tawia Barat
   Wajib ada agar Chrome/Android memunculkan pop up install.
   Naikkan nomor versi CACHE setiap kali index.html diubah. */
var CACHE = 'absen-guru-v1';
var SHELL = ['./', './index.html', './manifest.json', './ikon.png', './ikon-192.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);

  // File milik aplikasi sendiri: coba internet dulu, kalau offline pakai cache
  if (u.origin === self.location.origin) {
    e.respondWith(
      fetch(r).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(r, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(r).then(function (m) { return m || caches.match('./index.html'); });
      })
    );
    return;
  }

  // Library Firebase dari gstatic: cache dulu supaya bisa jalan offline
  if (u.hostname === 'www.gstatic.com') {
    e.respondWith(
      caches.match(r).then(function (m) {
        return m || fetch(r).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(r, copy); });
          }
          return res;
        });
      })
    );
  }
  // Permintaan lain (Firestore, dll) dibiarkan lewat apa adanya
});
