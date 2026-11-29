// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import { BootSplash } from '../../src/components/BootSplash';
import { castlesDisc, halloweenDisc, prebakedDiscs, retroDisc } from '../../src/discs';
import { loadDisc } from '../../src/discs/loader';
import { LOCALES, TABLES } from '../../src/i18n';
import { loadBest } from '../../src/library/best';
import { loadBookmarks } from '../../src/library/bookmarks';
import { loadDailyBook } from '../../src/library/dailyChallenge';
import { createDiscLibrary, type StorageLike } from '../../src/library/discLibrary';
import { DEMO_DISC_ID, DEMO_SECTION_ID, DEMO_SEED_KEY, demoBurnedDiscs, isDemoSeeded, seedDemo } from '../../src/library/demoSeed';
import { loadLastVisit, loadMastered, loadVictories } from '../../src/library/progress';
import { THEME_KEY } from '../../src/library/theme';
import { loadVisited } from '../../src/library/visited';
import { dateKey } from '../../src/model/daily';
import { parseDeepLink } from '../../src/model/deepLink';
import { parseShowcase, showcaseTarget, skipsSplash } from '../../src/model/showcase';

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

const TODAY = new Date(2026, 10, 23, 9, 0);
const discs = [castlesDisc, retroDisc, halloweenDisc];
const demo = (sel: string) => document.querySelector(`[data-demo="${sel}"]`) as HTMLElement | null;
const editionClass = () => [...document.documentElement.classList].find((c) => c.startsWith('theme-')) ?? 'classic';

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.className = '';
});

describe('parseShowcase', () => {
  it('reads demo, open, and theme, and ignores anything else', () => {
    expect(parseShowcase('')).toEqual({ demo: false });
    expect(parseShowcase('?demo=1')).toEqual({ demo: true });
    expect(parseShowcase('demo=true&open=KeepMaze&theme=Haunted')).toEqual({ demo: true, open: 'keepmaze', theme: 'haunted' });
    for (const open of ['display', 'language', 'booklet', 'keepmaze', 'assistant'] as const) expect(parseShowcase(`?open=${open}`).open).toBe(open);
    expect(parseShowcase('?theme=classic97').theme).toBe('classic');
    expect(parseShowcase('?theme=classic').theme).toBe('classic');
    expect(parseShowcase('?theme=christmas').theme).toBe('christmas');
    expect(parseShowcase('?open=dictionary').open).toBe('dictionary');
    expect(parseShowcase('?open=Archivist').open).toBe('dictionary');
    for (const bad of ['?demo=0', '?demo=yes', '?open=librarian', '?open=<script>', '?open=__proto__', '?theme=solstice', '?theme=neon']) {
      expect(parseShowcase(bad), bad).toEqual({ demo: false });
    }
  });

  it('skips the splash for demo or open, but a theme alone keeps it', () => {
    expect(skipsSplash(parseShowcase('?demo=1'))).toBe(true);
    expect(skipsSplash(parseShowcase('?open=display'))).toBe(true);
    expect(skipsSplash(parseShowcase('?theme=haunted'))).toBe(false);
  });
});

