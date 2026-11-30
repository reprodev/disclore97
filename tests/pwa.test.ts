// @vitest-environment node
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { registerServiceWorker, SERVICE_WORKER_PATH } from '../src/pwa';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const ORIGIN = 'http://localhost:4173';

interface FakeResponse {
  ok: boolean;
  type: string;
  body: string;
  headers: { get: (name: string) => string | null };
  text: () => Promise<string>;
  clone: () => FakeResponse;
}

function response(body: string, init: { ok?: boolean; type?: string; contentType?: string } = {}): FakeResponse {
  const r: FakeResponse = {
    ok: init.ok ?? true,
    type: init.type ?? 'basic',
    body,
    headers: { get: (name) => (name.toLowerCase() === 'content-type' ? (init.contentType ?? 'application/javascript') : null) },
    text: async () => body,
    clone: () => r,
  };
  return r;
}

/** A cache key as path plus query, whether it was given as a string or a Request-like object. */
const keyOf = (k: unknown) => {
  const u = new URL(typeof k === 'string' ? k : (k as { url: string }).url, ORIGIN);
  return u.pathname + u.search;
};

/**
 * Loads public/sw.js in a sandbox with an in-memory cache and a fake fetch. `pages` maps a path to
 * the HTML the network answers for it; `seed` pre-fills the cache.
 */
function loadWorker(opts: { pages?: Record<string, string>; fetchFails?: boolean; cacheNames?: string[]; seed?: Record<string, FakeResponse>; contentType?: string } = {}) {
  const listeners: Record<string, (e: unknown) => void> = {};
  const entries = new Map<string, FakeResponse>(Object.entries(opts.seed ?? {}));
  const puts: string[] = [];
  const deleted: string[] = [];
  const fetchFn = vi.fn(async (req: unknown) => {
    if (opts.fetchFails) throw new TypeError('offline');
    const path = keyOf(req).split('?')[0]!;
    const html = opts.pages?.[path] ?? (path === '/' || path === '/index.html' ? (opts.pages?.['/index.html'] ?? '') : undefined);
    return html !== undefined ? response(html, { contentType: 'text/html' }) : response('x', { contentType: opts.contentType ?? 'application/javascript' });
  });
  const cache = {
    put: vi.fn(async (k: unknown, r: FakeResponse) => {
      puts.push(keyOf(k));
      entries.set(keyOf(k), r);
    }),
    keys: vi.fn(async () => [...entries.keys()].map((p) => ({ url: ORIGIN + p }))),
    delete: vi.fn(async (k: unknown) => entries.delete(keyOf(k))),
  };
  const caches = {
    open: vi.fn(async () => cache),
    match: vi.fn(async (k: unknown) => entries.get(keyOf(k))),
    keys: vi.fn(async () => opts.cacheNames ?? []),
    delete: vi.fn(async (n: string) => void deleted.push(n)),
  };
  const self = {
    addEventListener: (type: string, fn: (e: unknown) => void) => void (listeners[type] = fn),
    location: { origin: ORIGIN },
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}) },
    __discloreSw: undefined as unknown as {
      routeFor: (url: string, method: string, origin: string, mode?: string) => string;
      assetsIn: (html: string) => string[];
      cacheable: (r: unknown, kind: 'asset' | 'page' | 'static') => boolean;
      CACHE: string;
      SHELL: string[];
    },
  };
  vm.runInNewContext(read('public/sw.js'), { self, caches, fetch: fetchFn, URL, Promise });
  /** Dispatches a fetch event. Returns whether the worker answered it, and the answer. */
  const dispatchFetch = async (path: string, method = 'GET', mode = 'cors') => {
    const holder: { p: Promise<FakeResponse> | null } = { p: null };
    listeners.fetch!({ request: { url: ORIGIN + path, method, mode }, respondWith: (p: Promise<FakeResponse>) => void (holder.p = p) });
    const res: FakeResponse | null = holder.p ? await holder.p : null;
    // Let background work (pruning, refreshes) settle.
    for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
    return { answered: holder.p !== null, res };
  };
  /** Runs an install or activate event to completion. */
  const lifecycle = async (type: 'install' | 'activate') => {
    let done: Promise<unknown> = Promise.resolve();
    listeners[type]!({ waitUntil: (p: Promise<unknown>) => void (done = p) });
    await done;
  };
  return { sw: self.__discloreSw, entries, puts, deleted, caches, dispatchFetch, lifecycle, self };
}

