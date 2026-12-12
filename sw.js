/* Business Data Stack — service worker.
   Precaches the app shell; cache-first with a network fallback.

   THERE IS NO VERSION NUMBER IN THIS FILE, ON PURPOSE.

   app.js registers this worker as "sw.js?v=<BUILD_VERSION>", where
   BUILD_VERSION is the single constant declared in version.js. This file
   reads that value straight back off its own URL and uses it for both the
   cache name and every entry in the precache list. Bumping version.js
   therefore does all three jobs at once — new asset URLs, a new worker script
   URL (so the browser cannot miss the update), and a new cache name (so the
   old cache is deleted on activate). Nothing here needs editing. */

var VERSION = new URL(self.location.href).searchParams.get("v") || "0";
var CACHE   = "bds-v" + VERSION;
var Q       = "?v=" + VERSION;

var SHELL = [
  "./",
  "./index.html",
  "./version.js",
  "./styles.css" + Q,
  /* Every content file is precached. A stale copy of one of these means the
     site renders old words offline, so they are versioned exactly like the
     application code. */
  "./content/site.js" + Q,
  "./content/pages.js" + Q,
  "./app.js" + Q,
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./favicon.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* cache: "reload" bypasses the browser's own HTTP cache, so a new build
         can never be precached from stale bytes. */
      return Promise.all(SHELL.map(function (url) {
        return fetch(new Request(url, { cache: "reload" })).then(function (res) {
          if (!res || !res.ok) throw new Error("precache failed: " + url);
          return cache.put(url, res);
        });
      }));
    })
  );
  /* Deliberately NO skipWaiting() here. A page that is already open keeps
     running against the cache it was loaded with until the reader accepts the
     "new version available" prompt. See PLAN.md section 4. */
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE) return caches.delete(key);
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

/* Two strategies, and which file gets which is the difference between a site
   that updates and a site that is stuck forever.

   NETWORK-FIRST — index.html, version.js, manifest.webmanifest.
     These three have fixed, unversioned names, so a cached copy can never be
     invalidated by a new URL. If they were served cache-first, a client that
     had once cached them would keep loading the old index.html, which loads
     the old version.js, which registers the OLD service worker — pinned to an
     old build with no way out. Fetching them from the network first, with the
     cache as the offline fallback, means one online page load is always
     enough to pick up a new build.

   CACHE-FIRST — everything else.
     All of it carries ?v=<VERSION> in its URL, so a new build asks for
     different addresses and the cached copies simply stop being requested.
     Serving these from cache is safe, instant, and works offline. */

function isUnversioned(url, req) {
  if (req.mode === "navigate") return true;
  return /(^\/?$|\/$|\/index\.html$|\/version\.js$|\/manifest\.webmanifest$)/
    .test(url.pathname);
}

function cacheCopy(req, res) {
  if (res && res.status === 200 && res.type === "basic") {
    var copy = res.clone();
    caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
  }
  return res;
}

self.addEventListener("fetch", function (event) {
  var req = event.request;

  if (req.method !== "GET") return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   /* never touch cross-origin */

  if (isUnversioned(url, req)) {
    event.respondWith(
      fetch(req).then(function (res) {
        return cacheCopy(req, res);
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          if (req.mode === "navigate") return caches.match("./index.html");
          return new Response("", { status: 504, statusText: "Offline" });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        return cacheCopy(req, res);
      }).catch(function () {
        return new Response("", { status: 504, statusText: "Offline" });
      });
    })
  );
});
