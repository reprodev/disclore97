// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import { AssistantSprite, DiscAssistant } from '../../src/components/DiscAssistant';
import { castlesDisc } from '../../src/discs/castles';
import { LOCALES, t, TABLES } from '../../src/i18n';
import type { MessageKey } from '../../src/i18n';
import { LocaleContext } from '../../src/i18n/LocaleContext';
import { ASSISTANT_KEY, loadAssistant, saveAssistant } from '../../src/library/assistant';
import { createDiscLibrary, type StorageLike } from '../../src/library/discLibrary';
import { LOCALE_KEY } from '../../src/library/locale';
import { LAST_VISIT_KEY } from '../../src/library/progress';
import { assistantTip, MAX_QUOTED_QUERY, quoteQuery } from '../../src/model/assistant';
import { compileDisc } from '../../src/model/compiler';
import { THEMES } from '../../src/model/editions';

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

afterEach(cleanup);

const assistant = () => screen.queryByRole('complementary', { name: 'Disc Assistant' });
const KEYS: MessageKey[] = ['asst_title', 'asst_nameplate', 'asst_close', 'asst_burnFirst', 'asst_burnMore', 'asst_burnAction', 'asst_welcomeBack', 'asst_noMatch', 'asst_noMatchAction', 'asst_wrongDoor', 'asst_wrongDoorAction'];

describe('assistantTip (model)', () => {
  const base = { view: 'home' as const, burnedCount: 0, canContinue: false, noMatchQuery: null, wrongDoor: false };
  it('picks the Home tip: a missed search, then Continue Studying, then the first burn, then more burns', () => {
    expect(assistantTip(base)).toBe('burnFirst');
    expect(assistantTip({ ...base, burnedCount: 2 })).toBe('burnMore');
    expect(assistantTip({ ...base, canContinue: true })).toBe('welcomeBack');
    expect(assistantTip({ ...base, canContinue: true, noMatchQuery: 'zeppelin' })).toBe('noMatch');
    expect(assistantTip({ ...base, noMatchQuery: '   ' })).toBe('burnFirst');
  });
  it('speaks in KeepMaze only after a wrong door, and stays quiet elsewhere', () => {
    expect(assistantTip({ ...base, view: 'keepmaze' })).toBeNull();
    expect(assistantTip({ ...base, view: 'keepmaze', wrongDoor: true })).toBe('wrongDoor');
    expect(assistantTip({ ...base, view: 'other', wrongDoor: true, noMatchQuery: 'x' })).toBeNull();
  });
  it('quotes a long search compactly', () => {
    expect(quoteQuery('  a\n b ')).toBe('a b');
    const long = quoteQuery('x'.repeat(80));
    expect(long).toHaveLength(MAX_QUOTED_QUERY);
    expect(long.endsWith('\u2026')).toBe(true);
  });
});

describe('disclore97.assistant storage', () => {
  it('defaults to on, saves on and off, and survives a refusing storage', () => {
    const s = memoryStorage();
    expect(loadAssistant(s)).toBe(true);
    expect(loadAssistant(undefined)).toBe(true);
    expect(saveAssistant(s, false)).toBe(true);
    expect(s.map.get(ASSISTANT_KEY)).toBe('off');
    expect(loadAssistant(s)).toBe(false);
    saveAssistant(s, true);
    expect(s.map.get(ASSISTANT_KEY)).toBe('on');
    expect(loadAssistant(memoryStorage({ [ASSISTANT_KEY]: 'banana' }))).toBe(true);
    const broken: StorageLike = {
      length: 0,
      key: () => null,
      getItem: () => {
        throw new Error('x');
      },
      setItem: () => {
        throw new Error('x');
      },
      removeItem: () => {},
    };
    expect(loadAssistant(broken)).toBe(true);
    expect(saveAssistant(broken, false)).toBe(false);
    expect(saveAssistant(undefined, false)).toBe(false);
  });
});

