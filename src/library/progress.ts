import { BOOKMARK_PREFIX, MAX_BOOKMARKS, loadIdList, saveIdList } from './bookmarks';
import { DAILY_KEY, loadDailyBook } from './dailyChallenge';
import type { StorageLike } from './discLibrary';
import { LOCALE_KEY } from './locale';
import { MAX_VISITED, VISITED_PREFIX } from './visited';
import { WALLPAPER_KEY } from './wallpaper';
import { DEFAULT_LOCALE, isLocale } from '../i18n';
import type { Locale } from '../i18n';
import { isDateKey } from '../model/daily';
import type { DailyBook, DailyResult } from '../model/daily';
import type { LastVisit } from '../model/mastery';
import { DEFAULT_WALLPAPER, toWallpaper } from '../model/wallpapers';
import type { WallpaperId } from '../model/wallpapers';

/** Flashcards mastered on one disc, under their own key per disc, like bookmarks and visited articles. */
export const MASTERED_PREFIX = 'disclore97.mastered.';
export const MAX_MASTERED = 200;
/** KeepMaze victories across every disc: `{ v: 1, wins: { [discId]: count } }`. */
export const VICTORIES_KEY = 'disclore97.victories';
/** Where the reader left off: `{ v: 1, discId, sectionId? }`. */
export const LAST_VISIT_KEY = 'disclore97.lastVisit';

const ID = /^[A-Za-z0-9._:-]{1,160}$/;

/** Reads the flashcard ids mastered on one disc. Never throws. */
export function loadMastered(storage: StorageLike | undefined, discId: string): string[] {
  return loadIdList(storage, MASTERED_PREFIX, discId, MAX_MASTERED);
}

/** Adds newly mastered card ids to one disc's saved list (it only ever grows). Never throws. */
export function addMastered(storage: StorageLike | undefined, discId: string, ids: readonly string[]): boolean {
  const prev = loadMastered(storage, discId);
  const next = [...prev, ...ids.filter((id) => typeof id === 'string' && ID.test(id) && !prev.includes(id))];
  if (next.length === prev.length) return true;
  return saveIdList(storage, MASTERED_PREFIX, discId, next.slice(-MAX_MASTERED), MAX_MASTERED);
}

/** Reads every disc's KeepMaze victory count. Bad entries are dropped. Never throws. */
export function loadVictories(storage: StorageLike | undefined): Map<string, number> {
  const out = new Map<string, number>();
  if (!storage) return out;
  try {
    const raw = storage.getItem(VICTORIES_KEY);
    if (typeof raw !== 'string') return out;
    const p: unknown = JSON.parse(raw);
    const wins = typeof p === 'object' && p !== null ? (p as { wins?: unknown }).wins : undefined;
    if (typeof wins !== 'object' || wins === null || Array.isArray(wins)) return out;
    for (const [id, n] of Object.entries(wins as Record<string, unknown>)) {
      if (ID.test(id) && typeof n === 'number' && Number.isInteger(n) && n > 0 && n < 1e6) out.set(id, n);
    }
    return out;
  } catch {
    return out;
  }
}

/** Counts one more KeepMaze victory on a disc. Returns false when storage is missing or refuses. */
export function addVictory(storage: StorageLike | undefined, discId: string): boolean {
  if (!storage || !ID.test(discId)) return false;
  const wins = loadVictories(storage);
  wins.set(discId, (wins.get(discId) ?? 0) + 1);
  try {
    storage.setItem(VICTORIES_KEY, JSON.stringify({ v: 1, wins: Object.fromEntries(wins) }));
    return true;
  } catch {
    return false;
  }
}

/** Reads where the reader left off, or null. Never throws. */
export function loadLastVisit(storage: StorageLike | undefined): LastVisit | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(LAST_VISIT_KEY);
    if (typeof raw !== 'string') return null;
    const p: unknown = JSON.parse(raw);
    if (typeof p !== 'object' || p === null) return null;
    const { discId, sectionId } = p as { discId?: unknown; sectionId?: unknown };
    if (typeof discId !== 'string' || !ID.test(discId)) return null;
    return typeof sectionId === 'string' && ID.test(sectionId) ? { discId, sectionId } : { discId };
  } catch {
    return null;
  }
}

