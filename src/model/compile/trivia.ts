import type { Section, TriviaQuestion } from '../manifest';
import { createIdAllocator, type IdAllocator } from './ids';
import { COMPILE_TEMPLATES } from './templates';
import { truncate } from './text';
import { toWikiLanguage } from '../languages';

/** Longest prompt. The longest template wrapper is about 55 units, so a full snippet always fits. */
export const PROMPT_MAX = 280;
export const OPTION_MAX = 120;
/** Longest passage quoted in a "which article contains this passage" prompt. */
export const SNIPPET_MAX = 220;
const MIN_SENTENCE = 20;

/** Fixed pool of original false statements used to fill out an option list (English; see templates.ts). */
export const GENERIC_DISTRACTORS: readonly string[] = COMPILE_TEMPLATES.en.distractors;

function norm(s: string): string {
  return s.trim().toLowerCase();
}

/**
 * Splits text into sentences. Latin, Arabic (؟) and Devanagari (।) stops need a following space;
 * CJK full-width stops (。！？) end a sentence on their own, since those scripts use no spaces.
 */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?\u061F\u0964])\s+|(?<=[\u3002\uFF01\uFF1F])\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function sectionSentences(section: Section): string[] {
  return section.paragraphs.flatMap(sentences);
}

function pickCorrectSentence(section: Section, untitled: string): string {
  const first = section.paragraphs.slice(0, 3).flatMap(sentences);
  // Prefer the longest whole sentence that fits an option; cut one only when none fits.
  let best = '';
  let bestAny = '';
  for (const s of first) {
    if (s.length < MIN_SENTENCE) continue;
    if (s.length <= OPTION_MAX && s.length > best.length) best = s;
    if (s.length > bestAny.length) bestAny = s;
  }
  if (!best) best = bestAny || (section.paragraphs[0] ?? section.title);
  const out = truncate(best.trim(), OPTION_MAX);
  return out || truncate(section.title, OPTION_MAX) || untitled;
}

/** CJK ideographs, kana, Hangul and full-width forms: each is about two Latin letters wide. */
const WIDE = /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]/;

/** Rough on-screen width in Latin letters: wide characters count 2, everything else 1. */
export function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) w += WIDE.test(ch) ? 2 : ch.length;
  return w;
}

/** The UTF-16 length `truncate` should use so the result (with its `…`) stays within `budget` width. */
function unitsForWidth(s: string, budget: number): number {
  let w = 1;
  let units = 0;
  for (const ch of s) {
    const cw = WIDE.test(ch) ? 2 : ch.length;
    if (w + cw > budget) break;
    w += cw;
    units += ch.length;
  }
  return units + 1;
}

/**
 * The passage quoted in a passage question: the first whole sentence of the section of at least
 * MIN_SENTENCE units that fits SNIPPET_MAX, then the first shorter one that fits. Width is
 * measured with `textWidth`, so a Japanese passage gets about 110 characters, the same room on the
 * card as 220 Latin letters. Only when every sentence is too wide is the opening paragraph cut
 * with `truncate`. Falls back to the title.
 */
export function pickPassage(section: Section): string {
  const fits = sectionSentences(section).filter((s) => textWidth(s) <= SNIPPET_MAX);
  const whole = fits.find((s) => s.length >= MIN_SENTENCE) ?? fits[0];
  if (whole) return whole;
  const first = (section.paragraphs[0] ?? '').trim();
  return truncate(first, unitsForWidth(first, SNIPPET_MAX)) || truncate(section.title, SNIPPET_MAX);
}

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Builds `min(max(N, 5), 10)` questions. Question `q` cites `sections[q % N]`.
 * Every question has `count = 3 + seed % 2` distinct options, and the correct
 * option sits at `(offset + q) % count`. `language` picks the wording (see templates.ts); every
 * language draws the same random numbers, so only the words differ.
 */
export function buildTrivia(
  sections: readonly Section[],
  seed: number,
  rand: () => number,
  ids: IdAllocator = createIdAllocator(),
  language?: string,
): TriviaQuestion[] {
  const tpl = COMPILE_TEMPLATES[toWikiLanguage(language)];
  const pool = tpl.distractors;
  const n = sections.length;
  if (n === 0) return [];
  const s32 = seed >>> 0;
  const total = Math.min(Math.max(n, 5), 10);
  const count = 3 + (s32 % 2);
  const offset = (s32 >>> 3) % count;
  const questions: TriviaQuestion[] = [];

  for (let q = 0; q < total; q++) {
    const cited = sections[q % n];
    const statementForm = q % 2 === 0;
    let prompt: string;
    let correct: string;
    let candidates: string[];
    const banned = new Set<string>();

    if (statementForm) {
      prompt = tpl.statementPrompt(truncate(cited.title, 80));
      correct = pickCorrectSentence(cited, tpl.untitled);
      for (const s of sectionSentences(cited)) {
        banned.add(norm(s));
        banned.add(norm(truncate(s, OPTION_MAX)));
      }
      candidates = [];
      for (let i = 0; i < n; i++) {
        if (i === q % n) continue;
        for (const s of sectionSentences(sections[i])) candidates.push(truncate(s, OPTION_MAX));
      }
    } else {
      prompt = tpl.passagePrompt(pickPassage(cited));
      correct = truncate(cited.title, OPTION_MAX) || tpl.untitled;
      candidates = [];
      for (let i = 0; i < n; i++) {
        if (i === q % n) continue;
        candidates.push(truncate(sections[i].title, OPTION_MAX));
      }
    }
    prompt = truncate(prompt, PROMPT_MAX);

    const chosen = new Set<string>([norm(correct)]);
    const distractors: string[] = [];
    const want = count - 1;
    const tryAdd = (text: string, checkBanned: boolean): void => {
      if (distractors.length >= want) return;
      const t = text.trim();
      const key = norm(t);
      if (!t || chosen.has(key) || (checkBanned && banned.has(key))) return;
      chosen.add(key);
      distractors.push(t);
    };

    // Same shuffle (and random draws) as before; whole options are tried before cut ones (ending in …).
    const shuffled = shuffle(candidates, rand);
    for (const c of shuffled) if (!c.endsWith('\u2026')) tryAdd(c, true);
    for (const c of shuffled) if (c.endsWith('\u2026')) tryAdd(c, true);
    if (distractors.length < want) {
      const start = Math.floor(rand() * pool.length);
      for (let k = 0; k < pool.length; k++) {
        tryAdd(pool[(start + k) % pool.length], false);
      }
    }

    const options = shuffle(distractors, rand);
    const correctIndex = (offset + q) % count;
    options.splice(correctIndex, 0, correct);

    questions.push({
      question_id: ids.trivia(),
      prompt,
      options,
      correct_index: correctIndex,
      section_id: cited.section_id,
    });
  }
  return questions;
}