describe('Disc Assistant artwork', () => {
  it('draws a different 56 x 56 vector companion for each edition, painted only with tokens', () => {
    const drawn = THEMES.map((edition) => {
      const { container, unmount } = render(<AssistantSprite edition={edition} />);
      const svg = container.querySelector('svg')!;
      expect(svg.getAttribute('data-sprite')).toBe(edition);
      expect(svg.getAttribute('viewBox')).toBe('0 0 56 56');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      for (const el of Array.from(svg.querySelectorAll('*'))) {
        for (const a of ['fill', 'stroke']) {
          const v = el.getAttribute(a);
          if (v !== null) expect(v, `${edition} ${el.tagName} ${a}`).toMatch(/^(var\(--color-[a-z-]+\)|none)$/);
        }
      }
      expect(svg.querySelectorAll('linearGradient, radialGradient, filter, image')).toHaveLength(0);
      // A crisp outline in the bevel edge colour, and expressive eyes that can blink.
      expect(svg.querySelector('[stroke="var(--color-bevel-edge)"]'), edition).not.toBeNull();
      expect(svg.querySelectorAll('.disc-assistant__eyes ellipse'), edition).toHaveLength(2);
      const out = svg.innerHTML;
      unmount();
      return out;
    });
    expect(new Set(drawn).size).toBe(THEMES.length);
  });

  it('each edition carries its own props', () => {
    const parts = (edition: (typeof THEMES)[number]) => {
      const { container, unmount } = render(<AssistantSprite edition={edition} />);
      const found = Array.from(container.querySelectorAll('[data-part]')).map((e) => e.getAttribute('data-part'));
      unmount();
      return found;
    };
    expect(parts('classic')).toEqual(expect.arrayContaining(['body', 'eyes', 'magnifier', 'mortarboard', 'tassel']));
    expect(parts('haunted')).toEqual(expect.arrayContaining(['body', 'eyes', 'lantern', 'mortarboard', 'tassel']));
    expect(parts('christmas')).toEqual(expect.arrayContaining(['body', 'eyes', 'scarf', 'candy-cane', 'holly', 'mortarboard', 'tassel']));
    expect(parts('classic')).not.toContain('lantern');
    expect(parts('haunted')).not.toContain('magnifier');
  });

  it('wears a Win95 nameplate in the bubble, in the shell language', () => {
    render(<DiscAssistant edition="classic" tip="burnFirst" onAction={() => {}} onDismiss={() => {}} />);
    expect(document.querySelector('.disc-assistant__nameplate')!.textContent).toBe(t('en', 'asst_nameplate'));
    cleanup();
    render(
      <LocaleContext.Provider value="ar">
        <DiscAssistant edition="haunted" tip="burnFirst" onAction={() => {}} onDismiss={() => {}} />
      </LocaleContext.Provider>,
    );
    expect(document.querySelector('.disc-assistant__nameplate')!.textContent).toBe(t('ar', 'asst_nameplate'));
  });

  it('only the Haunted ghost glows, and the App follows the active edition', () => {
    render(<DiscAssistant edition="haunted" tip="burnFirst" onAction={() => {}} onDismiss={() => {}} />);
    expect(document.querySelectorAll('.disc-assistant__glow').length).toBeGreaterThan(0);
    cleanup();
    render(<DiscAssistant edition="classic" tip="burnFirst" onAction={() => {}} onDismiss={() => {}} />);
    expect(document.querySelectorAll('.disc-assistant__glow')).toHaveLength(0);
    cleanup();
    render(<App sources={[castlesDisc]} storage={memoryStorage({ 'disclore97.theme': 'christmas' })} />);
    expect(assistant()!.querySelector('svg')!.getAttribute('data-sprite')).toBe('christmas');
  });
});