/** Saves where the reader is. Returns false when storage is missing or refuses. */
export function saveLastVisit(storage: StorageLike | undefined, visit: LastVisit): boolean {
  if (!storage || !ID.test(visit.discId)) return false;
  try {
    const body = visit.sectionId && ID.test(visit.sectionId) ? { v: 1, discId: visit.discId, sectionId: visit.sectionId } : { v: 1, discId: visit.discId };
    storage.setItem(LAST_VISIT_KEY, JSON.stringify(body));
    return true;
  } catch {
    return false;
  }
}

/** Clears the saved place, for example when its disc is removed. Never throws. */
export function clearLastVisit(storage: StorageLike | undefined): void {
  try {
    storage?.removeItem(LAST_VISIT_KEY);
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------------------------------------
 * Study Progress backup: every disclore97.* progress key in one portable .json file.
 *
 * The file holds read articles, bookmarks, mastered flashcards, KeepMaze victories, Daily Challenge
 * results, the wallpaper, and the shell language. Importing never trusts it: the whole file must
 * match the schema exactly, or nothing is written. A restore replaces the saved progress. If the
 * browser refuses part of the write, it tries its best to put the old values back.
 * ---------------------------------------------------------------------------------------------- */

/** Identifies a Study Progress backup file. */
export const PROGRESS_BACKUP_KIND = 'disclore97.studyProgress';
/** Largest backup file that will be read. Real backups are a few kilobytes. */
export const MAX_PROGRESS_BYTES = 1024 * 1024;
/** Most discs a backup may list under each kind of progress. */
export const MAX_BACKUP_DISCS = 200;
/** Most Daily Challenge days a backup may carry. */
export const MAX_BACKUP_DAYS = 366;
export const PROGRESS_FILE_NAME = 'disclore97-study-progress.json';

export interface StudyProgressBackup {
  kind: typeof PROGRESS_BACKUP_KIND;
  v: 1;
  /** Section ids read, per disc id. */
  visited: Record<string, string[]>;
  /** Bookmarked section ids, per disc id. */
  bookmarks: Record<string, string[]>;
  /** Mastered flashcard ids, per disc id. */
  mastered: Record<string, string[]>;
  /** KeepMaze victories, per disc id. */
  victories: Record<string, number>;
  dailyChallenge: DailyBook;
  /** Present only when a wallpaper other than the edition default is chosen. */
  wallpaper?: WallpaperId;
  /** Present only when the shell is not English. */
  locale?: Locale;
}

export type StudyProgressParse =
  | { ok: true; backup: StudyProgressBackup }
  | { ok: false; reason: 'unreadable' | 'tooLarge' | 'notJson' | 'invalid' };

const LISTS = [
  ['visited', VISITED_PREFIX, MAX_VISITED],
  ['bookmarks', BOOKMARK_PREFIX, MAX_BOOKMARKS],
  ['mastered', MASTERED_PREFIX, MAX_MASTERED],
] as const;
const BACKUP_FIELDS = new Set(['kind', 'v', 'visited', 'bookmarks', 'mastered', 'victories', 'dailyChallenge', 'wallpaper', 'locale']);
const MAX_DAILY_MS = 24 * 60 * 60 * 1000;
/** Names that would reach an object's prototype instead of becoming a key. */
const RESERVED = new Set(['__proto__', 'constructor', 'prototype']);
/** A disc, section, or card id that is safe to use as an object key. */
const safeId = (s: string): boolean => ID.test(s) && !RESERVED.has(s);

/** Every key in storage, or none when it cannot be listed. Never throws. */
function storageKeys(storage: StorageLike): string[] {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (typeof k === 'string') keys.push(k);
    }
    return keys;
  } catch {
    return [];
  }
}

function readRaw(storage: StorageLike, key: string): string | null {
  try {
    const v = storage.getItem(key);
    return typeof v === 'string' ? v : null;
  } catch {
    return null;
  }
}

