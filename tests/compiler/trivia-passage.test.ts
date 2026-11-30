import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPILE_TEMPLATES } from '../../src/model/compile/templates';
import { OPTION_MAX, PROMPT_MAX, SNIPPET_MAX, pickPassage, sentences, textWidth } from '../../src/model/compile/trivia';
import { compileDisc } from '../../src/model/compiler';
import type { ExtractedSource } from '../../src/model/compiler';
import type { Section } from '../../src/model/manifest';

const section = (paragraphs: string[], title = 'Lighthouses'): Section => ({ section_id: 's', title, paragraphs });

const LONG = `${'A very long clause about lamps and lenses and keepers '.repeat(6)}ends here.`;

describe('trivia passages quote whole sentences', () => {
  it('limits leave room for a full snippet inside every language template', () => {
    expect(SNIPPET_MAX).toBe(220);
    expect(PROMPT_MAX).toBe(280);
    expect(OPTION_MAX).toBe(120);
    for (const [lang, t] of Object.entries(COMPILE_TEMPLATES)) {
      expect(t.passagePrompt('x'.repeat(SNIPPET_MAX)).length, lang).toBeLessThanOrEqual(PROMPT_MAX);
    }
  });

  it('picks the first whole sentence that fits, not a cut-off paragraph', () => {
    const s = section([
      'A lighthouse guides ships at night with a strong lamp. It was often kept by a family when storms came in from the sea and the keeper had to stay awake.',
    ]);
    expect(pickPassage(s)).toBe('A lighthouse guides ships at night with a strong lamp.');
  });

  it('skips sentences that are too long or too short', () => {
    const s = section(['Yes.', LONG, 'The Fresnel lens of 1822 made the light visible far out to sea.']);
    expect(pickPassage(s)).toBe('The Fresnel lens of 1822 made the light visible far out to sea.');
  });

  it('uses a short sentence when it is the only one that fits', () => {
    expect(pickPassage(section([LONG, 'Lamps glow.']))).toBe('Lamps glow.');
  });

  it('falls back to truncate only when every sentence is too long', () => {
    const out = pickPassage(section([LONG]));
    expect(out.length).toBeLessThanOrEqual(SNIPPET_MAX);
    expect(out.endsWith('\u2026')).toBe(true);
    expect(pickPassage(section([], 'Only A Title'))).toBe('Only A Title');
  });

  it('gives CJK passages the same on-screen room as Latin ones', () => {
    expect(textWidth('abc')).toBe(3);
    expect(textWidth('灯台')).toBe(4);
    const fitsJa = `${'灯'.repeat(100)}。`;
    const tooWideJa = `${'灯'.repeat(150)}。`;
    expect(pickPassage(section([tooWideJa + fitsJa]))).toBe(fitsJa);
    const cut = pickPassage(section([tooWideJa]));
    expect(cut.endsWith('\u2026')).toBe(true);
    expect(textWidth(cut)).toBeLessThanOrEqual(SNIPPET_MAX);
    expect(cut.length).toBeGreaterThan(100);
  });

  it('splits CJK and Arabic sentences', () => {
    expect(sentences('灯台は船を導く。夜に光る！本当？')).toEqual(['灯台は船を導く。', '夜に光る！', '本当？']);
    expect(sentences('ما هي المنارة؟ إنها برج.')).toEqual(['ما هي المنارة؟', 'إنها برج.']);
  });

  it('compiled passage prompts quote a whole sentence and statement options avoid cuts when they can', () => {
    const lead =
      'A lighthouse is a tower with a strong light that guides ships at night, and its keepers once trimmed the wicks by hand.';
    const source: ExtractedSource = {
      title: 'Lighthouses',
      headings: ['History', 'Optics', 'Keepers', 'Today'],
      paragraphs: [
        `${lead} Later towers used clockwork to turn the lens when the keeper wound the weights each evening.`,
        'The Fresnel lens of 1822 made the light visible far out to sea and saved a great deal of fuel.',
        'Keepers tended the lamps through long winter nights and logged every passing ship in a book.',
        'Many lighthouses are automated today, and some have become small museums by the shore.',
      ],
      metadata: { kind: 'topic', source: 'Topic: Lighthouses' },
    };
    const m = compileDisc(source);
    const passages = m.trivia.filter((q) => q.prompt.startsWith('Which article contains this passage'));
    expect(passages.length).toBeGreaterThan(0);
    for (const q of m.trivia) {
      expect(q.prompt.length).toBeLessThanOrEqual(PROMPT_MAX);
      expect(q.prompt).not.toContain('\u2026');
      for (const o of q.options) expect(o.endsWith('\u2026'), o).toBe(false);
    }
    for (const q of passages) {
      const quoted = /"(.+)"\?$/.exec(q.prompt)![1]!;
      expect(quoted).toMatch(/[.!?]$/);
      const sec = m.sections.find((s) => s.section_id === q.section_id)!;
      expect(sec.paragraphs.some((p) => p.includes(quoted))).toBe(true);
    }
  });
});

describe('long prompts wrap in the Flashcard card and the KeepMaze question', () => {
  const css = (f: string): string => readFileSync(resolve(__dirname, '../../src/styles', f), 'utf8');
  const rule = (src: string, selector: string): string => {
    const at = src.indexOf(`${selector} {`);
    expect(at, selector).toBeGreaterThanOrEqual(0);
    return src.slice(at, src.indexOf('}', at));
  };

  it('card text, prompt, and options wrap and never clip', () => {
    const blocks = [
      rule(css('flashcards.css'), '.flashcards__text'),
      rule(css('keepmaze.css'), '.keepmaze__question--manuscript .keepmaze__prompt'),
      rule(css('keepmaze.css'), '.keepmaze__option'),
    ];
    for (const b of blocks) {
      expect(b).toMatch(/white-space:\s*normal/);
      expect(b).toMatch(/overflow-wrap:\s*anywhere/);
      expect(b).not.toMatch(/nowrap|text-overflow|overflow:\s*hidden/);
    }
    expect(rule(css('keepmaze.css'), '.keepmaze__option')).toMatch(/text-align:\s*start/);
  });
});