describe('Web App Manifest', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest')) as Record<string, unknown>;

  it('is valid JSON with the installable fields', () => {
    expect(manifest.name).toBe("DiscLore '97");
    expect(manifest.short_name).toBe('DiscLore97');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(typeof manifest.description).toBe('string');
  });

  it('offers the SVG favicon plus 192 and 512 PNG icons, each a real file of its stated size', () => {
    const icons = manifest.icons as { src: string; type: string; sizes: string }[];
    expect(icons).toEqual([
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ]);
    expect(existsSync(join(ROOT, 'public/favicon.svg'))).toBe(true);
    for (const icon of icons.filter((i) => i.type === 'image/png')) {
      const png = readFileSync(join(ROOT, 'public', icon.src));
      // The PNG signature, then the IHDR width and height.
      expect(png.subarray(0, 8).toString('hex'), icon.src).toBe('89504e470d0a1a0a');
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.src).toBe(icon.sizes);
      expect(png.length, icon.src).toBeLessThan(16 * 1024);
    }
    expect(statSync(join(ROOT, 'public/manifest.webmanifest')).size).toBeLessThan(2048);
  });

  it('has no hex colors: its named colors are the tokens.css surface and title bar values', () => {
    const text = read('public/manifest.webmanifest');
    expect(text).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    const tokens = read('src/styles/tokens.css');
    // CSS named colors: silver is #C0C0C0 and navy is #000080.
    expect(manifest.background_color).toBe('silver');
    expect(tokens).toMatch(/--color-surface:\s*#C0C0C0;/i);
    expect(manifest.theme_color).toBe('navy');
    expect(tokens).toMatch(/--color-title-bg:\s*#000080;/i);
  });

  it('is linked from index.html', () => {
    expect(read('index.html')).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
  });
});

describe('service worker routing', () => {
  const { sw } = loadWorker();

  it('never handles /api/* or any non-GET request', () => {
    for (const path of ['/api/topic?q=castles&lang=fr', '/api/extract?url=x', '/api/define?word=moat', '/api', '/api/']) {
      expect(sw.routeFor(ORIGIN + path, 'GET', ORIGIN, 'cors'), path).toBe('bypass');
    }
    expect(sw.routeFor(ORIGIN + '/api/topic', 'GET', ORIGIN, 'navigate')).toBe('bypass');
    expect(sw.routeFor(ORIGIN + '/assets/index.js', 'POST', ORIGIN)).toBe('bypass');
  });

  it('caches the shell and hashed assets, and leaves other sites alone', () => {
    expect(sw.routeFor(ORIGIN + '/assets/index-abc.js', 'GET', ORIGIN, 'cors')).toBe('asset');
    expect(sw.routeFor(ORIGIN + '/?disc=castles', 'GET', ORIGIN, 'navigate')).toBe('page');
    expect(sw.routeFor(ORIGIN + '/favicon.svg', 'GET', ORIGIN, 'no-cors')).toBe('static');
    expect(sw.routeFor('https://upload.example/pic.jpg', 'GET', ORIGIN, 'no-cors')).toBe('bypass');
    expect(sw.routeFor(ORIGIN + '/apiary', 'GET', ORIGIN, 'cors')).toBe('bypass');
    expect(sw.routeFor('not a url', 'GET', ORIGIN)).toBe('bypass');
  });

  it('reads the asset list out of the built index.html', () => {
    const html = '<script type="module" src="/assets/index-a1.js"></script><link rel="modulepreload" href="/assets/i18n-b2.js"><link rel="stylesheet" href="/assets/index-c3.css"><link href="/assets/index-a1.js">';
    expect(sw.assetsIn(html)).toEqual(['/assets/index-a1.js', '/assets/i18n-b2.js', '/assets/index-c3.css']);
  });

  it('keeps only good same-origin responses: no HTML as a build file, only HTML as a page', () => {
    expect(sw.cacheable(response('x'), 'asset')).toBe(true);
    expect(sw.cacheable(response('<html>', { contentType: 'text/html; charset=utf-8' }), 'asset')).toBe(false);
    expect(sw.cacheable(response('<html>', { contentType: 'text/html' }), 'page')).toBe(true);
    expect(sw.cacheable(response('User-agent: *', { contentType: 'text/plain' }), 'page')).toBe(false);
    expect(sw.cacheable(response('svg', { contentType: 'image/svg+xml' }), 'static')).toBe(true);
    expect(sw.cacheable(response('<html>', { contentType: 'text/html' }), 'static')).toBe(false);
    expect(sw.cacheable(response('x', { type: 'opaque' }), 'static')).toBe(false);
    expect(sw.cacheable(response('x', { ok: false }), 'asset')).toBe(false);
  });
});

