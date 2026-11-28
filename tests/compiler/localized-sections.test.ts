import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { planSections } from '../../src/model/compile/sections';
import { SECTION_TEMPLATES } from '../../src/model/compile/templates';
import { compileDisc } from '../../src/model/compiler';
import type { ExtractedSource, SourceKind } from '../../src/model/compiler';
import { WIKI_LANGUAGES } from '../../src/model/languages';
import { validateManifest } from '../../src/model/validate';

/** A source with no headings and no text, so every section is generated from the templates. */
const bare = (kind: SourceKind = 'topic', extra: Partial<ExtractedSource['metadata']> = {}): ExtractedSource => ({
  title: 'Lighthouse',
  headings: [],
  paragraphs: [],
  metadata: { kind, source: 'Topic: Lighthouse', ...extra },
});

const ENGLISH_PHRASES = [
  'This article introduces',
  'Source (Web page)',
  'Web page',
  'Part 1 of',
  'Previous article:',
  'Next article:',
  'Expansion Pack compiled from',
  'Key Ideas',
  'How It Works',
  'Languages:',
  'By:',
];

describe('localized section templates (sections.ts)', () => {
  it('English keeps the original wording, character for character', () => {
    const m = compileDisc(bare('github', { languages: ['TypeScript', 'CSS'], author: 'octo' }));
    expect(m.sections.map((s) => s.title)).toEqual(['Overview', 'Key Ideas', 'Background', 'How It Works', 'In Practice']);
    expect(m.sections.map((s) => s.section_id)).toEqual(['s01-overview', 's02-key-ideas', 's03-background', 's04-how-it-works', 's05-in-practice']);
    const first = m.sections[0]!;
    expect(first.paragraphs).toEqual([
      'This article introduces "Overview" as part of "Lighthouse". It was generated from GitHub repository content, so treat it as a starting point and check the source for details.',
      'Source (GitHub repository): Topic: Lighthouse',
    ]);
    expect(first.facts).toEqual(['Languages: TypeScript, CSS', 'By: octo']);
    expect(first.timeline).toEqual([
      { when: 'Part 1 of 5', event: 'Overview in Lighthouse' },
      { when: 'After', event: 'Next article: Key Ideas' },
    ]);
    expect(m.sections[1]!.facts).toEqual(['Article 2 of 5 in "Lighthouse".']);
    expect(m.sections[1]!.timeline![1]).toEqual({ when: 'Before', event: 'Previous article: Overview' });
    expect(m.tagline).toBe('A GitHub repository Expansion Pack compiled from Topic: Lighthouse.');
    expect(planSections(bare(), undefined, undefined, 'en')).toEqual(planSections(bare()));
    expect(planSections(bare(), undefined, undefined, 'klingon')).toEqual(planSections(bare()));
  });

  it('every language has eight distinct filler titles and every template keeps its inputs', () => {
    for (const lang of WIKI_LANGUAGES) {
      const t = SECTION_TEMPLATES[lang];
      expect(t.pool, lang).toHaveLength(8);
      expect(new Set(t.pool.map((p) => p.toLowerCase())).size, lang).toBe(8);
      for (const k of ['github', 'webpage', 'markdown', 'topic'] as const) expect(t.kindLabels[k].trim(), `${lang}.${k}`).not.toBe('');
      expect(t.intro('S1', 'D1', 'K1'), lang).toMatch(/(?=.*S1)(?=.*D1)(?=.*K1)/);
      expect(t.attribution('K1', 'L1'), lang).toMatch(/(?=.*K1)(?=.*L1)/);
      expect(t.tagline('K1', 'L1'), lang).toMatch(/(?=.*K1)(?=.*L1)/);
      expect(t.articleOf(2, 7, 'D1'), lang).toMatch(/(?=.*2)(?=.*7)(?=.*D1)/);
      expect(t.part(2, 7), lang).toMatch(/(?=.*2)(?=.*7)/);
      expect(t.inDisc('S1', 'D1'), lang).toMatch(/(?=.*S1)(?=.*D1)/);
      for (const f of [t.previous, t.next, t.languages, t.author]) expect(f('X1'), lang).toContain('X1');
      const all = [...t.pool, t.unknownSource, t.untitledDisc, t.before, t.after, t.taglineFallback, t.intro('a', 'b', 'c')];
      for (const s of all) expect(s, lang).not.toMatch(/[<>]/);
    }
  });

  it.each(WIKI_LANGUAGES.filter((l) => l !== 'en').map((l) => [l]))('a %s disc gets its own generated articles, with the English ids', (lang) => {
    const en = compileDisc(bare('webpage', { languages: ['HTML'], author: 'Ada' }));
    const m = compileDisc(bare('webpage', { languages: ['HTML'], author: 'Ada' }), { language: lang });
    const t = SECTION_TEMPLATES[lang];
    expect(m.sections.map((s) => s.title)).toEqual(t.pool.slice(0, 5));
    expect(m.sections.map((s) => s.section_id)).toEqual(en.sections.map((s) => s.section_id));
    expect(m.sections[0]!.paragraphs.slice(-1)[0]).toBe(t.attribution(t.kindLabels.webpage, 'Topic: Lighthouse'));
    expect(m.sections[0]!.timeline![0]!.when).toBe(t.part(1, 5));
    expect(m.tagline).toBe(t.tagline(t.kindLabels.webpage, 'Topic: Lighthouse'));
    const text = JSON.stringify(m.sections);
    for (const phrase of ENGLISH_PHRASES) expect(text, `${lang}: ${phrase}`).not.toContain(phrase);
    expect(validateManifest(m).ok).toBe(true);
  });

  it('localizes the untitled-disc and unknown-source fallbacks', () => {
    const empty: ExtractedSource = { title: '', headings: [], paragraphs: [], metadata: { kind: 'markdown', source: '' } };
    expect(compileDisc(empty).title).toBe('Untitled Disc');
    expect(JSON.stringify(compileDisc(empty).sections)).toContain('Source (Markdown text): unknown source');
    const de = compileDisc(empty, { language: 'de' });
    expect(de.title).toBe('Unbenannte Disc');
    expect(de.sections[0]!.paragraphs.slice(-1)[0]).toBe('Quelle (Markdown-Text): unbekannte Quelle');
  });

  it('a heading that already has a filler title in the disc language is not repeated', () => {
    const src: ExtractedSource = { ...bare(), headings: ['Überblick'] };
    const titles = compileDisc(src, { language: 'de' }).sections.map((s) => s.title);
    expect(titles[0]).toBe('Überblick');
    expect(new Set(titles.map((x) => x.toLowerCase())).size).toBe(titles.length);
  });

  it('the section planner stays pure: no DOM, clock, randomness, or UI imports', () => {
    const src = readFileSync(resolve(__dirname, '../../src/model/compile/sections.ts'), 'utf8');
    for (const bad of ['document.', 'window.', 'fetch(', 'Math.random', 'Date.now', 'new Date', 'localStorage', "from 'react'", '../components', '../../i18n']) {
      expect(src).not.toContain(bad);
    }
  });
});
