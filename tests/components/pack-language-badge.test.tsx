// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { PackShelf } from '../../src/components/PackShelf';
import { castlesDisc } from '../../src/discs/castles';
import { LOCALES, t, TABLES } from '../../src/i18n';
import type { Locale } from '../../src/i18n';
import { LocaleContext } from '../../src/i18n/LocaleContext';
import type { DiscManifest } from '../../src/model/manifest';

afterEach(cleanup);

/** A burned German disc beside the English built-in castles disc. */
const german: DiscManifest = { ...castlesDisc, disc_id: 'burg', title: 'Burgen', tagline: 'Stein und Wasser', language: 'de' };

const shelf = (locale: Locale) =>
  render(
    <LocaleContext.Provider value={locale}>
      <PackShelf discs={[castlesDisc, german]} removableIds={new Set(['burg'])} onPick={() => {}} />
    </LocaleContext.Provider>,
  );

const tags = () =>
  [...document.querySelectorAll<HTMLElement>('.pack-badge--lang')].map((e) => ({
    disc: e.closest('.pack-tile')!.querySelector('.disc-title')!.textContent,
    code: e.querySelector('[aria-hidden="true"]')!.textContent,
    title: e.title,
  }));

describe('Expansion Packs language tag', () => {
  it('an English shell tags only the German disc, with the full name in the shell language', () => {
    shelf('en');
    expect(tags()).toEqual([{ disc: 'Burgen', code: 'DE', title: 'Disc language: Deutsch' }]);
    // Screen readers hear the full name, not the two letters.
    expect(screen.getByText('Disc language: Deutsch')).toBeTruthy();
  });

  it('a German shell tags the English disc instead, and a disc without a language counts as English', () => {
    shelf('de');
    expect(tags()).toEqual([{ disc: castlesDisc.title, code: 'EN', title: t('de', 'pack_langTitle', { language: 'English' }) }]);
  });

  it("card text takes the disc's own language and direction, and an all-English card stays unmarked", () => {
    const arabic: DiscManifest = { ...german, disc_id: 'qila', title: 'القلاع', language: 'ar' };
    render(<PackShelf discs={[castlesDisc, arabic]} removableIds={new Set(['qila'])} onPick={() => {}} />);
    const [en, ar] = [...document.querySelectorAll('.pack-tile .disc-text')];
    expect(en!.hasAttribute('lang')).toBe(false);
    expect(ar!.getAttribute('lang')).toBe('ar');
    expect(ar!.getAttribute('dir')).toBe('rtl');
  });

  it('a Japanese shell tags both discs', () => {
    shelf('ja');
    expect(tags().map((x) => x.code)).toEqual(['EN', 'DE']);
  });

  it('pack_langTitle is translated in all 12 dictionaries and keeps {language}', () => {
    for (const l of LOCALES) {
      expect(TABLES[l].pack_langTitle?.trim(), l).toBeTruthy();
      expect(t(l, 'pack_langTitle', { language: 'ZZ' }), l).toContain('ZZ');
      if (l !== 'en') expect(TABLES[l].pack_langTitle, l).not.toBe(TABLES.en.pack_langTitle);
    }
  });

  it('the tag is flat and square, and the one-line labels keep fixed line boxes for CJK and Arabic fonts', () => {
    const home = readFileSync(resolve(__dirname, '../../src/styles/home.css'), 'utf8');
    expect(home).toMatch(/\.pack-badge\.pack-badge--lang \{[^}]*border-color: var\(--color-bevel-edge\)/);
    expect(home).toMatch(/\.pack-badge__name \{[^}]*clip-path: inset\(50%\)/);
    for (const [sel, lh] of [
      ['\\.home \\.home-card__title', '14px'],
      ['\\.home \\.home-card__desc', '12px'],
      ['\\.home \\.home-group--editorial \\.groupbox__legend', '16px'],
      ['\\.home-hero__eyebrow', '11px'],
      ['\\.home \\.home__note', '12px'],
    ] as const) {
      expect(home).toMatch(new RegExp(`${sel} \\{[^}]*line-height: ${lh}`));
    }
    // The masthead badge and the Demo Discs box use logical margins, so they sit at the end in Arabic too.
    expect(home).not.toMatch(/margin: 0 0 0 auto/);
    expect(home).not.toMatch(/margin: 0 4px 4px auto/);
    expect(home).toMatch(/\.pack-demo \{[^}]*margin-inline: auto 4px/);
    // Under 1200px the Utilities titles wrap instead of ending in an ellipsis, and the folder tabs slim down.
    const narrow = home.slice(home.indexOf('@media (max-width: 1199px)'));
    expect(narrow).toMatch(/\.home__cards--grid \.home-card__title \{[^}]*white-space: normal/);
    expect(narrow).toMatch(/\.pack-tab \{[^}]*padding-inline: 5px/);
    expect(readFileSync(resolve(__dirname, '../../src/styles/window.css'), 'utf8')).toMatch(/\.window-title-text \{[^}]*line-height: 18px/);
    expect(readFileSync(resolve(__dirname, '../../src/styles/workspace.css'), 'utf8')).toMatch(/\.status-bar__panel \{[^}]*line-height: 12px/);
  });
});
