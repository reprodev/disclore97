// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (f: string) => readFileSync(resolve(__dirname, '../docs', f), 'utf8');
const parse = (text: string) => new DOMParser().parseFromString(text, 'image/svg+xml');

describe.each(['disclore-97-thumbnail.svg', 'disclore-97-outro.svg'])('%s', (file) => {
  const text = read(file);
  const doc = parse(text);
  const root = doc.documentElement;
  const words = doc.documentElement.textContent ?? '';

  it('is well-formed 16:9 SVG at 1280 x 720', () => {
    expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
    expect(root.tagName).toBe('svg');
    expect(root.getAttribute('viewBox')).toBe('0 0 1280 720');
    expect(root.getAttribute('width')).toBe('1280');
    expect(root.getAttribute('height')).toBe('720');
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')!.trim()).not.toBe('');
  });

  it('matches the logo: Georgia wordmark, crisp pixel emblem, parchment, Win95 status bar', () => {
    const logo = read('disclore-97-logo.svg');
    expect(words).toContain("DISCLORE '97");
    expect(text).toMatch(/font-family="Georgia, 'Times New Roman', serif"[^>]*>DISCLORE <tspan fill="#7A1C24">'97/);
    expect(text).toContain('shape-rendering="crispEdges"');
    for (const colour of ['#F4ECD8', '#0B2E59', '#7A1C24', '#C89B3C', '#C0C0C0', '#000080']) {
      expect(text, colour).toContain(colour);
      expect(logo, colour).toContain(colour);
    }
    expect(words).toContain('Drive D:\\DISCLORE97');
  });

  it('carries the live address and the three edition badges', () => {
    expect(words).toContain('https://disclore97.reprodev.com');
    for (const edition of ['Classic \u201997', 'Haunted', 'Christmas']) expect(words).toContain(edition);
    expect(words).toContain('Editions: Classic \u201997 \u2022 Haunted \u2022 Christmas');
  });

  it('keeps the design rules: no gradients, filters, blur, rounded corners, images, or trademarked names', () => {
    expect(text).not.toMatch(/Gradient|<filter|blur|<image|<foreignObject|<script/i);
    // Square corners: no rect may round its corners (an ellipse's rx is its radius, not a corner).
    for (const r of Array.from(doc.getElementsByTagName('rect'))) for (const a of ['rx', 'ry']) expect(r.getAttribute(a) ?? '0', a).toBe('0');
    expect(text).not.toMatch(/Encarta|Microsoft/i);
  });
});

describe('the outro end card', () => {
  it('has the call to action', () => {
    const words = parse(read('disclore-97-outro.svg')).documentElement.textContent ?? '';
    expect(words).toContain('Try Live \u2022 Build Your Own Study Library \u2022 Offline Ready');
  });
});
