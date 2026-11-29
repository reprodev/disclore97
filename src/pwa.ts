/**
 * Installable, offline DiscLore '97: registers the service worker in public/sw.js. It runs only in a
 * production build, only where the browser supports service workers, and never throws: if anything
 * goes wrong the app simply runs online as before.
 */
export const SERVICE_WORKER_PATH = '/sw.js';

export interface PwaEnvironment {
  /** Whether this is a production build (import.meta.env.PROD). */
  prod: boolean;
  /** The browser's navigator, or undefined outside a browser. */
  navigator?: Pick<Navigator, 'serviceWorker'> | undefined;
}

/** Registers the service worker. Resolves true when registration succeeded, false otherwise. */
export async function registerServiceWorker(env: PwaEnvironment): Promise<boolean> {
  try {
    if (!env.prod || !env.navigator || !('serviceWorker' in env.navigator) || !env.navigator.serviceWorker) return false;
    await env.navigator.serviceWorker.register(SERVICE_WORKER_PATH, { scope: '/' });
    return true;
  } catch {
    return false;
  }
}