/** Gathers the saved progress into a backup. Unreadable entries are left out. Never throws. */
export function exportStudyProgress(storage: StorageLike | undefined): StudyProgressBackup {
  const backup: StudyProgressBackup = { kind: PROGRESS_BACKUP_KIND, v: 1, visited: {}, bookmarks: {}, mastered: {}, victories: {}, dailyChallenge: {} };
  if (!storage) return backup;
  const keys = storageKeys(storage);
  for (const [field, prefix, max] of LISTS) {
    for (const key of keys) {
      if (!key.startsWith(prefix)) continue;
      const discId = key.slice(prefix.length);
      if (!safeId(discId) || Object.keys(backup[field]).length >= MAX_BACKUP_DISCS) continue;
      const ids = loadIdList(storage, prefix, discId, max).filter((id) => ID.test(id));
      if (ids.length > 0) backup[field][discId] = ids;
    }
  }
  for (const [id, n] of loadVictories(storage)) {
    if (safeId(id) && Object.keys(backup.victories).length < MAX_BACKUP_DISCS) backup.victories[id] = n;
  }
  const days = Object.entries(loadDailyBook(storage)).slice(-MAX_BACKUP_DAYS);
  for (const [day, discs] of days) {
    const kept = Object.entries(discs).filter(([id]) => safeId(id));
    if (kept.length > 0) backup.dailyChallenge[day] = Object.fromEntries(kept);
  }
  const wallpaper = readRaw(storage, WALLPAPER_KEY);
  if (wallpaper !== null && toWallpaper(wallpaper) === wallpaper && wallpaper !== DEFAULT_WALLPAPER) backup.wallpaper = wallpaper;
  const locale = readRaw(storage, LOCALE_KEY);
  if (isLocale(locale) && locale !== DEFAULT_LOCALE) backup.locale = locale;
  return backup;
}

/** Pretty-printed JSON for a backup, ready to write to a file. */
export function serializeStudyProgress(backup: StudyProgressBackup): string {
  return JSON.stringify(backup, null, 2) + '\n';
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
}

function idLists(v: unknown, max: number): Record<string, string[]> | null {
  if (!isPlainObject(v)) return null;
  const entries = Object.entries(v);
  if (entries.length > MAX_BACKUP_DISCS) return null;
  const out: Record<string, string[]> = {};
  for (const [discId, list] of entries) {
    if (!safeId(discId) || !Array.isArray(list) || list.length > max) return null;
    if (!list.every((id): id is string => typeof id === 'string' && ID.test(id))) return null;
    if (new Set(list).size !== list.length) return null;
    out[discId] = list.slice();
  }
  return out;
}

function victoryCounts(v: unknown): Record<string, number> | null {
  if (!isPlainObject(v)) return null;
  const entries = Object.entries(v);
  if (entries.length > MAX_BACKUP_DISCS) return null;
  const out: Record<string, number> = {};
  for (const [discId, n] of entries) {
    if (!safeId(discId) || typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n >= 1e6) return null;
    out[discId] = n;
  }
  return out;
}

function dailyResults(v: unknown): DailyBook | null {
  if (!isPlainObject(v)) return null;
  const days = Object.entries(v);
  if (days.length > MAX_BACKUP_DAYS) return null;
  const out: DailyBook = {};
  for (const [day, discs] of days) {
    if (!isDateKey(day) || !isPlainObject(discs)) return null;
    const entries = Object.entries(discs);
    if (entries.length > MAX_BACKUP_DISCS) return null;
    const kept: Record<string, DailyResult> = {};
    for (const [discId, run] of entries) {
      if (!safeId(discId) || !isPlainObject(run) || Object.keys(run).some((k) => k !== 'score' && k !== 'timeMs')) return null;
      const { score, timeMs } = run;
      if (typeof score !== 'number' || !Number.isFinite(score) || score < 0) return null;
      if (typeof timeMs !== 'number' || !Number.isFinite(timeMs) || timeMs < 0 || timeMs > MAX_DAILY_MS) return null;
      kept[discId] = { score, timeMs };
    }
    out[day] = kept;
  }
  return out;
}

