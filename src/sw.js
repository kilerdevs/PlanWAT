/* PlanWAT offline support. build.py copies this file to site/sw.js and fills in the version.
   Pages and calendars: network first (fresh when online), the last copy when the network fails or is slow.
   Shared styles, scripts and fonts (assets/): cache first — their names carry a hash of their bytes, so a
   name never changes meaning. Styles and scripts are precached with the worker; a font is saved the first
   time a page draws with it. The map's engine and tiles (mapa/lib/, mapa/tiles/) are left to the browser's own cache.
   One cache outlives every update: the plans are refreshed many times a day, and a plan saved for offline use must
   not go with the version that saved it. An update removes only the styles and scripts no saved page names any more.
   The production site and the dev preview share an origin: each worker names its cache after its own scope,
   cleans up only that, and the root worker leaves dev/ to the preview's own worker. */
'use strict';
var VERSION = '@@VERSION@@'; /* never read: a new value changes this file, which is what makes browsers update it */
var SCOPE = self.registration.scope; /* ends with "/" */
var PREFIX = 'planwat:' + SCOPE + ':';
var CACHE = PREFIX + 'saved';
var PRECACHE = ['./', 'mapa/'@@ASSETS@@];
var SHARED = /^assets\/.*\.(js|css|woff2)$/;
var CODE = /^assets\/.*\.(js|css)$/;
var FRESH = /\.(ics|json|webmanifest|png|svg)$/;
var TIMEOUT = 4000; /* ms before a slow network gives way to the saved copy */

function relOf(url) { return new URL(url).pathname.slice(new URL(SCOPE).pathname.length); }

/* a page is one entry whatever its query (/?q=…, mapa/?b=…): the server ignores it, the page's script reads it */
function save(req, res) {
  if (!res || res.redirected || !(res.ok || res.type === 'opaque')) return;
  var copy = res.clone();
  var key = req.mode === 'navigate' ? req.url.split(/[?#]/)[0] : req;
  caches.open(CACHE).then(function (c) { return c.put(key, copy); }).catch(function () {});
}

function saved(req, loose) {
  return caches.open(CACHE).then(function (c) {
    /* a page's own entry first: older versions saved some under an address with a query, and those are never refreshed */
    return (loose ? c.match(req.url.split(/[?#]/)[0]) : Promise.resolve())
      .then(function (hit) { return hit || c.match(req, { ignoreSearch: !!loose }); });
  });
}

function networkFirst(req, loose) {
  var network = fetch(req).then(function (res) {
    save(req, res);
    /* a server in trouble is no better than no network */
    return res.status < 500 ? res : saved(req, loose).then(function (hit) { return hit || res; });
  });
  network.catch(function () {}); /* handled below; keeps a late failure from being reported as unhandled */
  var slow = new Promise(function (resolve) { setTimeout(resolve, TIMEOUT); })
    .then(function () { return saved(req, loose); })
    .then(function (hit) { return hit || network; });
  return Promise.race([network, slow]).catch(function () {
    return saved(req, loose).then(function (hit) { return hit || Response.error(); });
  });
}

function cacheFirst(req) {
  return saved(req).then(function (hit) {
    return hit || fetch(req).then(function (res) { save(req, res); return res; });
  });
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    /* one by one: a page that fails to load must not stop the worker from installing */
    return Promise.all(PRECACHE.map(function (p) {
      var url = new URL(p, SCOPE).href;
      return (CODE.test(p) ? c.match(url) : Promise.resolve()).then(function (hit) { return hit || c.add(url); })
        .catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

/* workers up to 2.1 kept one cache per version: what those saved moves over, unless a newer copy is already here */
function adopt(name) {
  return Promise.all([caches.open(name), caches.open(CACHE)]).then(function (both) {
    var from = both[0], to = both[1];
    return from.keys().then(function (reqs) {
      return Promise.all(reqs.map(function (req) {
        return Promise.all([from.match(req), to.match(req)]).then(function (res) {
          if (res[0] && !res[1]) return to.put(req, res[0]);
        });
      }));
    });
  }).catch(function () {}).then(function () { return caches.delete(name); });
}

/* drop the styles and scripts of past versions, except those a saved page still loads */
function prune() {
  return caches.open(CACHE).then(function (c) {
    return c.keys().then(function (reqs) {
      var pages = reqs.filter(function (req) { return /\/$/.test(new URL(req.url).pathname); });
      return Promise.all(pages.map(function (req) {
        return c.match(req).then(function (res) { return res ? res.text() : ''; });
      })).then(function (texts) {
        var named = texts.join('\n');
        return Promise.all(reqs.filter(function (req) {
          var rel = relOf(req.url);
          return CODE.test(rel) && PRECACHE.indexOf(rel) < 0 && named.indexOf(rel) < 0;
        }).map(function (req) { return c.delete(req); }));
      });
    });
  }).catch(function () {});
}

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; }).map(adopt));
  }).then(prune).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || req.url.indexOf(SCOPE) !== 0) return;
  var rel = relOf(req.url);
  if (rel.indexOf('dev/') === 0) return; /* the dev preview has its own worker */
  if (req.mode === 'navigate') e.respondWith(networkFirst(req, true));
  else if (SHARED.test(rel)) e.respondWith(cacheFirst(req));
  else if (FRESH.test(rel)) e.respondWith(networkFirst(req));
});

/* "Zapisz na urządzeniu": the page asks for its own files to be saved now, instead of waiting for visits.
   Only same-origin URLs inside this worker's scope are saved; the result goes back over the MessageChannel
   port the page attached to the postMessage. */
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type !== 'save-offline') return;
  var port = e.ports && e.ports[0];
  function report(msg) { if (port) port.postMessage(msg); }
  var urls = [];
  (Array.isArray(d.urls) ? d.urls : []).forEach(function (u) {
    try {
      var url = new URL(u, self.location);
      if (url.origin !== self.location.origin || url.href.indexOf(SCOPE) !== 0) return;
      var clean = url.href.split(/[?#]/)[0];  /* one entry per page, as in save() */
      if (urls.indexOf(clean) < 0) urls.push(clean);
    } catch (err) { /* not a URL worth saving */ }
  });
  caches.open(CACHE).then(function (c) {
    return c.addAll(urls);
  }).then(function () {
    report({ type: 'saved', count: urls.length });
  }, function (err) {
    report({ type: 'save-failed', error: String(err && err.message || err) });
  });
});
