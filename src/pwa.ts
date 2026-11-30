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

/** The browser's install prompt event (Chromium's `beforeinstallprompt`), which is not in the DOM types. */
export interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface InstallState {
  /** The browser offered an install prompt that has not been used yet. */
  canInstall: boolean;
  /** The app is installed: it runs as a standalone window, or the browser reported `appinstalled`. */
  installed: boolean;
}

/** The part of `window` the install helper needs. Every member is optional, so a missing one is safe. */
export type InstallWindow = Pick<Window, 'addEventListener' | 'removeEventListener'> & { matchMedia?: Window['matchMedia'] };

export interface InstallPromptWatcher {
  readonly state: InstallState;
  /** Shows the browser's install prompt once. Resolves with the choice, or 'unavailable' when there is no prompt. */
  prompt(): Promise<'accepted' | 'dismissed' | 'unavailable'>;
  /** Stops listening. */
  dispose(): void;
}

/**
 * Watches for the browser's install offer. `beforeinstallprompt` is kept (and its mini-infobar
 * suppressed) so a Start menu item can show the prompt on request, and `appinstalled` clears it.
 * Safe without a window (server rendering, tests), and never throws.
 */
export function watchInstallPrompt(win: InstallWindow | undefined, onChange: (state: InstallState) => void): InstallPromptWatcher {
  let deferred: InstallPromptEvent | null = null;
  let state: InstallState = { canInstall: false, installed: false };
  const set = (next: InstallState) => {
    if (next.canInstall === state.canInstall && next.installed === state.installed) return;
    state = next;
    try {
      onChange(state);
    } catch {
      // A listener's failure must not break the page.
    }
  };
  try {
    if (win?.matchMedia?.('(display-mode: standalone)').matches) state = { canInstall: false, installed: true };
  } catch {
    // No matchMedia: treat the app as not installed.
  }
  const onPrompt = (e: Event) => {
    const event = e as InstallPromptEvent;
    if (typeof event.prompt !== 'function') return;
    event.preventDefault();
    deferred = event;
    if (!state.installed) set({ canInstall: true, installed: false });
  };
  const onInstalled = () => {
    deferred = null;
    set({ canInstall: false, installed: true });
  };
  try {
    win?.addEventListener('beforeinstallprompt', onPrompt);
    win?.addEventListener('appinstalled', onInstalled);
  } catch {
    // Listening is optional: without it the install item simply never appears.
  }
  return {
    get state() {
      return state;
    },
    async prompt() {
      const event = deferred;
      if (!event) return 'unavailable';
      // The browser allows one prompt per event, so the item hides whatever the answer.
      deferred = null;
      set({ canInstall: false, installed: state.installed });
      try {
        await event.prompt();
        const { outcome } = await event.userChoice;
        if (outcome === 'accepted') set({ canInstall: false, installed: true });
        return outcome;
      } catch {
        return 'dismissed';
      }
    },
    dispose() {
      try {
        win?.removeEventListener('beforeinstallprompt', onPrompt);
        win?.removeEventListener('appinstalled', onInstalled);
      } catch {
        // Nothing to clean up.
      }
    },
  };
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