describe('service worker events', () => {
  it('a fetch for /api/* is not answered, so it goes straight to the network and is never cached', async () => {
    const w = loadWorker();
    for (const path of ['/api/topic?q=x', '/api/extract?url=y', '/api/define?word=z']) {
      expect((await w.dispatchFetch(path)).answered, path).toBe(false);
    }
    expect(w.caches.match).not.toHaveBeenCalled();
    expect(w.puts).toEqual([]);
  });

  it('assets are answered and kept; an HTML fallback under an /assets/ address is not kept', async () => {
    const w = loadWorker();
    expect((await w.dispatchFetch('/assets/index-abc.js')).answered).toBe(true);
    expect(w.puts).toEqual(['/assets/index-abc.js']);
    const spa = loadWorker({ contentType: 'text/html' });
    await spa.dispatchFetch('/assets/index-OLD.js');
    expect(spa.puts).toEqual([]);
  });

  it('build files and the favicon are kept under their path alone, whatever the query string', async () => {
    const w = loadWorker();
    await w.dispatchFetch('/favicon.svg?x=1', 'GET', 'no-cors');
    await w.dispatchFetch('/favicon.svg?x=2', 'GET', 'no-cors');
    await w.dispatchFetch('/assets/index-abc.js?v=9');
    expect([...w.entries.keys()].sort()).toEqual(['/assets/index-abc.js', '/favicon.svg']);
  });

  it('every page link is kept under the one /index.html key, however its query differs', async () => {
    const w = loadWorker({ pages: { '/': '<script src="/assets/index-a1.js"></script>' } });
    for (const q of ['/?disc=castles', '/?disc=castles&view=keepmaze&daily=1', '/?topic=Lighthouse', '/?notes=abc']) {
      await w.dispatchFetch(q, 'GET', 'navigate');
    }
    expect(new Set(w.puts)).toEqual(new Set(['/index.html']));
    expect([...w.entries.keys()].filter((k) => k.includes('?'))).toEqual([]);
  });

  it('a fresh page prunes the build files it no longer loads, so old builds never pile up', async () => {
    const w = loadWorker({
      pages: { '/': '<script src="/assets/index-NEW.js"></script><link href="/assets/index-NEW.css">' },
      seed: { '/assets/index-OLD.js': response('old'), '/assets/index-NEW.js': response('new'), '/favicon.svg': response('svg') },
    });
    await w.dispatchFetch('/', 'GET', 'navigate');
    expect(w.entries.has('/assets/index-OLD.js')).toBe(false);
    expect(w.entries.has('/assets/index-NEW.js')).toBe(true);
    expect(w.entries.has('/favicon.svg')).toBe(true);
  });

  it('a navigation that is not HTML never replaces the cached shell', async () => {
    const w = loadWorker({ seed: { '/index.html': response('shell', { contentType: 'text/html' }) } });
    await w.dispatchFetch('/robots.txt', 'GET', 'navigate');
    expect(w.puts).toEqual([]);
    expect(await w.entries.get('/index.html')!.text()).toBe('shell');
  });

  it('offline, any page link falls back to the cached shell', async () => {
    const w = loadWorker({ fetchFails: true, seed: { '/index.html': response('shell', { contentType: 'text/html' }) } });
    const { res } = await w.dispatchFetch('/?disc=castles&view=keepmaze&daily=1', 'GET', 'navigate');
    expect(await res!.text()).toBe('shell');
  });

  it('install precaches the shell and the built assets, never /api, and prunes stale files', async () => {
    const w = loadWorker({
      pages: { '/index.html': '<script src="/assets/index-a1.js"></script><link href="/assets/index-c3.css">' },
      seed: { '/assets/index-OLD.js': response('old') },
    });
    await w.lifecycle('install');
    expect([...w.entries.keys()].sort()).toEqual(['/', '/assets/index-a1.js', '/assets/index-c3.css', '/favicon.svg', '/index.html', '/manifest.webmanifest']);
    expect(w.puts.some((u) => u.startsWith('/api'))).toBe(false);
    expect(w.entries.has('/assets/index-OLD.js')).toBe(false);
    expect(w.self.skipWaiting).toHaveBeenCalled();
  });

  it('install applies the same checks: an HTML fallback for a missing build file is not kept', async () => {
    const w = loadWorker({ pages: { '/index.html': '<script src="/assets/index-GONE.js"></script>' }, contentType: 'text/html' });
    await w.lifecycle('install');
    expect(w.entries.has('/assets/index-GONE.js')).toBe(false);
    expect(w.entries.has('/index.html')).toBe(true);
  });

  it('install never fails, even offline', async () => {
    const w = loadWorker({ fetchFails: true });
    await expect(w.lifecycle('install')).resolves.toBeUndefined();
  });

  it('activate removes only older DiscLore caches', async () => {
    const current = loadWorker().sw.CACHE;
    const w = loadWorker({ cacheNames: ['disclore97-shell-v0', current, 'someone-else'] });
    await w.lifecycle('activate');
    expect(w.deleted).toEqual(['disclore97-shell-v0']);
    expect(w.self.clients.claim).toHaveBeenCalled();
  });
});