describe('showcaseTarget', () => {
  const sc = (q: string) => parseShowcase(q);
  const dl = (q: string) => parseDeepLink(q);
  const firstDungeon = castlesDisc.dungeons[0]!.dungeon_id;

  it('without showcase parameters it is the ordinary deep link', () => {
    expect(showcaseTarget(dl(''), sc(''), discs, 'castles')).toBeNull();
    expect(showcaseTarget(dl('?disc=retro-dialup'), sc(''), discs, 'castles')).toEqual({ discId: 'retro-dialup', view: null });
  });

  it('Showcase Mode opens the demo disc at its seeded article, unless the link names another disc', () => {
    expect(showcaseTarget(dl(''), sc('?demo=1'), discs, 'castles', DEMO_SECTION_ID)).toEqual({ discId: 'castles', view: { kind: 'section', section_id: DEMO_SECTION_ID } });
    expect(showcaseTarget(dl('?disc=retro-dialup'), sc('?demo=1'), discs, 'castles', DEMO_SECTION_ID)!.discId).toBe('retro-dialup');
  });

  it('open=keepmaze and open=booklet pick a disc, and open=assistant stays on Home', () => {
    expect(showcaseTarget(dl(''), sc('?open=keepmaze&demo=1'), discs, 'castles')).toEqual({ discId: 'castles', view: { kind: 'keepmaze', dungeon_id: firstDungeon } });
    // Without the demo, the first mounted disc is used.
    expect(showcaseTarget(dl(''), sc('?open=keepmaze'), [retroDisc, castlesDisc], 'castles')!.discId).toBe('retro-dialup');
    expect(showcaseTarget(dl(''), sc('?open=booklet&demo=1'), discs, 'castles')).toEqual({ discId: 'castles', view: { kind: 'section', section_id: castlesDisc.sections[0]!.section_id }, booklet: true });
    const sec = castlesDisc.sections[3]!.section_id;
    expect(showcaseTarget(dl(`?disc=castles&section=${sec}`), sc('?open=booklet'), discs, 'castles')!.view).toEqual({ kind: 'section', section_id: sec });
    expect(showcaseTarget(dl(''), sc('?open=assistant&demo=1'), discs, 'castles')).toBeNull();
    expect(showcaseTarget(dl(''), sc('?open=keepmaze'), [], 'castles')).toBeNull();
  });
});

describe('seedDemo', () => {
  it('writes rich progress: 2 burned discs, read articles, mastered cards, bookmarks, scores, and daily runs', () => {
    const s = memoryStorage();
    expect(seedDemo(s, { today: TODAY })).toBe(true);
    const burned = createDiscLibrary(s).load();
    expect(burned).toHaveLength(2);
    for (const m of burned) expect(loadDisc(m, false).ok).toBe(true);
    expect(burned.map((m) => m.disc_id)).toEqual(demoBurnedDiscs().map((m) => m.disc_id));
    expect(loadVisited(s, 'halloween')).toHaveLength(halloweenDisc.sections.length);
    expect(loadVisited(s, 'castles').length).toBeGreaterThan(2);
    expect(loadMastered(s, 'castles')).toHaveLength(6);
    expect(loadBookmarks(s, 'castles')).toHaveLength(2);
    expect(loadVictories(s).get('castles')).toBe(3);
    expect(loadBest(s, 'castles')).toEqual({ bestScore: 840, bestRank: 'Royal Archivist' });
    const book = loadDailyBook(s);
    expect(Object.keys(book)).toHaveLength(3);
    expect(book[dateKey(TODAY)]!.castles!.score).toBe(760);
    expect(loadLastVisit(s)).toEqual({ discId: DEMO_DISC_ID, sectionId: DEMO_SECTION_ID });
    expect(isDemoSeeded(s)).toBe(true);
  });

  it('seeds once per storage, and Reset (force) clears and seeds again', () => {
    const s = memoryStorage();
    seedDemo(s, { today: TODAY });
    s.setItem('disclore97.visited.castles', JSON.stringify({ v: 1, sections: [] }));
    s.setItem('disclore97.wallpaper', 'blueprint');
    expect(seedDemo(s, { today: TODAY })).toBe(false);
    expect(s.map.get('disclore97.wallpaper')).toBe('blueprint');
    expect(seedDemo(s, { today: TODAY, force: true })).toBe(true);
    expect(s.map.has('disclore97.wallpaper')).toBe(false);
    expect(loadVisited(s, 'castles').length).toBeGreaterThan(2);
    // Keys that are not DiscLore's are left alone.
    s.setItem('other.app', 'x');
    seedDemo(s, { today: TODAY, force: true });
    expect(s.map.get('other.app')).toBe('x');
  });

  it('never throws on a missing or refusing storage', () => {
    expect(seedDemo(undefined, { today: TODAY })).toBe(false);
    const broken: StorageLike = {
      get length(): number {
        throw new Error('x');
      },
      key: () => null,
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
    };
    expect(() => seedDemo(broken, { today: TODAY })).not.toThrow();
  });
});

