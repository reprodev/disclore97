import type { StorageLike } from './discLibrary';

/** Whether the Disc Assistant is shown: `on` or `off`. Missing means on, so a first visit gets the guide. */
export const ASSISTANT_KEY = 'disclore97.assistant';

/** Reads the Disc Assistant setting. Missing, unknown, or unreadable values mean on. Never throws. */
export function loadAssistant(storage: StorageLike | undefined): boolean {
  try {
    return storage?.getItem(ASSISTANT_KEY) !== 'off';
  } catch {
    return true;
  }
}

/** Saves the Disc Assistant setting. Returns false when storage is missing or refuses. */
export function saveAssistant(storage: StorageLike | undefined, on: boolean): boolean {
  if (!storage) return false;
  try {
    storage.setItem(ASSISTANT_KEY, on ? 'on' : 'off');
    return true;
  } catch {
    return false;
  }
}