describe('service worker registration', () => {
  it('registers /sw.js only in production, only when supported, and never throws', async () => {
    const register = vi.fn(async () => ({}));
    const nav = { serviceWorker: { register } } as unknown as Navigator;
    expect(await registerServiceWorker({ prod: false, navigator: nav })).toBe(false);
    expect(register).not.toHaveBeenCalled();
    expect(await registerServiceWorker({ prod: true, navigator: undefined })).toBe(false);
    expect(await registerServiceWorker({ prod: true, navigator: {} as Navigator })).toBe(false);
    expect(await registerServiceWorker({ prod: true, navigator: nav })).toBe(true);
    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_PATH, { scope: '/' });
    const failing = { serviceWorker: { register: () => Promise.reject(new Error('SecurityError')) } } as unknown as Navigator;
    expect(await registerServiceWorker({ prod: true, navigator: failing })).toBe(false);
  });

  it('main.tsx registers it behind import.meta.env.PROD', () => {
    const main = read('src/main.tsx');
    expect(main).toMatch(/if \(import\.meta\.env\.PROD[^)]*\)/);
    expect(main).toContain('registerServiceWorker');
    expect(SERVICE_WORKER_PATH).toBe('/sw.js');
    expect(existsSync(join(ROOT, 'public/sw.js'))).toBe(true);
  });

  it('the worker file stays small and dependency free', () => {
    const src = read('public/sw.js');
    expect(src).not.toMatch(/importScripts|^\s*import\s/m);
    expect(src).not.toMatch(/https?:\/\//);
    expect(statSync(join(ROOT, 'public/sw.js')).size).toBeLessThan(8 * 1024);
  });
});
