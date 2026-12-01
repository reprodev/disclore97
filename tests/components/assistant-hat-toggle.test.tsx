// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import { ASSISTANT_VIEWBOX, AssistantSprite, CAP_BASE, HEAD_TOP } from '../../src/components/DiscAssistant';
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
  it('every edition wears it: a navy board, an ink band, a black outline, and a gold tassel that can sway', () => {
    for (const edition of THEMES) {
      const { container, unmount } = render(<AssistantSprite edition={edition} />);
      const svg = container.querySelector('svg')!;
      expect(svg.getAttribute('viewBox')).toBe(ASSISTANT_VIEWBOX);
      const hat = svg.querySelector('g[data-part="mortarboard"]')!;
      expect(hat, edition).not.toBeNull();
      const paint = new Set(Array.from(hat.querySelectorAll('*')).flatMap((e) => [e.getAttribute('fill'), e.getAttribute('stroke')]));
      for (const t of CAP_TOKENS) expect(paint, `${edition} ${t}`).toContain(`var(${t})`);
      const tassel = hat.querySelector('.disc-assistant__tassel')!;
      expect(tassel, edition).not.toBeNull();
      expect(tassel.querySelectorAll('line, polygon').length, edition).toBeGreaterThanOrEqual(2);
      // Vector art, but flat: no gradients, filters, images, or rounded rectangles.
      expect(svg.querySelectorAll('linearGradient, radialGradient, filter, image, use, pattern')).toHaveLength(0);
      for (const r of Array.from(svg.querySelectorAll('rect'))) expect(r.getAttribute('rx')).toBeNull();
      unmount();
    }
  });

  it('sits on each character\u2019s head: the cap band ends at CAP_BASE, just below where the head starts', () => {
    expect(CAP_BASE - HEAD_TOP).toBe(1);
    for (const edition of THEMES) {
      const { container, unmount } = render(<AssistantSprite edition={edition} />);
      const band = container.querySelector('g[data-part="mortarboard"] polygon')!;
      const ys = band.getAttribute('points')!.split(' ').map((p) => Number(p.split(',')[1]));
      expect(Math.max(...ys), edition).toBe(CAP_BASE);
      const body = container.querySelector('[data-part="body"]')!;
      const top = body.tagName.toLowerCase() === 'circle'
        ? Number(body.getAttribute('cy')) - Number(body.getAttribute('r'))
        : (() => {
            const m = /M[\d.]+ ([\d.]+) A([\d.]+)/.exec(body.getAttribute('d')!)!;
            return Number(m[1]) - Number(m[2]);
          })();
      expect(top, edition).toBe(HEAD_TOP);
      unmount();
    }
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
    await user.click(screen.getByRole('menuitem', { name: /^Settings/ }));
    const item = screen.getByRole('menuitemcheckbox', { name: /Disc Assistant/ });
    expect(item.getAttribute('data-demo')).toBe('assistant-toggle');
    expect(item.getAttribute('aria-checked')).toBe('false');
    await user.click(item);
    expect(assistant()).not.toBeNull();
    expect(storage.map.get(ASSISTANT_KEY)).toBe('on');

    // And off again from the same item, and it stays off after a reload.
    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    await user.click(screen.getByRole('menuitem', { name: /^Settings/ }));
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
    await user.click(screen.getByRole('menuitem', { name: /^Settings/ }));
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
    // The toggle is in the Settings flyout, so it is on the page only once that is open.
    expect(demo('assistant-toggle')).toHaveLength(0);
    await user.click(screen.getByRole('menuitem', { name: /^Settings/ }));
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
