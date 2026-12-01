// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import type { FetchLike } from '../../src/adapters/types';
import { BurnDialog } from '../../src/components/BurnDialog';
import { STARTER_TOPICS, STARTER_TOPICS_BY_LANGUAGE } from '../../src/components/burnPresets';
import { prebakedDiscs } from '../../src/discs';
import { t, TABLES } from '../../src/i18n';
import type { Locale } from '../../src/i18n';
import { LocaleContext } from '../../src/i18n/LocaleContext';
import type { StorageLike } from '../../src/library/discLibrary';
import { LOCALE_KEY } from '../../src/library/locale';
import { WIKI_LANGUAGES } from '../../src/model/languages';
import { packSource } from '../../src/packs/sources';

afterEach(cleanup);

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

/** Serves the committed public/packs files like the static host; everything else fails. */
const packHost = (): FetchLike & ReturnType<typeof vi.fn> =>
  vi.fn(async (input: string) => {
    const m = /^\/packs\/([a-z]{2})\.json$/.exec(input);
    if (!m) return Promise.reject(new TypeError('offline'));
    return new Response(readFileSync(resolve(__dirname, `../../public/packs/${m[1]}.json`), 'utf8'), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as never;

const chips = () => [...document.querySelectorAll<HTMLElement>('.burn-starters__chip')];
const dialog = (locale: Locale, language = locale) =>
  render(
    <LocaleContext.Provider value={locale}>
      <BurnDialog onBurned={() => {}} onClose={() => {}} language={language as never} minBurnMs={0} />
    </LocaleContext.Provider>,
  );

describe('locale-aware starter chips', () => {
  it('English shows its five chips, ending on the Plan 9 video demo', () => {
    dialog('en');
    expect(chips().map((c) => c.textContent)).toEqual([...STARTER_TOPICS]);
    expect(STARTER_TOPICS_BY_LANGUAGE.en).toBe(STARTER_TOPICS);
  });

  it('a French dialog offers French Wikipedia topics, marked as French text', () => {
    dialog('fr');
    expect((screen.getByRole('combobox', { name: t('fr', 'burn_language') }) as HTMLSelectElement).value).toBe('fr');
    expect(chips().map((c) => c.textContent)).toEqual(['Phare', 'Apollo 11', 'Marie Curie']);
    for (const c of chips()) expect(c.querySelector('span')!.getAttribute('lang')).toBe('fr');
  });

  it('the chips follow the Wikipedia language when it is changed', async () => {
    const user = userEvent.setup();
    dialog('fr');
    await user.selectOptions(screen.getByRole('combobox', { name: t('fr', 'burn_language') }), 'ja');
    expect(chips().map((c) => c.textContent)).toEqual([...STARTER_TOPICS_BY_LANGUAGE.ja]);
  });

  it('Arabic topics read right to left inside an English shell', () => {
    dialog('en', 'ar');
    const span = chips()[0]!.querySelector('span')!;
    expect(span.getAttribute('lang')).toBe('ar');
    expect(span.getAttribute('dir')).toBe('rtl');
  });

  it('every Wikipedia language has 2 to 5 distinct starter topics', () => {
    for (const l of WIKI_LANGUAGES) {
      const list = STARTER_TOPICS_BY_LANGUAGE[l];
      expect(list.length, l).toBeGreaterThanOrEqual(2);
      expect(list.length, l).toBeLessThanOrEqual(5);
      expect(new Set(list).size, l).toBe(list.length);
    }
  });

  it('in a French shell, a chip burns the French topic on French Wikipedia', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn<FetchLike>(() => Promise.reject(new TypeError('offline')));
    render(<App sources={[...prebakedDiscs]} storage={memoryStorage({ [LOCALE_KEY]: 'fr' })} fetch={fetchSpy} />);
    await user.click(document.querySelector('[data-demo="start-button"]') as HTMLElement);
    await user.click(document.querySelector('[data-demo="start-discs"]') as HTMLElement);
    await user.click(document.querySelector('[data-demo="open-burn"]') as HTMLElement);
    const burn = screen.getByRole('dialog', { name: t('fr', 'burn_title') });
    expect((within(burn).getByRole('combobox', { name: t('fr', 'burn_language') }) as HTMLSelectElement).value).toBe('fr');
    await user.click(within(burn).getByRole('button', { name: 'Phare' }));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    const url = String(fetchSpy.mock.calls[0]![0]);
    expect(url).toContain(encodeURIComponent('Phare'));
    expect(url).toContain('lang=fr');
  });
});

describe('lazy Language Starter Packs', () => {
  const openBurn = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(document.querySelector('[data-demo="start-button"]') as HTMLElement);
    await user.click(document.querySelector('[data-demo="start-discs"]') as HTMLElement);
    await user.click(document.querySelector('[data-demo="open-burn"]') as HTMLElement);
    return screen.findByRole('group', { name: TABLES.en.sp_title });
  };

  it('first boot keeps Built-In (4) and fetches no pack', () => {
    const host = packHost();
    render(<App storage={memoryStorage()} fetch={host} skipSplash />);
    expect(screen.getByRole('tab', { name: 'Built-In (4)' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Burned CD-Rs (0)' })).toBeTruthy();
    expect(host).not.toHaveBeenCalled();
  });

  it('mounts a French pack on demand, opens it, and tags it FR on Home', async () => {
    const user = userEvent.setup();
    const host = packHost();
    const storage = memoryStorage();
    render(<App storage={storage} fetch={host} skipSplash />);
    const group = await openBurn(user);
    // Opening the dialog fetched nothing; the pack is downloaded on Mount only.
    expect(host).not.toHaveBeenCalled();
    expect((within(group).getByRole('combobox') as HTMLSelectElement).value).toBe('fr');
    await user.click(within(group).getByRole('button', { name: TABLES.en.sp_mount }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: TABLES.en.burn_title })).toBeNull());
    expect(host).toHaveBeenCalledWith('/packs/fr.json', expect.anything());
    // The disc window opens on the new disc, and its text carries the disc's language.
    const win = document.querySelector('.disc-window')!;
    expect(win.textContent).toContain(packSource('fr').title);
    expect(win.querySelector('[lang="fr"]')).not.toBeNull();
    expect([...storage.map.keys()].some((k) => k.startsWith('disclore97.disc.'))).toBe(true);

    await user.click(document.querySelector('[data-demo="start-button"]') as HTMLElement);
    await user.click(screen.getByRole('menuitem', { name: 'Close All Windows' }));
    expect(screen.getByRole('tab', { name: 'Built-In (4)' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Burned CD-Rs (1)' })).toBeTruthy();
    const tag = document.querySelector('.pack-badge--lang[data-lang="fr"]')!;
    expect(tag.textContent).toContain('FR');
    expect(tag.closest('.pack-tile')!.querySelector('.disc-title')!.textContent).toBe(packSource('fr').title);
  });

  it('a German shell starts the picker on German, and Arabic mounts a right-to-left disc', async () => {
    const user = userEvent.setup();
    const host = packHost();
    render(<App storage={memoryStorage({ [LOCALE_KEY]: 'de' })} fetch={host} skipSplash />);
    await user.click(document.querySelector('[data-demo="start-button"]') as HTMLElement);
    await user.click(document.querySelector('[data-demo="start-discs"]') as HTMLElement);
    await user.click(document.querySelector('[data-demo="open-burn"]') as HTMLElement);
    const group = await screen.findByRole('group', { name: TABLES.de.sp_title });
    const select = within(group).getByRole('combobox') as HTMLSelectElement;
    expect(select.value).toBe('de');
    await user.selectOptions(select, 'ar');
    await user.click(within(group).getByRole('button', { name: TABLES.de.sp_mount }));
    await waitFor(() => expect(document.querySelector('.disc-window [lang="ar"][dir="rtl"]')).not.toBeNull());
    expect(document.querySelector('.disc-window')!.textContent).toContain(packSource('ar').title);
  });

  it('a missing pack (the HTML fallback) mounts nothing and says so', async () => {
    const user = userEvent.setup();
    const html = vi.fn<FetchLike>(async () => new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } }));
    const storage = memoryStorage();
    render(<App storage={storage} fetch={html} skipSplash />);
    const group = await openBurn(user);
    await user.click(within(group).getByRole('button', { name: TABLES.en.sp_mount }));
    await waitFor(() => expect(within(group).getByRole('status').textContent).toBe(TABLES.en.sp_failed));
    expect([...storage.map.keys()].some((k) => k.startsWith('disclore97.disc.'))).toBe(false);
    expect(screen.getByRole('dialog', { name: TABLES.en.burn_title })).toBeTruthy();
  });

  it('the picker and the packs stay out of the initial bundle: reached only through import()', () => {
    const src = resolve(__dirname, '../../src');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(e.name)) files.push(p);
      }
    };
    walk(src);
    const staticImport = (what: RegExp) =>
      files.filter((f) => [...readFileSync(f, 'utf8').matchAll(/^import\s+(?!type\b)[^;]*?from\s+'([^']+)'/gm)].some((m) => what.test(m[1]!)));
    // Only the lazy picker imports the pack adapter; nothing imports the picker or the pack sources statically.
    expect(staticImport(/\/StarterPacks$/)).toEqual([]);
    expect(staticImport(/\/packs\/sources$/)).toEqual([]);
    expect(staticImport(/adapters\/starterPacks$/).map((f) => f.replace(/\\/g, '/').split('/src/')[1])).toEqual(['components/StarterPacks.tsx']);
    expect(readFileSync(join(src, 'components/BurnDialog.tsx'), 'utf8')).toContain("lazy(() => import('./StarterPacks'))");
  });
});