describe('?demo=1 in the app', () => {
  it('opens the demo disc at once, with the demo tray, and Home shows the seeded progress', async () => {
    const user = userEvent.setup();
    const storage = memoryStorage();
    render(<App sources={[...prebakedDiscs]} storage={storage} search="?demo=1" />);
    expect(document.querySelector('.boot-splash')).toBeNull();
    const section = castlesDisc.sections.find((s) => s.section_id === DEMO_SECTION_ID)!;
    expect(document.querySelector('article.article-viewer h1')!.textContent).toBe(section.title);
    expect(demo('demo-tray')).not.toBeNull();
    expect(storage.map.get(DEMO_SEED_KEY)).toBe('1');
    // Close the disc to reach the Home launcher.
    await user.click(demo('start-button')!);
    await user.click(screen.getByRole('menuitem', { name: 'Close All Windows' }));
    // Two burned CD-Rs on the shelf, progress badges, and a stamp on the cleared disc.
    expect(screen.getByRole('tab', { name: /^Burned CD-Rs \(2\)/ })).toBeTruthy();
    const strip = document.querySelector('.home-mastery')!;
    expect(strip.textContent).toMatch(/[1-9]\d*\/\d+/);
    expect(document.querySelectorAll('.pack-progress__stamp').length).toBeGreaterThanOrEqual(2);
    expect(demo('assistant')!.getAttribute('data-tip')).toBe('welcomeBack');
  });

  it('with no storage given, seeds sessionStorage and never touches localStorage', () => {
    render(<App search="?demo=1" />);
    expect(sessionStorage.getItem(DEMO_SEED_KEY)).toBe('1');
    const local = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k) => k?.startsWith('disclore97.'));
    expect(local).toEqual([]);
  });

  it('a normal visit is unchanged: no seed, no demo tray', () => {
    const storage = memoryStorage();
    render(<App sources={[castlesDisc]} storage={storage} />);
    expect(demo('demo-tray')).toBeNull();
    expect(storage.map.size).toBe(0);
    expect(screen.getByRole('tab', { name: /^Burned CD-Rs \(0\)/ })).toBeTruthy();
  });

  it('the tray switches editions in one click, and Reset Demo puts the seed back', async () => {
    const user = userEvent.setup();
    const storage = memoryStorage();
    render(<App sources={[...prebakedDiscs]} storage={storage} search="?demo=1" />);
    expect(editionClass()).toBe('classic');
    await user.click(demo('demo-next-edition')!);
    expect(editionClass()).toBe('theme-haunted');
    expect(demo('demo-next-edition')!.getAttribute('data-edition')).toBe('haunted');
    storage.removeItem('disclore97.visited.halloween');
    await user.click(demo('demo-reset')!);
    expect(editionClass()).toBe('classic');
    expect(loadVisited(storage, 'halloween')).toHaveLength(halloweenDisc.sections.length);
    expect(document.querySelector('article.article-viewer h1')!.textContent).toBe(castlesDisc.sections[1]!.title);
  });
});

describe('?open= and ?theme= links', () => {
  const open = (q: string, storage = memoryStorage()) => render(<App sources={[...prebakedDiscs]} storage={storage} search={q} />);

  it('open=display and open=language show their dialogs on load', () => {
    open('?open=display');
    expect(screen.getByRole('dialog', { name: /Display Properties/ })).toBeTruthy();
    cleanup();
    open('?open=language&demo=1');
    expect(screen.getByRole('dialog', { name: 'Language' })).toBeTruthy();
    expect(demo('language-ar')).not.toBeNull();
  });

  it('open=keepmaze shows the KeepMaze Welcome card, and open=booklet shows the booklet tab', () => {
    open('?open=keepmaze&demo=1');
    expect(demo('keepmaze-start')).not.toBeNull();
    cleanup();
    open('?open=booklet&demo=1');
    expect(demo('booklet-tab')!.getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('.booklet')).not.toBeNull();
  });

  it('open=dictionary, and its alias open=archivist, show the Dictionary on load', () => {
    open('?open=archivist&demo=1');
    expect(screen.getByRole('dialog', { name: /Dictionary/ })).toBeTruthy();
    cleanup();
    open('?open=dictionary');
    expect(screen.getByRole('dialog', { name: /Dictionary/ })).toBeTruthy();
  });

  it('open=assistant shows the Disc Assistant on Home even when it was turned off', () => {
    open('?open=assistant', memoryStorage({ 'disclore97.assistant': 'off' }));
    expect(demo('assistant')).not.toBeNull();
  });

  it('theme=haunted and theme=christmas apply for the visit without being saved', () => {
    const storage = memoryStorage();
    open('?theme=haunted', storage);
    expect(editionClass()).toBe('theme-haunted');
    expect(storage.map.has(THEME_KEY)).toBe(false);
    cleanup();
    open('?theme=christmas&open=keepmaze');
    expect(editionClass()).toBe('theme-christmas');
    cleanup();
    open('?theme=classic97', memoryStorage({ [THEME_KEY]: 'haunted' }));
    expect(editionClass()).toBe('classic');
  });
});

