/*
 * DiscLore '97 service worker: keeps the app shell on the drive, so built-in discs and discs burned
 * into localStorage can be studied offline. Plain JavaScript, no imports, no build step.
 *
 * - /api/* is never cached and never answered from a cache: those requests go straight to the
 *   network, so /api/topic, /api/extract, and /api/define are always fresh.
 * - Only same-origin GET requests are handled. Pictures from other sites, and everything else, pass
 *   through untouched.
 * - Hashed build files under /assets/ are kept cache-first (their names change when they change).
 *   Each fresh page prunes the /assets/ files it no longer loads, so old builds never pile up.
 * - Pages are network-first and kept under the single key /index.html, so links with different
 *   query strings never add entries. The cached shell is the offline fallback.
 * - Any failure falls back to the plain network, so the worker can never stop the app from loading.
 */
const CACHE = 'disclore97-shell-v1';
const SHELL = ['/', '/index.html', '/favicon.svg', '/manifest.webmanifest'];

/**
 * How a request is served: 'bypass' (leave it to the network), 'asset' (cache first),
 * 'page' (network first, cached shell offline), or 'static' (cache first, refreshed in the background).
 */
function routeFor(url, method, origin, mode) {
  if (method !== 'GET') return 'bypass';
  let u;
  try {
    u = new URL(url);
  } catch (e) {
    return 'bypass';
  }
  if (u.origin !== origin) return 'bypass';
  if (u.pathname === '/api' || u.pathname.startsWith('/api/')) return 'bypass';
  if (u.pathname.startsWith('/assets/')) return 'asset';
  if (mode === 'navigate' || u.pathname === '/' || u.pathname === '/index.html') return 'page';
  if (u.pathname === '/favicon.svg' || u.pathname === '/manifest.webmanifest') return 'static';
  return 'bypass';
}

/** The /assets/ files that index.html loads, so the first visit already works offline. */
function assetsIn(html) {
  const out = [];
  const re = /(?:src|href)="(\/assets\/[^"?#]+)"/g;
  let m;
  while ((m = re.exec(html)) !== null) if (out.indexOf(m[1]) === -1) out.push(m[1]);
  return out;
}

/**
 * Whether a response may be kept. It must be good and same-origin. A build file ('asset') must not be
 * an HTML fallback page, a page ('page') must be HTML, and the favicon or manifest ('static') must not
 * be HTML either. Every cache write goes through this check.
 */
function cacheable(response, kind) {
  if (!response || !response.ok || response.type !== 'basic') return false;
  const html = /text\/html/i.test((response.headers && response.headers.get('content-type')) || '');
  if (kind === 'asset') return !html;
  if (kind === 'page') return html;
  return !html;
}

/** Stores a response under `key`. Errors are ignored: caching is only ever a bonus. */
async function keep(key, response, kind) {
  try {
    if (cacheable(response, kind)) {
      const cache = await caches.open(CACHE);
      await cache.put(key, response.clone());
    }
  } catch (e) {
    /* storage full or unavailable */
  }
  return response;
}

/** Removes cached /assets/ files that the given page no longer loads. Never throws. */
async function pruneAssets(html) {
  try {
    const wanted = assetsIn(html);
    if (wanted.length === 0) return;
    const cache = await caches.open(CACHE);
    for (const req of await cache.keys()) {
      const path = new URL(req.url).pathname;
      if (path.startsWith('/assets/') && wanted.indexOf(path) === -1) await cache.delete(req);
    }
  } catch (e) {
    /* ignore */
  }
}

async function servePage(request) {
  try {
    const response = await fetch(request);
    if (cacheable(response, 'page')) {
      await keep('/index.html', response, 'page');
      response.clone().text().then(pruneAssets).catch(() => {});
    }
    return response;
  } catch (e) {
    const cached = (await caches.match('/index.html')) || (await caches.match('/'));
    if (cached) return cached;
    throw e;
  }
}

/** Build files and the favicon or manifest, kept under their path alone so a query string never adds an entry. */
async function serveCached(request, refresh, kind) {
  const key = new URL(request.url).pathname;
  const cached = await caches.match(key);
  if (cached) {
    if (refresh) fetch(request).then((r) => keep(key, r, kind)).catch(() => {});
    return cached;
  }
  return keep(key, await fetch(request), kind);
}

/** Fetches one shell file and keeps it only if it passes the same check as any other write. */
async function precache(path, kind) {
  try {
    const response = await fetch(path, { cache: 'no-cache' });
    await keep(path, response, kind);
    return response;
  } catch (e) {
    return null;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        for (const path of SHELL) {
          if (path !== '/index.html') await precache(path, path === '/' ? 'page' : 'static');
        }
        const page = await precache('/index.html', 'page');
        const html = page && cacheable(page, 'page') ? await page.clone().text() : '';
        for (const path of assetsIn(html)) await precache(path, 'asset');
        await pruneAssets(html);
      } catch (e) {
        /* A partial shell is fine: pages still load from the network. */
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const names = await caches.keys();
        await Promise.all(names.filter((n) => n.startsWith('disclore97-') && n !== CACHE).map((n) => caches.delete(n)));
      } catch (e) {
        /* ignore */
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const route = routeFor(request.url, request.method, self.location.origin, request.mode);
  if (route === 'bypass') return;
  event.respondWith(
    (async () => {
      try {
        if (route === 'page') return await servePage(request);
        return await serveCached(request, route === 'static', route);
      } catch (e) {
        return fetch(request);
      }
    })(),
  );
});

// Exposed for the test suite, which loads this file in a sandbox.
self.__discloreSw = { routeFor, assetsIn, cacheable, CACHE, SHELL };
