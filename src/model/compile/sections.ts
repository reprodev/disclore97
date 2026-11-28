/**
 * Section planning for the disc compiler.
 *
 * Public API:
 *
 *   planSections(source: ExtractedSource, discTitle?: string, ids?: IdAllocator, language?: string): PlannedDisc
 *
 *   interface PlannedDisc { title: string; tagline: string; sections: Section[] }
 *
 * - `source` should already be normalized (sanitized, empties dropped); the
 *   function still re-sanitizes everything it emits and tolerates empty lists.
 * - `discTitle` optionally overrides the derived disc title. It is sanitized
 *   to 1..80 characters and falls back to the derived title when empty.
 * - `ids` optionally supplies a shared id allocator. Section ids come from it.
 * - `language` picks the generated wording (see SECTION_TEMPLATES in templates.ts). English, the
 *   default, is the original wording. A filler section's id always comes from its English title, so
 *   ids and links are the same in every language.
 * - Returns plain JSON values (no `undefined`): 5 to 12 sections, each with
 *   1..8 paragraphs, 1..4 facts, a reading-order timeline, and a plate key
 *   that Plate.tsx defines. Section 0 ends with the attribution paragraph
 *   `Source ({kindLabel}): {label}`. Title is 1..80 and tagline 1..140 chars.
 * - Pure and deterministic: no randomness, no clock.
 */
import type { Section, TimelineEntry } from '../manifest';
import type { ExtractedSource, SourceKind } from '../source';
import { toWikiLanguage } from '../languages';
import { createIdAllocator, type IdAllocator } from './ids';
import { SECTION_TEMPLATES } from './templates';
import { sanitizeLine, sanitizeParagraph } from './text';

export interface PlannedDisc {
  title: string;
  tagline: string;
  sections: Section[];
}

const MAX_SECTIONS = 12;
const MIN_SECTIONS = 5;
const MAX_PARAGRAPHS = 8;
const MAX_FACTS = 4;

/** English source-kind labels, as used in English discs. */
export const KIND_LABELS: Record<SourceKind, string> = { ...SECTION_TEMPLATES.en.kindLabels };

/** Plate keys defined by Plate.tsx, three per source kind. */
const PLATES_BY_KIND: Record<SourceKind, readonly string[]> = {
  github: ['terminal', 'computer', 'disc'],
  webpage: ['browser', 'bbs', 'modem'],
  markdown: ['book', 'disc', 'phone'],
  topic: ['book', 'computer', 'browser'],
};

function firstSentence(text: string): string {
  const parts = text.split(/(?<=[.!?])\s+/);
  return sanitizeLine(parts[0] ?? '', 140);
}

function kindOf(source: ExtractedSource): SourceKind {
  const k = source.metadata?.kind;
  return k === 'github' || k === 'webpage' || k === 'markdown' || k === 'topic' ? k : 'topic';
}

