import { useCallback, useEffect, useRef, useState } from 'react';
import { watchInstallPrompt } from '../pwa';
import type { InstallPromptWatcher, InstallState, InstallWindow } from '../pwa';

/**
 * The browser's install offer, for the Start menu's "Install DiscLore '97" item. `install` is
 * undefined while there is nothing to offer, so the item can simply be left out.
 */
export function useInstallPrompt(win: InstallWindow | undefined = typeof window === 'undefined' ? undefined : window): {
  state: InstallState;
  install: (() => void) | undefined;
} {
  const [state, setState] = useState<InstallState>({ canInstall: false, installed: false });
  const watcher = useRef<InstallPromptWatcher | null>(null);
  useEffect(() => {
    const w = watchInstallPrompt(win, setState);
    watcher.current = w;
    setState(w.state);
    return () => {
      w.dispose();
      watcher.current = null;
    };
  }, [win]);
  const run = useCallback(() => {
    void watcher.current?.prompt();
  }, []);
  return { state, install: state.canInstall && !state.installed ? run : undefined };
}