describe('Disc Assistant on Home', () => {
  it('greets a first-time visitor and opens the Burn dialog in one click', async () => {
    const user = userEvent.setup();
    render(<App sources={[castlesDisc]} storage={memoryStorage()} />);
    const box = assistant()!;
    expect(box.getAttribute('data-tip')).toBe('burnFirst');
    expect(within(box).getByText(t('en', 'asst_burnFirst'))).toBeTruthy();
    await user.click(within(box).getByRole('button', { name: 'Burn Wikipedia Disc...' }));
    expect(screen.getByRole('dialog', { name: 'Burn New CD-R Disc...' })).toBeTruthy();
  });

  it('a library with burned discs gets the general burn tip', () => {
    const storage = memoryStorage();
    createDiscLibrary(storage).save(compileDisc({ title: 'Kites', headings: ['History'], paragraphs: ['Kites are tethered aircraft flown for fun.'], metadata: { kind: 'topic', source: 'Topic: Kites' } }));
    render(<App sources={[castlesDisc]} storage={storage} />);
    expect(assistant()!.getAttribute('data-tip')).toBe('burnMore');
  });

  it('welcomes a returning scholar and continues where they left off', async () => {
    const user = userEvent.setup();
    const section = castlesDisc.sections[1]!;
    render(<App sources={[castlesDisc]} storage={memoryStorage({ [LAST_VISIT_KEY]: JSON.stringify({ v: 1, discId: 'castles', sectionId: section.section_id }) })} />);
    const box = assistant()!;
    expect(within(box).getByText(t('en', 'asst_welcomeBack'))).toBeTruthy();
    await user.click(within(box).getByRole('button', { name: 'Continue Studying' }));
    expect(document.querySelector('article.article-viewer h1')!.textContent).toBe(section.title);
  });

  it('offers to burn a Pinpointer search that matched nothing, with the search quoted', async () => {
    const user = userEvent.setup();
    render(<App sources={[castlesDisc]} storage={memoryStorage()} />);
    await user.type(screen.getByRole('combobox', { name: /Pinpointer/ }), 'zeppelin');
    const box = assistant()!;
    expect(box.getAttribute('data-tip')).toBe('noMatch');
    expect(within(box).getByText(t('en', 'asst_noMatch'))).toBeTruthy();
    await user.click(within(box).getByRole('button', { name: 'Burn "zeppelin"...' }));
    const dialog = screen.getByRole('dialog', { name: 'Burn New CD-R Disc...' });
    expect((within(dialog).getByRole('textbox') as HTMLTextAreaElement | HTMLInputElement).value).toBe('zeppelin');
  });

  it('docks inside the Home window under Did You Know, so it never floats over the status bar or the right column', () => {
    render(<App sources={[castlesDisc]} storage={memoryStorage()} />);
    const box = assistant()!;
    expect(box.getAttribute('data-placement')).toBe('docked');
    expect(box.closest('.home-group--packs')).not.toBeNull();
    expect(box.closest('.home__side')).toBeNull();
    expect(document.querySelectorAll('[data-demo="assistant"]')).toHaveLength(1);
  });

  it('a search that matches goes back to the Home tip', async () => {
    const user = userEvent.setup();
    render(<App sources={[castlesDisc]} storage={memoryStorage()} />);
    const box = screen.getByRole('combobox', { name: /Pinpointer/ });
    await user.type(box, 'zeppelin');
    expect(assistant()!.getAttribute('data-tip')).toBe('noMatch');
    await user.clear(box);
    await user.type(box, castlesDisc.sections[0]!.title.slice(0, 5));
    expect(assistant()!.getAttribute('data-tip')).toBe('burnFirst');
  });
});

