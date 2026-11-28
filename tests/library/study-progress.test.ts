import { describe, expect, it } from 'vitest';
import { BOOKMARK_PREFIX } from '../../src/library/bookmarks';
import { DAILY_KEY } from '../../src/library/dailyChallenge';
import type { StorageLike } from '../../src/library/discLibrary';
import { LOCALE_KEY } from '../../src/library/locale';
import {
  exportStudyProgress,
  MASTERED_PREFIX,
  MAX_PROGRESS_BYTES,
  parseStudyProgress,
  PROGRESS_BACKUP_KIND,
  restoreStudyProgress,
  serializeStudyProgress,
  VICTORIES_KEY,
} from '../../src/library/progress';
import { VISITED_PREFIX } from '../../src/library/visited';
import { WALLPAPER_KEY } from '../../src/library/wallpaper';

function memoryStorage(init: Record<string, string> = {}): StorageLike & { map: Map<string, string> } {
  const map = new Map(Object.entries(init));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

const list = (ids: string[]) => JSON.stringify({ v: 1, sections: ids });

/** A browser with some of every kind of progress, plus a saved disc that is not progress. */
const seeded = () =>
  memoryStorage({
    [VISITED_PREFIX + 'castles']: list(['s1', 's2']),
    [VISITED_PREFIX + 'retro']: list(['r1']),
    [BOOKMARK_PREFIX + 'castles']: list(['s2']),
    [MASTERED_PREFIX + 'castles']: list(['q-01', 'fact-s1-0']),
    [VICTORIES_KEY]: JSON.stringify({ v: 1, wins: { castles: 2 } }),
    [DAILY_KEY]: JSON.stringify({ v: 1, days: { '2026-11-27': { castles: { score: 120, timeMs: 64000 } } } }),
    [WALLPAPER_KEY]: 'blueprint',
    [LOCALE_KEY]: 'de',
    'disclore97.disc.0001': '{"keep":"me"}',
  });

const good = () => serializeStudyProgress(exportStudyProgress(seeded()));

describe('Study Progress backup', () => {
  it('exports every progress key, and nothing else', () => {
    const b = exportStudyProgress(seeded());
    expect(b).toEqual({
      kind: PROGRESS_BACKUP_KIND,
      v: 1,
      visited: { castles: ['s1', 's2'], retro: ['r1'] },
      bookmarks: { castles: ['s2'] },
      mastered: { castles: ['q-01', 'fact-s1-0'] },
      victories: { castles: 2 },
      dailyChallenge: { '2026-11-27': { castles: { score: 120, timeMs: 64000 } } },
      wallpaper: 'blueprint',
      locale: 'de',
    });
    expect(JSON.stringify(b)).not.toContain('keep');
    expect(exportStudyProgress(undefined)).toEqual({ kind: PROGRESS_BACKUP_KIND, v: 1, visited: {}, bookmarks: {}, mastered: {}, victories: {}, dailyChallenge: {} });
  });

  it('round-trips: export, parse, and restore into another browser give the same progress', () => {
    const parsed = parseStudyProgress(good());
    if (!parsed.ok) throw new Error(parsed.reason);
    const other = memoryStorage({ [VISITED_PREFIX + 'stale']: list(['x']), 'disclore97.disc.0009': 'disc' });
    expect(restoreStudyProgress(other, parsed.backup)).toBe(true);
    expect(exportStudyProgress(other)).toEqual(exportStudyProgress(seeded()));
    // Restore replaces progress: old progress keys go, saved discs and other keys stay.
    expect(other.map.has(VISITED_PREFIX + 'stale')).toBe(false);
    expect(other.map.get('disclore97.disc.0009')).toBe('disc');
    expect(other.map.get(VISITED_PREFIX + 'castles')).toBe(list(['s1', 's2']));
    expect(other.map.get(WALLPAPER_KEY)).toBe('blueprint');
    expect(other.map.get(LOCALE_KEY)).toBe('de');
  });

  it('a backup without a wallpaper or language restores the defaults', () => {
    const parsed = parseStudyProgress(serializeStudyProgress(exportStudyProgress(memoryStorage())));
    if (!parsed.ok) throw new Error(parsed.reason);
    const s = seeded();
    expect(restoreStudyProgress(s, parsed.backup)).toBe(true);
    expect([...s.map.keys()]).toEqual(['disclore97.disc.0001']);
  });

  it('accepts a byte-order mark', () => {
    expect(parseStudyProgress('\uFEFF' + good()).ok).toBe(true);
  });

  const mutate = (fn: (b: Record<string, unknown>) => void) => {
    const b = JSON.parse(good()) as Record<string, unknown>;
    fn(b);
    return JSON.stringify(b);
  };

  it.each([
    ['not a string', 42, 'unreadable'],
    ['too large', ' '.repeat(MAX_PROGRESS_BYTES + 1), 'tooLarge'],
    ['not JSON', '{ visited: ', 'notJson'],
    ['an array', '[]', 'invalid'],
    ['a disc image', JSON.stringify({ disc_id: 'castles', title: 'x' }), 'invalid'],
  ] as const)('rejects a file that is %s', (_name, text, reason) => {
    expect(parseStudyProgress(text)).toEqual({ ok: false, reason });
  });

  it.each([
    ['a wrong kind', (b: Record<string, unknown>) => (b.kind = 'disclore97.disc')],
    ['a newer version', (b: Record<string, unknown>) => (b.v = 2)],
    ['an unknown field', (b: Record<string, unknown>) => (b.extra = 1)],
    ['a missing field', (b: Record<string, unknown>) => delete b.mastered],
    ['a list that is not an array', (b: Record<string, unknown>) => (b.visited = { castles: 's1' })],
    ['an unsafe disc id', (b: Record<string, unknown>) => (b.visited = { '<script>': ['s1'] })],
    ['an unsafe section id', (b: Record<string, unknown>) => (b.bookmarks = { castles: ['s1"><img>'] })],
    ['a duplicate id', (b: Record<string, unknown>) => (b.mastered = { castles: ['q-01', 'q-01'] })],
    ['an over-long list', (b: Record<string, unknown>) => (b.bookmarks = { castles: Array.from({ length: 101 }, (_, i) => `s${i}`) })],
    ['a zero victory count', (b: Record<string, unknown>) => (b.victories = { castles: 0 })],
    ['a fractional victory count', (b: Record<string, unknown>) => (b.victories = { castles: 1.5 })],
    ['a bad Daily Challenge date', (b: Record<string, unknown>) => (b.dailyChallenge = { tomorrow: { castles: { score: 1, timeMs: 1 } } })],
    ['an extra Daily Challenge field', (b: Record<string, unknown>) => (b.dailyChallenge = { '2026-11-27': { castles: { score: 1, timeMs: 1, cheat: true } } })],
    ['a negative score', (b: Record<string, unknown>) => (b.dailyChallenge = { '2026-11-27': { castles: { score: -1, timeMs: 1 } } })],
    ['an unknown wallpaper', (b: Record<string, unknown>) => (b.wallpaper = 'url(evil)')],
    ['an unknown language', (b: Record<string, unknown>) => (b.locale = 'sv')],
  ])('rejects a backup with %s, and nothing is written', (_name, fn) => {
    const result = parseStudyProgress(mutate(fn));
    expect(result).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects a __proto__ key written into the file', () => {
    const text = good().replace('"bookmarks": {', '"bookmarks": { "__proto__": ["s1"],');
    expect(text).toContain('"__proto__"');
    expect(parseStudyProgress(text)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('puts the old progress back when the browser refuses part of a restore', () => {
    const parsed = parseStudyProgress(good());
    if (!parsed.ok) throw new Error(parsed.reason);
    const s = memoryStorage({ [VISITED_PREFIX + 'old']: list(['o1']), [LOCALE_KEY]: 'fr' });
    const before = new Map(s.map);
    let writes = 0;
    const flaky: StorageLike = {
      get length() {
        return s.length;
      },
      key: (i) => s.key(i),
      getItem: (k) => s.getItem(k),
      removeItem: (k) => s.removeItem(k),
      setItem: (k, v) => {
        writes += 1;
        if (writes === 3) throw new Error('QuotaExceededError');
        s.setItem(k, v);
      },
    };
    expect(restoreStudyProgress(flaky, parsed.backup)).toBe(false);
    expect(s.map).toEqual(before);
  });

  it('never throws when storage is missing or broken', () => {
    const parsed = parseStudyProgress(good());
    if (!parsed.ok) throw new Error(parsed.reason);
    const broken: StorageLike = {
      get length(): number {
        throw new Error('x');
      },
      key: () => {
        throw new Error('x');
      },
      getItem: () => {
        throw new Error('x');
      },
      setItem: () => {
        throw new Error('x');
      },
      removeItem: () => {
        throw new Error('x');
      },
    };
    expect(restoreStudyProgress(undefined, parsed.backup)).toBe(false);
    expect(restoreStudyProgress(broken, parsed.backup)).toBe(false);
    expect(exportStudyProgress(broken).visited).toEqual({});
  });
});
