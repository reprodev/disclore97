/**
 * Showcase Mode (`?demo=1`): a fixed, rich set of saved progress for demo recordings.
 *
 * The seed is written to a storage of its own (the tab's sessionStorage, or memory), never to the
 * visitor's localStorage, so a demo can never overwrite real progress and a normal visit afterwards
 * is exactly as before. It is written once per session (a marker key records it) and again only on
 * Reset Demo. Everything written goes through the same savers and limits as real progress.
 */
import { castlesDisc, halloweenDisc, retroDisc } from '../discs';
import { compileDisc } from '../model/compiler';
import type { ExtractedSource } from '../model/compiler';
import { dateKey } from '../model/daily';
import type { DailyBook } from '../model/daily';
import { buildFlashcards } from '../model/flashcards';
import type { DiscManifest } from '../model/manifest';
import { saveAssistant } from './assistant';
import { saveBest } from './best';
import { saveBookmarks, saveIdList } from './bookmarks';
import { saveDailyBook } from './dailyChallenge';
import { createDiscLibrary } from './discLibrary';
import type { StorageLike } from './discLibrary';
import { MASTERED_PREFIX, MAX_MASTERED, saveLastVisit, VICTORIES_KEY } from './progress';
import { saveVisited } from './visited';

/** Marks a storage as seeded. Bump the version when the seed changes, so old sessions reseed. */
export const DEMO_SEED_KEY = 'disclore97.demoSeed';
export const DEMO_SEED_VERSION = '3';
/** The disc Showcase Mode opens. */
export const DEMO_DISC_ID = castlesDisc.disc_id;
/** The article Showcase Mode opens, and Continue Studying points at. */
export const DEMO_SECTION_ID = castlesDisc.sections[1]!.section_id;

/** Two original study notes, burned like any Markdown disc. Fixed text, so the discs are always the same. */
const DEMO_SOURCES: readonly ExtractedSource[] = [
  {
    title: 'Lighthouses & Fresnel Lenses',
    headings: ['Why Lighthouses', 'The Fresnel Lens', 'Keepers and Clockwork', 'Automation', 'Lighthouses Today'],
    paragraphs: [
      'A lighthouse marks a dangerous coast or a safe harbour entrance with a light that ships can see from far out at sea.',
      'Each light has its own pattern of flashes, so a navigator can tell one lighthouse from another at night.',
      'A Fresnel lens bends light with rings of glass prisms, so a small lamp can be seen many miles away.',
      'The rings made the lens far thinner and lighter than a single solid lens of the same power.',
      'Keepers trimmed the wicks, cleaned the glass, and wound the clockwork that turned the lens through the night.',
      'Logbooks kept by keepers record storms, shipwrecks, and the hours the light was lit.',
      'Electric lamps and automatic switches let most lights run without a keeper living on site.',
      'Many old towers are now museums, and some still guide ships alongside satellite navigation.',
    ],
    metadata: { kind: 'markdown', source: 'DiscLore demo notes: lighthouses' },
  },
  {
    title: 'Tide Pools of the Rocky Shore',
    headings: ['The Intertidal Zone', 'Anemones and Urchins', 'Hermit Crabs', 'Surviving Low Tide', 'Visiting Gently'],
    paragraphs: [
      'Tide pools form in rock hollows that keep seawater when the tide goes out twice a day.',
      'The intertidal zone is divided into bands by how long each part stays underwater.',
      'Sea anemones close up into soft knobs at low tide to hold in water and avoid drying out.',
      'Sea urchins graze on algae with five teeth arranged in a ring under their spiny shell.',
      'Hermit crabs live in empty snail shells and move into a larger one as they grow.',
      'Animals in tide pools cope with warm water, low oxygen, and changing saltiness every day.',
      'Turning a rock over and putting it back the same way keeps the animals under it safe.',
      'Visitors are asked to look closely, touch gently, and leave every animal where it was found.',
    ],
    metadata: { kind: 'markdown', source: 'DiscLore demo notes: tide pools' },
  },
];

/**
 * A short original study note written in Arabic, burned as an Arabic disc. It gives a demo in the
 * Arabic shell an authentic right-to-left article that opens offline. It is only ever seeded in
 * Showcase Mode, and no English disc is translated: this is its own disc in its own language.
 */
const DEMO_ARABIC_SOURCE: ExtractedSource = {
  title: 'الأسطرلاب',
  // Five headings and one paragraph each, so every paragraph sits under its own heading.
  headings: ['ما هو الأسطرلاب', 'أجزاء الأسطرلاب', 'معرفة الوقت', 'الأسطرلاب في العالم الإسلامي', 'الأسطرلاب اليوم'],
  paragraphs: [
    'الأسطرلاب أداة فلكية قديمة تُستخدم لقياس ارتفاع الشمس والنجوم فوق الأفق.',
    'يتكوّن من قرص معدني تدور فوقه شبكة مثقّبة تُظهر مواقع النجوم اللامعة.',
    'استعمله الفلكيون لمعرفة الوقت في الليل والنهار ولتحديد مواقيت الصلاة.',
    'انتشر استخدامه في العالم الإسلامي في العصور الوسطى، ثم انتقل إلى أوروبا.',
    'تُعرض اليوم أسطرلابات قديمة كثيرة في المتاحف بوصفها تحفًا علمية وفنية.',
  ],
  metadata: { kind: 'markdown', source: 'ملاحظات DiscLore التجريبية: الأسطرلاب' },
};