function listOf(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

interface PlannedTitle {
  /** The title shown on the disc. */
  title: string;
  /** The text the section id is made from: the heading, or the English filler title. */
  idText: string;
}

function planTitles(headings: string[], pool: readonly string[]): PlannedTitle[] {
  const english = SECTION_TEMPLATES.en.pool;
  const seen = new Set<string>();
  const titles: PlannedTitle[] = [];
  for (const h of headings) {
    const t = sanitizeLine(h, 120);
    const key = t.toLowerCase();
    if (t === '' || seen.has(key) || titles.length >= MAX_SECTIONS) continue;
    seen.add(key);
    titles.push({ title: t, idText: t });
  }
  for (let i = 0; i < english.length && titles.length < MIN_SECTIONS; i++) {
    const idText = sanitizeLine(english[i]!, 120);
    const t = sanitizeLine(pool[i] ?? english[i]!, 120);
    // A filler title is skipped when a heading already has its English or translated name.
    const keys = [idText.toLowerCase(), t.toLowerCase()];
    if (t === '' || keys.some((k) => seen.has(k))) continue;
    for (const k of keys) seen.add(k);
    titles.push({ title: t, idText });
  }
  return titles;
}

export function planSections(
  source: ExtractedSource,
  discTitle?: string,
  ids: IdAllocator = createIdAllocator(),
  language?: string,
): PlannedDisc {
  const tpl = SECTION_TEMPLATES[toWikiLanguage(language)];
  const kind = kindOf(source);
  const kindLabel = tpl.kindLabels[kind];
  const meta = source.metadata;
  const sourceLabel = sanitizeLine(typeof meta?.source === 'string' ? meta.source : '', 300);
  const label = sourceLabel || tpl.unknownSource;

  const title =
    sanitizeLine(discTitle ?? '', 80) ||
    sanitizeLine(typeof source.title === 'string' ? source.title : '', 80) ||
    sanitizeLine(label === tpl.unknownSource ? '' : label, 80) ||
    tpl.untitledDisc;

  const planned = planTitles(listOf(source.headings), tpl.pool);
  const titles = planned.map((p) => p.title);
  const paragraphs = listOf(source.paragraphs)
    .map(sanitizeParagraph)
    .filter((p) => p !== '');
  const n = titles.length;
  const total = paragraphs.length;

  const sections: Section[] = planned.map(({ title: sectionTitle, idText }, i) => {
    const start = Math.floor((i * total) / n);
    const end = Math.floor(((i + 1) * total) / n);
    const cap = i === 0 ? MAX_PARAGRAPHS - 1 : MAX_PARAGRAPHS;
    const own = paragraphs.slice(start, end).slice(0, cap);

    const facts: string[] = [];
    const addFact = (f: string): void => {
      const t = sanitizeLine(f, 140);
      if (t !== '' && !facts.includes(t) && facts.length < MAX_FACTS) facts.push(t);
    };
    if (i === 0) {
      for (const f of listOf(meta?.facts)) addFact(f);
      const langs = listOf(meta?.languages).map((l) => sanitizeLine(l, 40)).filter((l) => l !== '');
      if (langs.length > 0) addFact(tpl.languages(langs.join(tpl.listSeparator)));
      const author = sanitizeLine(typeof meta?.author === 'string' ? meta.author : '', 80);
      if (author !== '') addFact(tpl.author(author));
    }
    for (const p of own.slice(0, 3)) addFact(firstSentence(p));
    if (facts.length === 0) addFact(tpl.articleOf(i + 1, n, title));

    const paras = own.slice();
    if (paras.length === 0) {
      paras.push(sanitizeParagraph(tpl.intro(sectionTitle, title, kindLabel)));
    }
    if (i === 0) paras.push(sanitizeParagraph(tpl.attribution(kindLabel, label)));

    const timeline: TimelineEntry[] = [
      { when: tpl.part(i + 1, n), event: sanitizeLine(tpl.inDisc(sectionTitle, title), 200) },
    ];
    if (i > 0) {
      timeline.push({ when: tpl.before, event: sanitizeLine(tpl.previous(titles[i - 1]!), 200) });
    }
    if (i < n - 1) {
      timeline.push({ when: tpl.after, event: sanitizeLine(tpl.next(titles[i + 1]!), 200) });
    }

    const plates = PLATES_BY_KIND[kind];
    return {
      section_id: ids.section(idText),
      title: sectionTitle,
      paragraphs: paras,
      facts,
      timeline,
      plate: plates[i % plates.length]!,
    };
  });

  const description = sanitizeLine(typeof meta?.description === 'string' ? meta.description : '', 140);
  const tagline =
    description ||
    (paragraphs[0] ? firstSentence(paragraphs[0]) : '') ||
    sanitizeLine(tpl.tagline(kindLabel, label), 140) ||
    tpl.taglineFallback;

  return { title, tagline, sections };
}
