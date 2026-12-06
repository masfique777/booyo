/* Booyo service worker.
   Caches every file of the app on first visit so it keeps working with no internet (airplane mode).
   Same-origin only: requests to any other site are never touched or cached.
   Bump CACHE when you change the app so devices pick up the new files.
   v3.5 Booyo voice: clips live in voice/<hash>.m4a (content-hashed, so they never go stale) in their own cache.
   The most-heard lines are saved at install; every other clip is saved the first time it plays, or all at once
   when a parent taps "Download Booyo's voice for offline" (the page asks via postMessage; the page itself can't fetch: CSP connect-src 'none'). */
// v3.8: Warm Momma voice (af_heart, natural pitch). v3.6 public launch: terms.html, credits.html and the share card are precached too.
var CACHE = 'booyo-v3.8.1';
var VCACHE = 'booyo-voice-3';   // v3.8: Warm Momma voice, same clip names, so the clip cache is renamed again
var ASSETS = [
  './', './index.html', './app.js', './data.js', './style.css', './manifest.json', './privacy.html', './terms.html', './credits.html', './voice/index.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-192.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png', './icons/share-card.png', './icons/favicon-32.png', './icons/favicon-16.png', './icons/favicon.ico', './favicon.ico'
];
var VOICE_RE = /\/voice\/([0-9a-f]{10})\.m4a$/;
try { importScripts('./voice/index.js'); } catch (e) { /* no voice pack: the device voice is used */ }
function voiceUrl(h) { return new URL('./voice/' + h + '.m4a', self.registration.scope).href; }
function coreList() { var V = self.TL_VOICE; return V && V.core ? V.core.filter(function (h) { return /^[0-9a-f]{10}$/.test(h); }) : []; }
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); })
    .then(function () { return caches.open(VCACHE); })
    .then(function (vc) {
      return Promise.all(coreList().map(function (h) {
        var u = voiceUrl(h);
        return vc.match(u).then(function (hit) { return hit || fetch(u).then(function (r) { if (r.ok) return vc.put(u, r); }); }).catch(function () { /* saved later */ });
      }));
    })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== VCACHE && (k.indexOf('booyo-') === 0 || k.indexOf('toddy-o-') === 0 || k.indexOf('little-learners-') === 0); }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* <audio> asks for byte ranges (Safari always does): answer from the full cached file with a 206 */
function ranged(req, res) {
  var range = req.headers.get('range');
  if (!range || !res || res.status !== 200) return res;
  return res.arrayBuffer().then(function (buf) {
    var m = /bytes=(\d*)-(\d*)/.exec(range), size = buf.byteLength;
    var start = m && m[1] ? parseInt(m[1], 10) : 0, end = m && m[2] ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
    if (m && !m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    return new Response(buf.slice(start, end + 1), { status: 206, headers: {
      'Content-Type': 'audio/mp4', 'Content-Length': String(end - start + 1), 'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Accept-Ranges': 'bytes' } });
  });
}
function voiceResponse(req, url) {
  var key = url.origin + url.pathname;
  return caches.open(VCACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      if (hit) return hit;
      return fetch(key).then(function (res) {   // first play: save the whole file (no Range), then answer the range
        if (res && res.status === 200 && res.type === 'basic') { var copy = res.clone(); return c.put(key, copy).then(function () { return res; }, function () { return res; }); }
        return res;
      });
    });
  }).then(function (res) { return ranged(req, res); }).catch(function () { return Response.error(); });
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (VOICE_RE.test(url.pathname)) { e.respondWith(voiceResponse(req, url)); return; }
  var key = new Request(url.origin + url.pathname);   // ignore ?query so test flags etc. still work offline
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      // cache first (instant + offline), refresh the cached copy in the background when online
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') c.put(key, res.clone());
        return res;
      }).catch(function () { return null; });
      if (hit) { e.waitUntil(net); return hit; }
      return net.then(function (res) {
        if (res) return res;
        return req.mode === 'navigate' ? c.match(new Request(url.origin + url.pathname.replace(/[^/]*$/, '') + 'index.html')) : Response.error();
      });
    });
  }));
});
/* "Download all Booyo voice" and status, asked by the page */
function cachedCount(vc, list) {
  return Promise.all(list.map(function (h) { return vc.match(voiceUrl(h)).then(function (r) { return r ? 1 : 0; }); }))
    .then(function (a) { return a.reduce(function (x, y) { return x + y; }, 0); });
}
self.addEventListener('message', function (e) {
  var m = e.data || {}, src = e.source;
  if (!src || (m.type !== 'bv-status' && m.type !== 'bv-all')) return;
  var list = (Array.isArray(m.files) ? m.files : []).filter(function (h) { return typeof h === 'string' && /^[0-9a-f]{10}$/.test(h); }).slice(0, 5000);
  if (m.type === 'bv-status') {
    e.waitUntil(caches.open(VCACHE).then(function (vc) { return cachedCount(vc, list); })
      .then(function (n) { src.postMessage({ type: 'bv-status', cached: n, total: list.length }); }));
    return;
  }
  var done = 0, failed = 0, i = 0, last = 0;
  e.waitUntil(caches.open(VCACHE).then(function (vc) {
    function one() {
      if (i >= list.length) return Promise.resolve();
      var u = voiceUrl(list[i++]);
      return vc.match(u).then(function (hit) {
        if (hit) return;
        return fetch(u).then(function (r) { if (r.ok && r.type === 'basic') return vc.put(u, r); failed++; });
      }).catch(function () { failed++; }).then(function () {
        done++;
        if (done - last >= 8 || done === list.length) { last = done; src.postMessage({ type: 'bv-prog', done: done, failed: failed, total: list.length }); }
        return one();
      });
    }
    return Promise.all([one(), one(), one(), one()]).then(function () { return cachedCount(vc, list); })
      .then(function (n) { src.postMessage({ type: 'bv-prog', done: done, failed: failed, total: list.length, cached: n, end: true }); });
  }));
});