/** The disc language of the Arabic demo disc. */
export const DEMO_ARABIC_LANGUAGE = 'ar';

/**
 * The three burned demo discs, compiled from the fixed notes above: two English notes and one Arabic
 * note. Pure: the same discs every time.
 */
export function demoBurnedDiscs(): DiscManifest[] {
  return [...DEMO_SOURCES.map((s) => compileDisc(s)), compileDisc(DEMO_ARABIC_SOURCE, { language: DEMO_ARABIC_LANGUAGE })];
}

/** Whether the storage already holds the current demo seed. Never throws. */
export function isDemoSeeded(storage: StorageLike | undefined): boolean {
  try {
    return storage?.getItem(DEMO_SEED_KEY) === DEMO_SEED_VERSION;
  } catch {
    return false;
  }
}

/** Removes every disclore97.* key from the storage. Never throws. */
function clearDiscLore(storage: StorageLike): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (typeof k === 'string' && k.startsWith('disclore97.')) keys.push(k);
    }
    for (const k of keys) storage.removeItem(k);
  } catch {
    /* ignore */
  }
}

const ids = (d: DiscManifest, n: number) => d.sections.slice(0, n).map((s) => s.section_id);

/**
 * Writes the demo seed: 3 burned discs (one of them in Arabic), read articles on three discs (one fully read), bookmarks,
 * mastered flashcards, KeepMaze victories and Personal Bests, a few days of Daily Challenge results,
 * a last visit for Continue Studying, and the Disc Assistant on. Skipped when the storage is already
 * seeded, unless `force` (Reset Demo) is set, which clears every disclore97.* key first.
 * Returns true when it wrote the seed. Never throws.
 */
export function seedDemo(storage: StorageLike | undefined, options: { today: Date; force?: boolean }): boolean {
  if (!storage) return false;
  if (!options.force && isDemoSeeded(storage)) return false;
  try {
    clearDiscLore(storage);
    const burned = demoBurnedDiscs();
    const library = createDiscLibrary(storage);
    for (const m of burned) library.save(m);

    // Study Mastery: Halloween fully read, Castles nearly, Retro started, and the first burned disc begun.
    saveVisited(storage, halloweenDisc.disc_id, ids(halloweenDisc, halloweenDisc.sections.length));
    saveVisited(storage, castlesDisc.disc_id, ids(castlesDisc, castlesDisc.sections.length - 1));
    saveVisited(storage, retroDisc.disc_id, ids(retroDisc, 3));
    saveVisited(storage, burned[0]!.disc_id, ids(burned[0]!, 2));

    // Mastered flashcards on three discs.
    const master = (d: DiscManifest, n: number) =>
      saveIdList(storage, MASTERED_PREFIX, d.disc_id, buildFlashcards(d).slice(0, n).map((c) => c.id), MAX_MASTERED);
    master(castlesDisc, 6);
    master(halloweenDisc, 4);
    master(retroDisc, 2);

    // Bookmarks.
    saveBookmarks(storage, castlesDisc.disc_id, [castlesDisc.sections[0]!.section_id, castlesDisc.sections[2]!.section_id]);
    saveBookmarks(storage, burned[0]!.disc_id, [burned[0]!.sections[1]!.section_id]);

    // KeepMaze: victories, Personal Bests, and Daily Challenge history for today and the two days before.
    storage.setItem(VICTORIES_KEY, JSON.stringify({ v: 1, wins: { [castlesDisc.disc_id]: 3, [halloweenDisc.disc_id]: 1 } }));
    saveBest(storage, castlesDisc.disc_id, { bestScore: 840, bestRank: 'Royal Archivist' });
    saveBest(storage, halloweenDisc.disc_id, { bestScore: 610, bestRank: 'Court Scholar' });
    const day = (offset: number) => {
      const d = new Date(options.today.getTime());
      d.setDate(d.getDate() - offset);
      return dateKey(d);
    };
    const book: DailyBook = {
      [day(2)]: { [castlesDisc.disc_id]: { score: 520, timeMs: 241_000 } },
      [day(1)]: { [castlesDisc.disc_id]: { score: 690, timeMs: 198_000 }, [halloweenDisc.disc_id]: { score: 430, timeMs: 265_000 } },
      [day(0)]: { [castlesDisc.disc_id]: { score: 760, timeMs: 174_000 } },
    };
    saveDailyBook(storage, book);

    saveLastVisit(storage, { discId: DEMO_DISC_ID, sectionId: DEMO_SECTION_ID });
    saveAssistant(storage, true);
    storage.setItem(DEMO_SEED_KEY, DEMO_SEED_VERSION);
    return true;
  } catch {
    return false;
  }
}

/** An in-memory storage, for Showcase Mode when sessionStorage is not available. */
export function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
  };
}

/** The tab's sessionStorage, or undefined when it is missing or blocked. Never throws. */
export function getSessionStorage(): StorageLike | undefined {
  try {
    if (typeof sessionStorage === 'undefined') return undefined;
    const s = sessionStorage;
    void s.length;
    return s;
  } catch {
    return undefined;
  }
}
