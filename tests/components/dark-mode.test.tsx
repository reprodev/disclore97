// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import { DisplayPropertiesDialog } from '../../src/components/DisplayPropertiesDialog';
import { StartMenu } from '../../src/components/StartMenu';
import { castlesDisc } from '../../src/discs/castles';
import { LOCALES, TABLES } from '../../src/i18n';
import { LocaleContext } from '../../src/i18n/LocaleContext';
import type { StorageLike } from '../../src/library/discLibrary';
import { applyDarkMode, CHRISTMAS_CLASS, DARK_CLASS, DARK_MODE_KEY, HAUNTED_CLASS, loadDarkMode, saveDarkMode, THEME_KEY } from '../../src/library/theme';

const root = document.documentElement;
afterEach(() => {
  cleanup();
  root.classList.remove(DARK_CLASS, HAUNTED_CLASS, CHRISTMAS_CLASS);
  root.style.removeProperty('--color-night');
  document.head.querySelector('meta[name="theme-color"]')?.remove();
  vi.restoreAllMocks();
});

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  const storage: StorageLike & { map: Map<string, string> } = {
    map,
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  } as StorageLike & { map: Map<string, string> };
  return storage;
}
const refusing: StorageLike = {
  length: 0,
  key: () => null,
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
} as unknown as StorageLike;

// ---- library/theme.ts ---------------------------------------------------------------------------

describe('loadDarkMode / saveDarkMode / applyDarkMode', () => {
  it('defaults to Light on a first visit, and reads only "1" as Dark', () => {
    expect(DARK_MODE_KEY).toBe('disclore97.darkMode');
    expect(DARK_CLASS).toBe('theme-dark');
    expect(loadDarkMode(memoryStorage())).toBe(false);
    expect(loadDarkMode(undefined)).toBe(false);
    expect(loadDarkMode(memoryStorage({ [DARK_MODE_KEY]: '1' }))).toBe(true);
    for (const v of ['0', 'true', 'dark', '']) expect(loadDarkMode(memoryStorage({ [DARK_MODE_KEY]: v })), v).toBe(false);
    expect(loadDarkMode(refusing)).toBe(false);
  });

  it('saves Dark as "1" and Light by removing the key, and reports a refusal', () => {
    const s = memoryStorage();
    expect(saveDarkMode(s, true)).toBe(true);
    expect(s.map.get(DARK_MODE_KEY)).toBe('1');
    expect(saveDarkMode(s, false)).toBe(true);
    expect(s.map.has(DARK_MODE_KEY)).toBe(false);
    expect(saveDarkMode(undefined, true)).toBe(false);
    expect(saveDarkMode(refusing, true)).toBe(false);
  });

  it('toggles theme-dark on its own, leaving the edition class alone, and syncs the theme colour', () => {
    root.classList.add(HAUNTED_CLASS);
    root.style.setProperty('--color-night', '#0A1628');
    applyDarkMode(root, true);
    expect(root.classList.contains(DARK_CLASS)).toBe(true);
    expect(root.classList.contains(HAUNTED_CLASS)).toBe(true);
    expect(document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content).toBe('#0A1628');
    root.style.setProperty('--color-night', '#0B2E59');
    applyDarkMode(root, false);
    expect(root.classList.contains(DARK_CLASS)).toBe(false);
    expect(root.classList.contains(HAUNTED_CLASS)).toBe(true);
    expect(document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content).toBe('#0B2E59');
  });
});

// ---- Controls -----------------------------------------------------------------------------------

describe('Display Properties: Dark Mode checkbox', () => {
  const dialog = (dark: boolean, onDarkModeChange = vi.fn(), locale: 'en' | 'ar' = 'en') =>
    render(
      <LocaleContext.Provider value={locale}>
        <DisplayPropertiesDialog edition="classic" wallpaper="edition" onChange={() => {}} onClose={() => {}} darkMode={dark} onDarkModeChange={onDarkModeChange} />
      </LocaleContext.Provider>,
    );

  it('is a Win95 checkbox with its hook, showing the current state', () => {
    const spy = vi.fn();
    dialog(false, spy);
    const box = screen.getByRole('checkbox', { name: 'Dark Mode' }) as HTMLInputElement;
    expect(box.getAttribute('data-demo')).toBe('display-dark-toggle');
    expect(box.className).toBe('win95-check__box');
    expect(box.closest('label')!.classList.contains('win95-check')).toBe(true);
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    expect(spy).toHaveBeenCalledWith(true);
    cleanup();
    dialog(true, spy);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Dark Mode' }));
    expect(spy).toHaveBeenLastCalledWith(false);
  });

  it('is labelled in the shell language, and hidden without a handler', () => {
    dialog(false, vi.fn(), 'ar');
    expect(screen.getByRole('checkbox', { name: TABLES.ar.dp_darkMode })).toBeTruthy();
    cleanup();
    render(<DisplayPropertiesDialog edition="classic" wallpaper="edition" onChange={() => {}} onClose={() => {}} />);
    expect(document.querySelector('[data-demo="display-dark-toggle"]')).toBeNull();
  });
});