describe('dismissing and Help > Disc Assistant', () => {
  it('the close button hides it and saves off; Help > Disc Assistant turns it back on', async () => {
    const user = userEvent.setup();
    const storage = memoryStorage();
    render(<App sources={[castlesDisc]} storage={storage} />);
    await user.click(within(assistant()!).getByRole('button', { name: 'Close Disc Assistant' }));
    expect(assistant()).toBeNull();
    expect(storage.map.get(ASSISTANT_KEY)).toBe('off');

    // It stays off after a reload.
    cleanup();
    render(<App sources={[castlesDisc]} storage={storage} />);
    expect(assistant()).toBeNull();

    // In a disc window, the Help menu carries a checkable Disc Assistant item.
    await user.click(screen.getByText(castlesDisc.title));
    await user.click(screen.getByRole('menuitem', { name: 'Help' }));
    const item = screen.getByRole('menuitemcheckbox', { name: /Disc Assistant/ });
    expect(item.getAttribute('aria-checked')).toBe('false');
    await user.click(item);
    expect(storage.map.get(ASSISTANT_KEY)).toBe('on');
    await user.click(screen.getByRole('menuitem', { name: 'Help' }));
    expect(screen.getByRole('menuitemcheckbox', { name: /Disc Assistant/ }).getAttribute('aria-checked')).toBe('true');
  });

  it('stays quiet on an ordinary disc page', async () => {
    const user = userEvent.setup();
    render(<App sources={[castlesDisc]} storage={memoryStorage()} />);
    await user.click(screen.getByText(castlesDisc.title));
    expect(assistant()).toBeNull();
  });
});

describe('Disc Assistant in KeepMaze', () => {
  it('after a wrong door it offers the cited article, and one click opens it', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0.1);
    render(<App sources={[castlesDisc]} storage={memoryStorage()} search="?disc=castles&view=keepmaze" />);
    expect(assistant()).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    const exits = screen.getAllByRole('button').filter((b) => b.closest('.keepmaze__exits'));
    await user.click(exits[0]!);
    expect(assistant()).toBeNull();
    const prompt = document.querySelector('.keepmaze__prompt')!.textContent!;
    const q = castlesDisc.trivia.find((x) => x.prompt === prompt)!;
    const options = Array.from(document.querySelectorAll<HTMLButtonElement>('.keepmaze__option'));
    await user.click(options[(q.correct_index + 1) % options.length]!);
    const box = assistant()!;
    expect(box.getAttribute('data-placement')).toBe('top');
    expect(within(box).getByText(t('en', 'asst_wrongDoor'))).toBeTruthy();
    await user.click(within(box).getByRole('button', { name: 'Open Cited Article' }));
    const cited = castlesDisc.sections.find((s) => s.section_id === q.section_id)!;
    expect(document.querySelector('article.article-viewer h1')!.textContent).toBe(cited.title);
    expect(assistant()).toBeNull();
    vi.restoreAllMocks();
  });
});

