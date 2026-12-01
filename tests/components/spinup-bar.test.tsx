// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { SPINUP_BLOCKS, SPINUP_STEP_MS, SpinUpBar } from '../../src/components/SpinUpBar';

afterEach(cleanup);

const css = (f: string) => readFileSync(resolve(__dirname, '../../src/styles', f), 'utf8');
const rule = (src: string, selector: string) => {
  const at = src.indexOf(`${selector} {`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  return src.slice(at, src.indexOf('}', at));
};
/** The whole @keyframes block, brace-matched. */
const keyframes = (src: string, name: string) => {
  const at = src.indexOf(`@keyframes ${name} {`);
  expect(at, name).toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (let i = src.indexOf('{', at); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(at, i + 1);
  }
  throw new Error('unbalanced');
};
const ms = (delay: string) => {
  const m = /^(\d+(?:\.\d+)?)(ms|s)$/.exec(delay);
  expect(m, delay).not.toBeNull();
  return m![2] === 's' ? Number(m![1]) * 1000 : Number(m![1]);
};

describe('Reading disc... 4x', () => {
  it('draws all 16 blocks with strictly increasing whole-millisecond delays, starting at 0', () => {
    render(<SpinUpBar />);
    expect(screen.getByRole('progressbar', { name: 'Reading disc at 4x speed' }).textContent).toContain('Reading disc... 4x');
    const blocks = [...document.querySelectorAll<HTMLElement>('.spinup__block')];
    expect(SPINUP_BLOCKS).toBe(16);
    expect(blocks).toHaveLength(16);
    const delays = blocks.map((b) => ms(b.style.animationDelay));
    expect(delays).toEqual(Array.from({ length: 16 }, (_, i) => i * SPINUP_STEP_MS));
    for (let i = 1; i < delays.length; i++) expect(delays[i]!, `block ${i + 1}`).toBeGreaterThan(delays[i - 1]!);
    // The last block is shown well before the bar folds away.
    const hide = /animation:\s*spinup-hide\s+(\d+(?:\.\d+)?)s/.exec(rule(css('desktop.css'), '.spinup'));
    expect(hide).not.toBeNull();
    expect(delays[15]! + 50).toBeLessThan(Number(hide![1]) * 1000);
  });

  it('reveals each block deterministically: opacity 0 until its delay, then solid at once and held', () => {
    for (const [file, selector] of [
      ['desktop.css', '.spinup__block'],
      ['splash.css', '.splash__block'],
    ] as const) {
      const body = rule(css(file), selector);
      expect(body, selector).toMatch(/opacity:\s*0;/);
      expect(body, selector).toMatch(/animation:\s*spinup-block\s+0\.05s\s+steps\(1,\s*start\)\s+forwards;/);
      // The old frame-sensitive visibility step is gone.
      expect(body, selector).not.toMatch(/visibility|0\.01s|steps\(1,\s*end\)\s+both/);
      // The fill is the progress role, so Dark Mode can brighten it (see dark-mode.test.tsx).
      expect(body, selector).toMatch(/background:\s*var\(--color-progress-fill\);/);
    }
    // And both tracks it sits on are paper, which is what the contrast check measures against.
    expect(rule(css('desktop.css'), '.spinup__track')).toMatch(/background:\s*var\(--color-paper\);/);
    expect(rule(css('splash.css'), '.splash__bar')).toMatch(/background:\s*var\(--color-paper\);/);
    expect(rule(css('splash.css'), '.splash__track')).not.toMatch(/background/);
    const frames = keyframes(css('desktop.css'), 'spinup-block');
    expect(frames).toMatch(/from\s*\{\s*opacity:\s*0;\s*\}/);
    expect(frames).toMatch(/to\s*\{\s*opacity:\s*1;\s*\}/);
    expect(frames).not.toMatch(/visibility/);
    // Defined once, shared by both bars.
    expect(css('splash.css')).not.toContain('@keyframes spinup-block');
  });

  it('keeps the Win95 rules and reduced motion', () => {
    const desk = css('desktop.css');
    for (const src of [rule(desk, '.spinup__block'), keyframes(desk, 'spinup-block'), rule(desk, '.spinup__track')]) {
      expect(src).not.toMatch(/#[0-9a-f]{3,8}\b/i);
      expect(src).not.toMatch(/gradient\(|blur\(|border-radius:\s*[1-9]/);
    }
    // Reduced motion: the disc bar is not shown at all, and the splash bar steps with its messages.
    expect(desk).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.spinup\s*\{\s*display:\s*none;/);
    const splash = css('splash.css');
    const reduced = splash.slice(splash.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toMatch(/\.splash__block\s*\{\s*animation:\s*none;/);
    expect(reduced).toMatch(/\.splash__bar\[data-step="3"\] \.splash__block\s*\{\s*opacity:\s*1;/);
  });
});