describe('Alt+T', () => {
  it('cycles Classic \u2019 97 \u2192 Haunted \u2192 Christmas \u2192 Classic and saves the choice', () => {
    const storage = memoryStorage();
    render(<App sources={[castlesDisc]} storage={storage} />);
    const press = () => fireEvent.keyDown(document, { key: 't', code: 'KeyT', altKey: true });
    press();
    expect(editionClass()).toBe('theme-haunted');
    expect(storage.map.get(THEME_KEY)).toBe('haunted');
    press();
    expect(editionClass()).toBe('theme-christmas');
    press();
    expect(editionClass()).toBe('classic');
    expect(storage.map.has(THEME_KEY)).toBe(false);
  });

  it('is ignored while typing, and without Alt or with other modifiers', () => {
    render(<App sources={[castlesDisc]} storage={memoryStorage()} />);
    const box = screen.getByRole('combobox', { name: /Pinpointer/ });
    box.focus();
    fireEvent.keyDown(box, { key: 't', code: 'KeyT', altKey: true });
    expect(editionClass()).toBe('classic');
    box.blur();
    fireEvent.keyDown(document, { key: 't', code: 'KeyT' });
    fireEvent.keyDown(document, { key: 't', code: 'KeyT', altKey: true, ctrlKey: true });
    expect(editionClass()).toBe('classic');
  });
});

describe('data-demo hooks', () => {
  it('the boot splash Skip button has one', () => {
    render(<BootSplash onDone={() => {}} />);
    expect(demo('boot-skip')!.textContent).toBe('Skip');
  });

  it('the Start menu, Edition radios, desktop Burn CD-R, toolbar KeepMaze, Cite, and Help items have them', async () => {
    const user = userEvent.setup();
    render(<App sources={[...prebakedDiscs]} storage={memoryStorage()} search="?demo=1" />);
    expect(demo('desktop-burn')).not.toBeNull();
    expect(demo('open-keepmaze')).not.toBeNull();
    expect(demo('open-cite')).not.toBeNull();
    await user.click(demo('start-button')!);
    for (const s of ['open-burn', 'open-display', 'open-language', 'open-edition']) expect(demo(s), s).not.toBeNull();
    await user.click(demo('open-edition')!);
    for (const t of ['classic97', 'haunted', 'christmas']) expect(demo(`theme-${t}`), t).not.toBeNull();
    await user.click(demo('theme-christmas')!);
    expect(editionClass()).toBe('theme-christmas');
    await user.click(within(screen.getByRole('menubar')).getByRole('menuitem', { name: 'Help' }));
    expect(demo('assistant-toggle')!.getAttribute('role')).toBe('menuitemcheckbox');
    await user.keyboard('{Escape}');
    await user.click(demo('start-button')!);
    await user.click(demo('open-burn')!);
    expect(demo('burn-button')).not.toBeNull();
  });

  it('the demo tray strings are translated in all 12 dictionaries', () => {
    for (const l of LOCALES) {
      for (const k of ['demo_tray', 'demo_nextTitle', 'demo_reset'] as const) {
        expect(TABLES[l][k].trim(), `${l}.${k}`).not.toBe('');
        if (l !== 'en') expect(TABLES[l][k], `${l}.${k}`).not.toBe(TABLES.en[k]);
      }
      expect(TABLES[l].demo_nextTitle, l).toContain('{name}');
    }
  });
});