describe('Start > Settings: Dark Mode item', () => {
  it('is a menuitemcheckbox with its hook; choosing it flips the mode and closes the menu', () => {
    const toggle = vi.fn();
    const close = vi.fn();
    render(<StartMenu discs={[]} onOpenDisc={() => {}} onCloseAll={() => {}} onClose={close} darkMode={false} onToggleDarkMode={toggle} />);
    fireEvent.click(screen.getByRole('menuitem', { name: /^Settings/ }));
    const item = within(screen.getByRole('menu', { name: 'Settings' })).getByRole('menuitemcheckbox', { name: /Dark Mode/ });
    expect(item.getAttribute('data-demo')).toBe('dark-mode-toggle');
    expect(item.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(item);
    expect(toggle).toHaveBeenCalledWith(true);
    expect(close).toHaveBeenCalled();
  });

  it('shows a check while Dark Mode is on, and is left out without a handler', () => {
    const { rerender } = render(<StartMenu discs={[]} onOpenDisc={() => {}} onCloseAll={() => {}} onClose={() => {}} darkMode onToggleDarkMode={() => {}} />);
    fireEvent.click(screen.getByRole('menuitem', { name: /^Settings/ }));
    const item = screen.getByRole('menuitemcheckbox', { name: /Dark Mode/ });
    expect(item.getAttribute('aria-checked')).toBe('true');
    expect(item.textContent).toContain('\u2713');
    rerender(<StartMenu discs={[]} onOpenDisc={() => {}} onCloseAll={() => {}} onClose={() => {}} />);
    expect(document.querySelector('[data-demo="dark-mode-toggle"]')).toBeNull();
  });
});

describe('Dark Mode in the app', () => {
  it('starts Light, turns on from the Start menu, saves, survives a reload, and is independent of the edition', async () => {
    const user = userEvent.setup();
    const storage = memoryStorage();
    render(<App sources={[castlesDisc]} storage={storage} />);
    expect(root.classList.contains(DARK_CLASS)).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    await user.click(screen.getByRole('menuitem', { name: /^Settings/ }));
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Dark Mode/ }));
    expect(root.classList.contains(DARK_CLASS)).toBe(true);
    expect(storage.map.get(DARK_MODE_KEY)).toBe('1');
    // Switching the edition keeps Dark Mode, and Dark Mode does not touch the saved edition.
    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    await user.click(screen.getByRole('menuitem', { name: /^Settings/ }));
    await user.click(screen.getByRole('menuitemradio', { name: /Haunted Edition/ }));
    expect(root.classList.contains(HAUNTED_CLASS)).toBe(true);
    expect(root.classList.contains(DARK_CLASS)).toBe(true);
    expect(storage.map.get(THEME_KEY)).toBe('haunted');
    cleanup();
    expect(root.classList.contains(DARK_CLASS)).toBe(false);
    render(<App sources={[castlesDisc]} storage={storage} />);
    expect(root.classList.contains(DARK_CLASS)).toBe(true);
    // And off again from Display Properties.
    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    await user.click(screen.getByRole('menuitem', { name: /^Settings/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Display Properties...' }));
    const box = screen.getByRole('checkbox', { name: 'Dark Mode' }) as HTMLInputElement;
    expect(box.checked).toBe(true);
    await user.click(box);
    expect(root.classList.contains(DARK_CLASS)).toBe(false);
    expect(storage.map.has(DARK_MODE_KEY)).toBe(false);
  });
});

// ---- Tokens -------------------------------------------------------------------------------------

describe(':root.theme-dark tokens', () => {
  const css = readFileSync(resolve(__dirname, '../../src/styles/tokens.css'), 'utf8');
  const block = (selector: string) => {
    const at = css.indexOf(`${selector} {`);
    expect(at, selector).toBeGreaterThanOrEqual(0);
    return css.slice(at, css.indexOf('}', at));
  };
  const vars = (text: string) => new Map(Array.from(text.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)).map((m) => [m[1]!, m[2]!.trim()]));
  const base = vars(css.slice(0, css.indexOf('}')));
  const dark = vars(block(':root.theme-dark'));
  const luminance = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(dark.get(a)!), luminance(dark.get(b)!)].sort((x, y) => y - x);
    return (hi! + 0.05) / (lo! + 0.05);
  };

  it('comes after the edition blocks, so it applies over any edition', () => {
    expect(css.indexOf(':root.theme-dark {')).toBeGreaterThan(css.indexOf(':root.theme-haunted {'));
    expect(css.indexOf(':root.theme-dark {')).toBeGreaterThan(css.indexOf(':root.theme-christmas {'));
  });

  it('overrides only existing tokens, every one as a hex colour, and covers every group asked for', () => {
    for (const [name, value] of dark) {
      expect(base.has(name), name).toBe(true);
      expect(value, name).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
    for (const group of ['surface', 'title-bg', 'title-text', 'bevel-hi', 'bevel-shadow', 'bevel-edge', 'tooltip-bg', 'desktop', 'paper', 'ink', 'parchment', 'watermark-ink', 'stone', 'gold', 'crimson', 'forest', 'sky', 'night', 'console-bg', 'console-text']) {
      expect(dark.has(`--color-${group}`), group).toBe(true);
    }
  });

  it('keeps the edition lettering, square corners, and no gradients or blur', () => {
    for (const name of ['--font-display', '--display-tracking', '--display-weight', '--font-serif', '--font-ui']) expect(dark.has(name), name).toBe(false);
    const body = block(':root.theme-dark');
    expect(body).not.toMatch(/gradient\(|blur\(|border-radius|box-shadow/);
  });

  it('reads at 7:1 for body text and labels, and 4.5:1 or more for accents', () => {
    for (const bg of ['--color-surface', '--color-paper', '--color-parchment', '--color-tooltip-bg']) {
      expect(contrast('--color-ink', bg), `ink on ${bg}`).toBeGreaterThanOrEqual(7);
      expect(contrast('--color-ui-text', bg), `ui-text on ${bg}`).toBeGreaterThanOrEqual(7);
      expect(contrast('--color-ui-muted', bg), `ui-muted on ${bg}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast('--color-heading', bg), `heading on ${bg}`).toBeGreaterThanOrEqual(7);
      expect(contrast('--color-accent-text', bg), `accent on ${bg}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast('--color-sepia-text', bg), `sepia on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast('--color-title-text', '--color-title-bg')).toBeGreaterThanOrEqual(7);
    expect(contrast('--color-console-text', '--color-console-bg')).toBeGreaterThanOrEqual(7);
    expect(contrast('--color-on-dark', '--color-desktop')).toBeGreaterThanOrEqual(7);
    expect(contrast('--color-title-text', '--color-crimson')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('--color-accent-on-gold', '--color-gold-light'), 'drop cap').toBeGreaterThanOrEqual(4.5);
    // Both progress bars draw their blocks on a --color-paper track.
    expect(contrast('--color-progress-fill', '--color-paper'), 'progress blocks on the track').toBeGreaterThanOrEqual(4.5);
    for (const bg of ['--color-surface', '--color-paper', '--color-parchment']) {
      expect(contrast('--color-forest', bg), `forest on ${bg}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast('--color-crimson-dark', bg), `crimson-dark on ${bg}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast('--color-gold-dark', bg), `gold-dark on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // The bevels still read as a raised edge: light top-left, dark bottom-right around the surface.
    expect(luminance(dark.get('--color-bevel-hi')!)).toBeGreaterThan(luminance(dark.get('--color-surface')!));
    expect(luminance(dark.get('--color-bevel-shadow')!)).toBeLessThan(luminance(dark.get('--color-surface')!));
  });

  it('text roles default to the token the text used before, so the editions look exactly as they did', () => {
    expect(base.get('--color-ui-text')).toBe('var(--color-bevel-edge)');
    expect(base.get('--color-ui-muted')).toBe('var(--color-bevel-shadow)');
    expect(base.get('--color-heading')).toBe('var(--color-title-bg)');
    expect(base.get('--color-accent-text')).toBe('var(--color-crimson)');
    expect(base.get('--color-sepia-text')).toBe('var(--color-wood-dark)');
    expect(base.get('--color-on-dark')).toBe('var(--color-paper)');
    expect(base.get('--color-accent-on-gold')).toBe('var(--color-crimson)');
    expect(base.get('--color-progress-fill')).toBe('var(--color-title-bg)');
    // Text with no colour of its own inherits the UI text role.
    expect(readFileSync(resolve(__dirname, '../../src/styles/win95.css'), 'utf8')).toMatch(/:root\s*\{\s*color:\s*var\(--color-ui-text\);/);
    for (const sel of [':root.theme-haunted', ':root.theme-christmas']) {
      for (const role of ['ui-text', 'ui-muted', 'heading', 'accent-text', 'sepia-text', 'on-dark', 'accent-on-gold', 'progress-fill']) expect(vars(block(sel)).has(`--color-${role}`), `${sel} ${role}`).toBe(false);
    }
  });

  it('no stylesheet colours text with a token that turns dark in Dark Mode', () => {
    const offenders: string[] = [];
    for (const name of readdirSync(resolve(__dirname, '../../src/styles')).filter((n) => n.endsWith('.css') && n !== 'tokens.css')) {
      const text = readFileSync(resolve(__dirname, '../../src/styles', name), 'utf8');
      for (const m of text.matchAll(/(?:^|[^-\w])color:\s*var\(--color-(bevel-edge|bevel-shadow|title-bg|crimson|wood-dark|paper)\)/gm)) offenders.push(`${name}: ${m[0].trim()}`);
    }
    expect(offenders).toEqual([]);
  });
});

describe('dp_darkMode', () => {
  it('is in all 12 dictionaries and names no tribute product', () => {
    expect(LOCALES).toHaveLength(12);
    for (const l of LOCALES) {
      expect(TABLES[l].dp_darkMode?.trim(), l).toBeTruthy();
      expect(TABLES[l].dp_darkMode, l).not.toMatch(/Encarta|MindMaze|Clippy|[<>]/i);
    }
    expect(TABLES.en.dp_darkMode).toBe('Dark Mode');
  });
});
