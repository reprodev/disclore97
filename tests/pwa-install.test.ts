import { describe, expect, it, vi } from 'vitest';
import { watchInstallPrompt } from '../src/pwa';
import type { InstallState, InstallWindow } from '../src/pwa';

/** A fake window: a real EventTarget, with an optional display-mode answer. */
function fakeWindow(standalone = false): InstallWindow & { target: EventTarget } {
  const target = new EventTarget();
  return {
    target,
    addEventListener: target.addEventListener.bind(target) as InstallWindow['addEventListener'],
    removeEventListener: target.removeEventListener.bind(target) as InstallWindow['removeEventListener'],
    matchMedia: ((q: string) => ({ matches: standalone && q === '(display-mode: standalone)' })) as unknown as Window['matchMedia'],
  };
}

/** A fake `beforeinstallprompt` event whose user choice is set up front. */
function installEvent(outcome: 'accepted' | 'dismissed') {
  const e = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: ReturnType<typeof vi.fn>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  };
  e.prompt = vi.fn(() => Promise.resolve());
  e.userChoice = Promise.resolve({ outcome });
  return e;
}

describe('watchInstallPrompt', () => {
  it('offers the install once the browser sends beforeinstallprompt, and suppresses its own banner', () => {
    const win = fakeWindow();
    const seen: InstallState[] = [];
    const w = watchInstallPrompt(win, (s) => seen.push(s));
    expect(w.state).toEqual({ canInstall: false, installed: false });
    const e = installEvent('accepted');
    win.target.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(w.state).toEqual({ canInstall: true, installed: false });
    expect(seen).toEqual([{ canInstall: true, installed: false }]);
  });

  it('prompt() shows the browser prompt once, reports the choice, and hides the offer', async () => {
    const win = fakeWindow();
    const w = watchInstallPrompt(win, () => {});
    const e = installEvent('accepted');
    win.target.dispatchEvent(e);
    await expect(w.prompt()).resolves.toBe('accepted');
    expect(e.prompt).toHaveBeenCalledTimes(1);
    expect(w.state).toEqual({ canInstall: false, installed: true });
    // The event cannot be used twice.
    await expect(w.prompt()).resolves.toBe('unavailable');
    expect(e.prompt).toHaveBeenCalledTimes(1);
  });

  it('a dismissed prompt hides the offer without marking the app installed', async () => {
    const win = fakeWindow();
    const w = watchInstallPrompt(win, () => {});
    win.target.dispatchEvent(installEvent('dismissed'));
    await expect(w.prompt()).resolves.toBe('dismissed');
    expect(w.state).toEqual({ canInstall: false, installed: false });
  });

  it('appinstalled marks the app installed, and a standalone window starts installed', () => {
    const win = fakeWindow();
    const w = watchInstallPrompt(win, () => {});
    win.target.dispatchEvent(installEvent('accepted'));
    win.target.dispatchEvent(new Event('appinstalled'));
    expect(w.state).toEqual({ canInstall: false, installed: true });

    const app = fakeWindow(true);
    const s = watchInstallPrompt(app, () => {});
    app.target.dispatchEvent(installEvent('accepted'));
    expect(s.state).toEqual({ canInstall: false, installed: true });
  });

  it('dispose stops listening, and an event without prompt() is ignored', () => {
    const win = fakeWindow();
    const onChange = vi.fn();
    const w = watchInstallPrompt(win, onChange);
    win.target.dispatchEvent(new Event('beforeinstallprompt'));
    expect(w.state.canInstall).toBe(false);
    w.dispose();
    win.target.dispatchEvent(installEvent('accepted'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is safe with no window at all, and never throws', async () => {
    const w = watchInstallPrompt(undefined, () => {});
    expect(w.state).toEqual({ canInstall: false, installed: false });
    await expect(w.prompt()).resolves.toBe('unavailable');
    expect(() => w.dispose()).not.toThrow();
    const broken = { addEventListener: () => { throw new Error('no'); }, removeEventListener: () => { throw new Error('no'); } } as unknown as InstallWindow;
    expect(() => watchInstallPrompt(broken, () => {}).dispose()).not.toThrow();
  });
});