/**
 * Reads the text of a backup file. The file must match the schema exactly: a known kind and
 * version, no unknown fields, safe ids, and every list and count within its cap. Never throws.
 */
export function parseStudyProgress(text: unknown): StudyProgressParse {
  if (typeof text !== 'string') return { ok: false, reason: 'unreadable' };
  if (text.length > MAX_PROGRESS_BYTES) return { ok: false, reason: 'tooLarge' };
  let p: unknown;
  try {
    p = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch {
    return { ok: false, reason: 'notJson' };
  }
  const invalid = { ok: false, reason: 'invalid' } as const;
  if (!isPlainObject(p) || p.kind !== PROGRESS_BACKUP_KIND || p.v !== 1) return invalid;
  if (Object.keys(p).some((k) => !BACKUP_FIELDS.has(k))) return invalid;
  const visited = idLists(p.visited, MAX_VISITED);
  const bookmarks = idLists(p.bookmarks, MAX_BOOKMARKS);
  const mastered = idLists(p.mastered, MAX_MASTERED);
  const victories = victoryCounts(p.victories);
  const dailyChallenge = dailyResults(p.dailyChallenge);
  if (!visited || !bookmarks || !mastered || !victories || !dailyChallenge) return invalid;
  const backup: StudyProgressBackup = { kind: PROGRESS_BACKUP_KIND, v: 1, visited, bookmarks, mastered, victories, dailyChallenge };
  if (p.wallpaper !== undefined) {
    if (typeof p.wallpaper !== 'string' || toWallpaper(p.wallpaper) !== p.wallpaper) return invalid;
    backup.wallpaper = p.wallpaper as WallpaperId;
  }
  if (p.locale !== undefined) {
    if (!isLocale(p.locale)) return invalid;
    backup.locale = p.locale;
  }
  return { ok: true, backup };
}

/** The storage keys a backup restores: every progress key that is saved now. */
function progressKeys(storage: StorageLike): string[] {
  const fixed = new Set<string>([VICTORIES_KEY, DAILY_KEY, WALLPAPER_KEY, LOCALE_KEY]);
  return storageKeys(storage).filter((k) => fixed.has(k) || LISTS.some(([, prefix]) => k.startsWith(prefix)));
}

/**
 * Replaces the saved progress with a parsed backup. When the browser refuses any write, it makes a
 * best-effort attempt to put the previous values back, and returns false. Never throws.
 */
export function restoreStudyProgress(storage: StorageLike | undefined, backup: StudyProgressBackup): boolean {
  if (!storage) return false;
  const writes = new Map<string, string>();
  for (const [field, prefix, max] of LISTS) {
    for (const [discId, ids] of Object.entries(backup[field])) {
      if (ids.length > 0) writes.set(prefix + discId, JSON.stringify({ v: 1, sections: ids.slice(0, max) }));
    }
  }
  if (Object.keys(backup.victories).length > 0) writes.set(VICTORIES_KEY, JSON.stringify({ v: 1, wins: backup.victories }));
  if (Object.keys(backup.dailyChallenge).length > 0) writes.set(DAILY_KEY, JSON.stringify({ v: 1, days: backup.dailyChallenge }));
  if (backup.wallpaper && backup.wallpaper !== DEFAULT_WALLPAPER) writes.set(WALLPAPER_KEY, backup.wallpaper);
  if (backup.locale && backup.locale !== DEFAULT_LOCALE) writes.set(LOCALE_KEY, backup.locale);

  const before = new Map<string, string>();
  for (const key of progressKeys(storage)) {
    const v = readRaw(storage, key);
    if (v !== null) before.set(key, v);
  }
  try {
    for (const key of before.keys()) if (!writes.has(key)) storage.removeItem(key);
    for (const [key, value] of writes) storage.setItem(key, value);
    return true;
  } catch {
    try {
      for (const key of writes.keys()) if (!before.has(key)) storage.removeItem(key);
      for (const [key, value] of before) storage.setItem(key, value);
    } catch {
      /* The browser refused the rollback too; nothing more can be done. */
    }
    return false;
  }
}
