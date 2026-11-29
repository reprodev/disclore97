// @vitest-environment jsdom
/**
 * The whole Home window is localized: no shell string in any of the 11 other languages may be the
 * English one, apart from brand and product words. Disc text is left out, because it carries its own
 * `lang` and stays in the disc's language.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/App';
import { LOCALES } from '../../src/i18n';
import type { Locale } from '../../src/i18n';
import { DEMO_DISCS_KEY } from '../../src/library/demoDiscs';
import { createDiscLibrary, type StorageLike } from '../../src/library/discLibrary';
import { LOCALE_KEY } from '../../src/library/locale';
import { compileDisc } from '../../src/model/compiler';

afterEach(cleanup);

function memoryStorage(init: Record<string, string> = {}): StorageLike {
  const map = new Map(Object.entries(init));
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

/** Brand and product words that stay as they are in every language. */
const BRAND = /^(?:DiscLore '97|DiscLore|KeepMaze|CD-ROM|CD-R|\.json|OK|Wikipedia|GitHub|Markdown|Classic '97|Haunted Edition|Christmas Edition|DEMO|D:)$/;

/**
 * Translations that are correct and happen to match English. German says "Edition" in all its
 * edition menus (`menu_edition`, `start_edition`, `wp_edition`), so its Home card reads the same.
 */
const SAME_AS_ENGLISH: Partial<Record<Locale, readonly string[]>> = {
  de: ["Edition: Classic '97"],
};

/** Every shell string in the Home window: text, tooltips, accessible names and placeholders. */
function shellStrings(locale: Locale): Set<string> {
  const root = document.querySelector('.home-window')!;
  const out = new Set<string>();
  const isShell = (el: Element | null) => {
    const owner = el?.closest('[lang]');
    return !owner || owner.getAttribute('lang') === locale || owner.classList.contains('desktop');
  };
  const add = (s: string | null | undefined) => {
    const v = s?.replace(/\s+/g, ' ').trim();
    // Three letters or more: short joining words such as "in" are the same in some languages.
    if (v && /[A-Za-z]{3}/.test(v) && !BRAND.test(v)) out.add(v);
  };
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    // The Did You Know attribution is one run of shell words around the disc title (kept that way so
    // tests can find the title once). Its wording is `dyk_from`, which the parity test covers.
    if (n.parentElement?.closest('.spotlight__source')) continue;
    if (isShell(n.parentElement)) add(n.textContent);
  }
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (!isShell(el)) continue;
    for (const a of ['title', 'aria-label', 'placeholder']) add(el.getAttribute(a));
  }
  return out;
}

/** Renders Home in a language, in one of the shelf states, and returns its shell strings. */
function homeStrings(locale: Locale, state: 'full' | 'burnedTab' | 'empty'): Set<string> {
  const storage = memoryStorage({ [LOCALE_KEY]: locale, ...(state === 'empty' ? { [DEMO_DISCS_KEY]: 'false' } : {}) });
  if (state === 'full') {
    createDiscLibrary(storage).save(
      compileDisc({ title: 'Kites', headings: ['History'], paragraphs: ['Kites are tethered aircraft flown for fun.'], metadata: { kind: 'topic', source: 'Topic: Kites' } }),
    );
  }
  render(<App storage={storage} skipSplash />);
  if (state === 'burnedTab') {
    const tabs = screen.getAllByRole('tab');
    act(() => tabs[2]!.click());
  }
  const strings = shellStrings(locale);
  if (state === 'full') {
    // Pinpointer results, with their origin tags.
    const box = screen.getByRole('combobox');
    fireEvent.change(box, { target: { value: 'castle' } });
    fireEvent.focus(box);
    for (const s of shellStrings(locale)) strings.add(s);
  }
  cleanup();
  return strings;
}

describe('Home window localization', () => {
  for (const state of ['full', 'burnedTab', 'empty'] as const) {
    const english = homeStrings('en', state);

    it(`the ${state} Home renders the English strings this test guards`, () => {
      const samples = {
        full: ['All (5)', 'Built-In', 'Demo Discs (4 Built-In)', 'find and jump straight to pin diagrams', 'watch the boot screen again', 'Pinpointer', 'Minimize', 'Home status bar'],
        burnedTab: ['No burned CD-Rs yet. Burn a new disc, or mount a saved disc image.', 'Burn Sample: Halloween', 'Sample burns'],
        empty: ['No discs are available.', 'Burn a new disc, mount a saved disc image, or turn the Demo Discs back on.', 'No facts yet: every fact here comes from a mounted disc.', 'needs a mounted disc', 'Turn On Demo Discs'],
      }[state];
      for (const s of samples) expect([...english], s).toContain(s);
    });

    it.each(LOCALES.filter((l) => l !== 'en').map((l) => [l]))(`%s: no English shell string is left on the ${state} Home`, (locale) => {
      const allowed = SAME_AS_ENGLISH[locale as Locale] ?? [];
      const left = [...homeStrings(locale as Locale, state)].filter((s) => english.has(s) && !allowed.includes(s));
      expect(left, `${locale} still shows: ${left.join(' | ')}`).toEqual([]);
    });
  }
});