describe('languages and right to left', () => {
  it('every new key is translated in all 12 dictionaries, with the same placeholders', () => {
    for (const l of LOCALES) {
      for (const k of KEYS) {
        expect(TABLES[l][k]?.trim(), `${l}.${k}`).toBeTruthy();
        if (l !== 'en' && k !== 'asst_noMatchAction') expect(TABLES[l][k], `${l}.${k}`).not.toBe(TABLES.en[k]);
      }
      expect(t(l, 'asst_noMatchAction', { query: 'ZZ' }), l).toContain('ZZ');
    }
  });

  it('an Arabic shell mirrors the assistant and translates it', () => {
    const { container } = render(<App sources={[castlesDisc]} storage={memoryStorage({ [LOCALE_KEY]: 'ar' })} />);
    expect(container.querySelector('.desktop')!.getAttribute('dir')).toBe('rtl');
    const box = screen.getByRole('complementary', { name: t('ar', 'asst_title') });
    expect(within(box).getByRole('button', { name: t('ar', 'asst_burnAction') })).toBeTruthy();
    expect(within(box).getByRole('button', { name: t('ar', 'asst_close') })).toBeTruthy();
  });

  it('a Japanese assistant renders its own line in a provider', () => {
    render(
      <LocaleContext.Provider value="ja">
        <DiscAssistant edition="classic" tip="noMatch" query="飛行船" onAction={() => {}} onDismiss={() => {}} />
      </LocaleContext.Provider>,
    );
    expect(screen.getByRole('button', { name: '「飛行船」を作成...' })).toBeTruthy();
  });

  it('the stylesheet uses logical sides, square corners, no gradients, no blur, and respects reduced motion', () => {
    const css = readFileSync(resolve(__dirname, '../../src/styles/assistant.css'), 'utf8');
    expect(css).toContain('inset-inline-end');
    expect(css).not.toMatch(/(?<![-\w])(left|right)\s*:/);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/gradient\(/);
    for (const m of css.matchAll(/border-radius:\s*([^;]+);/g)) expect(m[1]!.trim()).toBe('0');
    for (const m of css.matchAll(/box-shadow:\s*([^;]+);/g)) if (m[1]!.trim() !== 'none') expect(m[1]!.trim().split(/\s+/)[2]).toBe('0');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none/);
    // Reduced motion stops all the idle life: the bob, the glow, the blink, and the tassel sway.
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    for (const sel of ['.disc-assistant__art', '.disc-assistant__glow', '.disc-assistant__eyes', '.disc-assistant__tassel']) {
      expect(reduced, sel).toContain(sel);
    }
    expect(css).toMatch(/\.disc-assistant__eyes \{[^}]*animation: disc-assistant-blink/);
    expect(css).toMatch(/\.disc-assistant__tassel \{[^}]*animation: disc-assistant-sway/);
    // The artwork names its colours only through tokens, and the companion is never a tribute product.
    const art = readFileSync(resolve(__dirname, '../../src/components/DiscAssistant.tsx'), 'utf8');
    expect(art).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(art).not.toMatch(/Encarta|MindMaze|Clippy/i);
    expect(css).toMatch(/\.disc-assistant__nameplate \{[^}]*background: var\(--color-title-bg\)/);
    expect(css).toMatch(/max-width: 260px/);
    expect(css).toMatch(/@media \(max-width: 767px\)/);
    // Docked on Home it sits in the flow; the old reserve under the right column is gone.
    expect(css).toMatch(/\.disc-assistant\[data-placement="docked"\]\s*\{[^}]*position: static/);
    expect(css).not.toMatch(/\.home__side[^{]*\{[^}]*margin-block-end/);
  });
});

describe('cheekier 1997 microcopy', () => {
  it('Pinpointer adds a hint under "No matching articles." without changing it', async () => {
    const { Pinpointer } = await import('../../src/components/Pinpointer');
    render(<Pinpointer discs={[castlesDisc]} onOpenSection={() => {}} />);
    const box = screen.getByRole('combobox', { name: /Pinpointer/ });
    fireEvent.change(box, { target: { value: 'zeppelin' } });
    fireEvent.focus(box);
    expect(screen.getByText('No matching articles.')).toBeTruthy();
    expect(screen.getByText(t('en', 'pin_emptyHint'))).toBeTruthy();
  });

  it('every Burn dialog error carries a quip that names the button to press', async () => {
    const { BurnDialog } = await import('../../src/components/BurnDialog');
    const user = userEvent.setup();
    const offline = () => Promise.reject(new TypeError('offline'));
    render(<BurnDialog onBurned={() => {}} onClose={() => {}} fetch={offline} minBurnMs={0} online={() => true} />);
    await user.type(screen.getByRole('textbox'), 'https://example.com/a');
    await user.click(screen.getByRole('button', { name: 'Burn' }));
    const alert = await screen.findByRole('alert');
    await waitFor(() => expect(alert.querySelector('.burn-error__quip')).not.toBeNull(), { timeout: 4000 });
    const quip = alert.querySelector('.burn-error__quip')!.textContent!;
    const named = [...alert.querySelectorAll('.burn-error__actions .bevel-button')].map((b) => b.textContent!);
    if (named.some((n) => n.startsWith('Burn offline'))) expect(quip).toBe(t('en', 'burn_quipOffline'));
    else if (named.some((n) => n.startsWith('Try as Wikipedia'))) expect(quip).toBe(t('en', 'burn_quipWiki'));
    else expect(quip).toBe(t('en', 'burn_quipRetry'));
    for (const l of LOCALES) {
      expect(t(l, 'burn_offlineFrom', { topic: 'T' }), l).toContain('T');
      expect(t(l, 'burn_tryWiki', { topic: 'T' }), l).toContain('T');
    }
  });
});
