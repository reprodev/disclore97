// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import { AssistantSprite, HAT_TOP, MORTARBOARD, SPRITES } from '../../src/components/DiscAssistant';
import { castlesDisc } from '../../src/discs/castles';
import { LOCALES, TABLES } from '../../src/i18n';
import { ASSISTANT_KEY } from '../../src/library/assistant';
import type { StorageLike } from '../../src/library/discLibrary';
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

const CAP_TOKENS = ['--color-cap', '--color-cap-band', '--color-cap-outline', '--color-tassel'];
const assistant = () => document.querySelector('[data-demo="assistant"]');
const demo = (sel: string) => document.querySelectorAll(`[data-demo="${sel}"]`);

describe('the mortarboard', () => {
  it('every edition wears it: a crisp pixel cap with a black outline, navy board, ink band, and gold tassel', () => {
    for (const edition of THEMES) {
      const { container, unmount } = render(<AssistantSprite edition={edition} />);
      const svg = container.querySelector('svg')!;
      expect(svg.getAttribute('shape-rendering')).toBe('crispEdges');
      expect(svg.getAttribute('viewBox')).toBe('0 -6 16 22');
      const hat = svg.querySelector('g[data-part="mortarboard"]')!;
      expect(hat, edition).not.toBeNull();
      const fills = new Set(Array.from(hat.querySelectorAll('rect')).map((r) => r.getAttribute('fill')));
      for (const t of CAP_TOKENS) expect(fills, `${edition} ${t}`).toContain(`var(${t})`);
      expect(hat.querySelectorAll('.disc-assistant__tassel').length, edition).toBeGreaterThanOrEqual(6);
      // Only whole-pixel squares: no curves, gradients, filters, or rounded corners.
      for (const r of Array.from(svg.querySelectorAll('rect'))) {
        expect(r.getAttribute('width')).toBe('1');
        expect(r.getAttribute('height')).toBe('1');
        expect(r.getAttribute('rx')).toBeNull();
      }
      expect(svg.querySelectorAll('path, circle, ellipse, linearGradient, radialGradient, filter')).toHaveLength(0);
      unmount();
    }
  });

  it('sits on each character\u2019s head: the cap band rests on the first row of the sprite', () => {
    for (const edition of THEMES) {
      const bandBottom = HAT_TOP[edition] + MORTARBOARD.length - 1;
      const headTop = SPRITES[edition].findIndex((row) => /[^.g]/.test(row));
      expect(headTop - bandBottom, edition).toBe(1);
      // The hat fits the canvas.
      expect(HAT_TOP[edition], edition).toBeGreaterThanOrEqual(-6);
    }
    expect(MORTARBOARD.every((row) => row.length === 16)).toBe(true);
  });

  it('its colours are defined once in :root, so the cap looks the same in every edition', () => {
    const css = readFileSync(resolve(__dirname, '../../src/styles/tokens.css'), 'utf8');
    const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
    expect(root).toMatch(/--color-cap:\s*#0B2E59;/);
    expect(root).toMatch(/--color-cap-band:\s*#1F1B16;/);
    expect(root).toMatch(/--color-cap-outline:\s*#000000;/);
    expect(root).toMatch(/--color-tassel:\s*#C89B3C;/);
    for (const sel of [':root.theme-haunted', ':root.theme-christmas']) {
      const start = css.indexOf(`${sel} {`);
      const block = css.slice(start, css.indexOf('}', start));
      for (const t of CAP_TOKENS) expect(block, `${sel} ${t}`).not.toContain(`${t}:`);
    }
  });

  it('the App shows the hat in the active edition', () => {
    render(<App sources={[castlesDisc]} storage={memoryStorage({ 'disclore97.theme': 'haunted' })} />);
    const svg = assistant()!.querySelector('svg')!;
    expect(svg.getAttribute('data-sprite')).toBe('haunted');
    expect(svg.querySelector('[data-part="mortarboard"]')).not.toBeNull();
  });
});

describe('turning the Disc Assistant off and back on', () => {
  it('the \u00d7 hides him and saves off; Start > Disc Assistant brings him back and saves on', async () => {
    const user = userEvent.setup();
    const storage = memoryStorage();
    render(<App sources={[castlesDisc]} storage={storage} />);
    const close = within(assistant() as HTMLElement).getByRole('button', { name: 'Close Disc Assistant' });
    expect(close.getAttribute('title')).toBe(TABLES.en.asst_closeTitle);
    await user.click(close);
    expect(assistant()).toBeNull();
    expect(storage.map.get(ASSISTANT_KEY)).toBe('off');

    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    const item = screen.getByRole('menuitemcheckbox', { name: /Disc Assistant/ });
    expect(item.getAttribute('data-demo')).toBe('assistant-toggle');
    expect(item.getAttribute('aria-checked')).toBe('false');
    await user.click(item);
    expect(assistant()).not.toBeNull();
    expect(storage.map.get(ASSISTANT_KEY)).toBe('on');

    // And off again from the same item, and it stays off after a reload.
    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Disc Assistant/ }));
    expect(assistant()).toBeNull();
    cleanup();
    render(<App sources={[castlesDisc]} storage={storage} />);
    expect(assistant()).toBeNull();
  });

  it('Display Properties has a Show the Disc Assistant box that works both ways', async () => {
    const user = userEvent.setup();
    const storage = memoryStorage({ [ASSISTANT_KEY]: 'off' });
    render(<App sources={[castlesDisc]} storage={storage} />);
    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    await user.click(screen.getByRole('menuitem', { name: 'Display Properties...' }));
    const box = screen.getByRole('checkbox', { name: 'Show the Disc Assistant' }) as HTMLInputElement;
    expect(box.getAttribute('data-demo')).toBe('display-assistant-toggle');
    expect(box.checked).toBe(false);
    await user.click(box);
    expect(box.checked).toBe(true);
    expect(storage.map.get(ASSISTANT_KEY)).toBe('on');
    await user.click(box);
    expect(storage.map.get(ASSISTANT_KEY)).toBe('off');
  });

  it('?open=assistant shows him without overwriting a saved off', () => {
    const storage = memoryStorage({ [ASSISTANT_KEY]: 'off' });
    render(<App sources={[castlesDisc]} storage={storage} search="?open=assistant" />);
    expect(assistant()).not.toBeNull();
    expect(storage.map.get(ASSISTANT_KEY)).toBe('off');
    // The next normal visit still honours the saved choice.
    cleanup();
    render(<App sources={[castlesDisc]} storage={storage} />);
    expect(assistant()).toBeNull();
  });

  it('?demo=1 keeps its own setting in session storage and leaves the saved one alone', () => {
    localStorage.setItem(ASSISTANT_KEY, 'off');
    render(<App search="?demo=1" />);
    expect(sessionStorage.getItem(ASSISTANT_KEY)).toBe('on');
    expect(localStorage.getItem(ASSISTANT_KEY)).toBe('off');
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('only one data-demo="assistant-toggle" is ever in the page at a time', async () => {
    const user = userEvent.setup();
    render(<App sources={[castlesDisc]} storage={memoryStorage()} />);
    expect(demo('assistant-toggle')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    expect(demo('assistant-toggle')).toHaveLength(1);
    await user.keyboard('{Escape}');
    await user.click(screen.getByText(castlesDisc.title));
    await user.click(within(screen.getByRole('menubar')).getByRole('menuitem', { name: 'Help' }));
    expect(demo('assistant-toggle')).toHaveLength(1);
  });

  it('the new strings are translated in all 12 dictionaries', () => {
    for (const l of LOCALES) {
      for (const k of ['asst_show', 'asst_closeTitle'] as const) {
        expect(TABLES[l][k].trim(), `${l}.${k}`).not.toBe('');
        if (l !== 'en') expect(TABLES[l][k], `${l}.${k}`).not.toBe(TABLES.en[k]);
      }
    }
  });
});
