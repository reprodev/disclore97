// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MediaViewerModal } from '../../src/components/MediaViewerModal';
import type { MediaItem } from '../../src/model/manifest';

const styles = (f: string): string => readFileSync(resolve(__dirname, '../../src/styles', f), 'utf8');
const article = styles('article.css');

/** The body of the first `@media` block whose query starts with `query`, braces balanced. */
function mediaBlock(css: string, query: string): string {
  const at = css.indexOf(`@media ${query}`);
  expect(at, query).toBeGreaterThanOrEqual(0);
  const open = css.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  throw new Error('unbalanced @media block');
}
/** The declarations of `selector` inside `css` (first match). */
function rule(css: string, selector: string): string {
  const at = css.indexOf(`${selector} {`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf('}', at));
}

const TOUCH = mediaBlock(article, '(pointer: coarse), (max-width: 600px)');
const BUTTON = '.picture-viewer .picture-viewer__controls .media-reel__button';

describe('Picture Viewer touch targets', () => {
  it('declares a finger-sized --touch-target token of 36 to 44px', () => {
    const m = /--touch-target:\s*(\d+)px;/.exec(styles('tokens.css'));
    expect(m).not.toBeNull();
    const px = Number(m![1]);
    expect(px).toBeGreaterThanOrEqual(36);
    expect(px).toBeLessThanOrEqual(44);
  });

  it('grows Prev, Play, Next, and Close to the token on a touch screen or a phone-width window', () => {
    const button = rule(TOUCH, BUTTON);
    expect(button).toMatch(/min-block-size:\s*var\(--touch-target\)/);
    expect(button).toMatch(/min-inline-size:\s*var\(--touch-target\)/);
    expect(button).toMatch(/padding-block:/);
    expect(button).toMatch(/padding-inline:/);
    const close = rule(TOUCH, '.picture-viewer .window-ctrl');
    expect(close).toMatch(/inline-size:\s*var\(--touch-target\)/);
    expect(close).toMatch(/block-size:\s*var\(--touch-target\)/);
    // A pressed (or Play's toggled) button keeps its size: the padding only shifts the label by 1px.
    expect(TOUCH).toContain(`${BUTTON}[data-pressed="true"]`);
    expect(TOUCH).toContain(`${BUTTON}[aria-pressed="true"]`);
    expect(TOUCH).toMatch(/padding-block:\s*9px 7px;\s*padding-inline:\s*15px 13px;/);
  });

  it('follows the steering rules: tokens, logical properties, square corners, no blur', () => {
    expect(TOUCH).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(TOUCH).not.toMatch(/border-radius|blur\(|box-shadow|gradient/);
    expect(TOUCH).not.toMatch(/(^|[\s;{])(width|height|min-width|min-height|padding-(left|right|top|bottom)|margin-(left|right)):/);
  });

  it('keeps the compact 1997 desktop sizes outside the media query', () => {
    const outside = article.replace(TOUCH, '').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(rule(outside, '.media-reel .media-reel__button')).toMatch(/padding:\s*1px 5px;/);
    expect(rule(styles('window.css'), '.window-ctrl')).toMatch(/width:\s*18px;[\s\S]*height:\s*16px;/);
    expect(outside).not.toContain('--touch-target');
  });

  it('keeps a picture inside the mat on a narrow screen', () => {
    expect(rule(article, '.picture-viewer__img')).toMatch(/max-width:\s*min\(820px, 90vw, 100%\)/);
  });
});

describe('the rule matches the Picture Viewer markup', () => {
  afterEach(cleanup);
  const at = (path: string) => ['https:', '', 'upload.wikimedia.org', path].join('/');
  const media: MediaItem[] = [
    { url: at('poster.jpg'), caption: 'Poster' },
    { url: at('film.webm'), caption: 'The film', kind: 'video', poster: at('film.jpg') },
  ];

  it('Prev, Play, Next, and Close carry the classes the touch rule targets', () => {
    render(
      <MediaViewerModal
        title="Plan 9"
        media={media}
        index={0}
        broken={new Set()}
        loaded={new Set()}
        fallback={(c) => <div>{c}</div>}
        onStep={() => {}}
        onSelect={() => {}}
        onLoad={() => {}}
        onError={() => {}}
        onClose={() => {}}
      />,
    );
    const buttons = [...document.querySelectorAll<HTMLButtonElement>(BUTTON)];
    expect(buttons.map((b) => b.textContent)).toEqual(['Prev', 'Play', 'Next']);
    const close = document.querySelector<HTMLButtonElement>('.picture-viewer .window-ctrl');
    expect(close?.getAttribute('aria-label')).toBe('Close');
  });
});
