import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { burn } from '../../src/adapters/burn';
import type { FetchLike } from '../../src/adapters/types';
import { roomVariant } from '../../src/components/DungeonViewport';
import { COMPILE_TEMPLATES } from '../../src/model/compile/templates';
import { GENERIC_DISTRACTORS } from '../../src/model/compile/trivia';
import { compileDisc } from '../../src/model/compiler';
import type { ExtractedSource, SourceKind } from '../../src/model/compiler';
import { WIKI_LANGUAGES } from '../../src/model/languages';
import type { DiscManifest } from '../../src/model/manifest';
import { validateManifest } from '../../src/model/validate';

const source = (kind: SourceKind = 'topic'): ExtractedSource => ({
  title: 'Leuchtturm',
  headings: ['Geschichte', 'Optik', 'Wärter'],
  paragraphs: [
    'Ein Leuchtturm ist ein Turm mit einer starken Lichtquelle, der Schiffen nachts den Weg weist.',
    'Die Fresnel-Linse von 1822 machte das Licht weithin sichtbar und sparte Brennstoff.',
    'Wärter pflegten die Lampen durch lange Winternächte und zogen das Uhrwerk auf.',
    'Viele Leuchttürme sind heute automatisiert und manche sind Museen.',
  ],
  metadata: { kind, source: kind === 'github' ? 'https://github.com/octo/leuchtturm' : 'Topic: Leuchtturm' },
});

/**
 * Drops a `label` field: filler section titles are translated, so diagram labels are wording too.
 * The translated titles themselves are checked in localized-sections.test.ts.
 */
function withoutLabel<T extends object>(o: T): Omit<T, 'label'> {
  const { label: _label, ...rest } = o as T & { label?: unknown };
  return rest;
}

/** Everything about a disc except its wording: ids, links, answer positions, and pin geometry. */
function structure(m: DiscManifest) {
  return {
    disc_id: m.disc_id,
    sections: m.sections.map((s) => s.section_id),
    trivia: m.trivia.map((q) => [q.question_id, q.section_id, q.correct_index, q.options.length]),
    rooms: m.dungeons[0]!.rooms.map((r) => [r.room_id, r.exits.map((e) => e.to)]),
    shapes: m.diagrams[0]!.shapes.map(withoutLabel),
    hotspots: m.diagrams[0]!.hotspots.map(withoutLabel),
  };
}

describe('compiler templates by disc language', () => {
  const en = compileDisc(source());

  it('English is exactly as before, with or without the option, and carries no language field', () => {
    expect(compileDisc(source(), { language: 'en' })).toEqual(en);
    expect(compileDisc(source(), { language: 'klingon' })).toEqual(en);
    expect('language' in en).toBe(false);
    expect(en.dungeons[0]!.title).toBe('Keep of Leuchtturm');
    expect(en.diagrams[0]!.title).toBe('Concept Chart of Leuchtturm');
    expect(en.trivia[0]!.prompt).toMatch(/^Which statement appears in the article ".+"\?$/);
    expect(en.trivia[1]!.prompt).toMatch(/^Which article contains this passage: ".+"\?$/);
    expect(GENERIC_DISTRACTORS).toEqual(COMPILE_TEMPLATES.en.distractors);
  });

  it.each([
    ['de', /^Welche Aussage steht im Artikel „.+“\?$/, /^Welcher Artikel enthält diese Stelle: „.+“\?$/, 'Festung: Leuchtturm', 'Begriffskarte: Leuchtturm', 'Thronsaal: Leuchtturm'],
    ['fr', /^Quelle affirmation figure dans l’article « .+ » \?$/, /^Quel article contient ce passage : « .+ » \?$/, 'Donjon de Leuchtturm', 'Carte conceptuelle de Leuchtturm', 'Salle du trône : Leuchtturm'],
    ['ja', /^記事「.+」に書かれている内容はどれですか？$/, /^次の一節を含む記事はどれですか：「.+」$/, 'Leuchtturmの城塞', 'Leuchtturmの概念図', '玉座の間：Leuchtturm'],
  ])('a %s disc gets %s-language trivia, dungeon, and diagram wording', (lang, statement, passage, keep, chart, throne) => {
    const m = compileDisc(source(), { language: lang });
    expect(m.language).toBe(lang);
    expect(m.trivia[0]!.prompt).toMatch(statement);
    expect(m.trivia[1]!.prompt).toMatch(passage);
    expect(m.dungeons[0]!.title).toBe(keep);
    expect(m.diagrams[0]!.title).toBe(chart);
    expect(m.dungeons[0]!.rooms.find((r) => r.room_id === 'throne_room')!.name).toBe(throne);
    const descriptions = m.dungeons[0]!.rooms.map((r) => r.description);
    for (const d of descriptions) expect(COMPILE_TEMPLATES.en.roomDescriptions.some((f) => d === f(''))).toBe(false);
    expect(descriptions.join(' ')).not.toMatch(/Torches light|Dusty shelves|Your footsteps/);
    expect(validateManifest(m).ok).toBe(true);
  });

  it('every language compiles the same disc structure, only the words change', () => {
    for (const lang of WIKI_LANGUAGES) {
      for (const kind of ['topic', 'github', 'webpage', 'markdown'] as const) {
        const a = compileDisc(source(kind));
        const b = compileDisc(source(kind), { language: lang });
        expect(structure(b), `${lang}/${kind}`).toEqual(structure(a));
        expect(validateManifest(b).ok, `${lang}/${kind}`).toBe(true);
      }
    }
  });

  it('uses the localized diagram title for each scene', () => {
    expect(compileDisc(source('github'), { language: 'es' }).diagrams[0]!.title).toBe('Plano de arquitectura de Leuchtturm');
    expect(compileDisc(source('github')).diagrams[0]!.title).toBe('Architecture Blueprint of Leuchtturm');
  });

  it('every language has eight distractors and six room descriptions, and no English left in them', () => {
    for (const lang of WIKI_LANGUAGES) {
      const t = COMPILE_TEMPLATES[lang];
      expect(t.distractors, lang).toHaveLength(8);
      expect(t.roomDescriptions, lang).toHaveLength(6);
      expect(new Set(t.distractors).size, lang).toBe(8);
      for (const f of t.roomDescriptions) expect(f('ZZZ'), lang).toContain('ZZZ');
      for (const k of ['entrance', 'throne', 'hall', 'keep', 'statementPrompt', 'passagePrompt'] as const) expect(t[k]('ZZZ'), `${lang}.${k}`).toContain('ZZZ');
      for (const k of ['github', 'webpage', 'markdown', 'topic'] as const) expect(t.diagram[k]('ZZZ'), `${lang}.${k}`).toContain('ZZZ');
      if (lang !== 'en') {
        expect(t.distractors.filter((d) => COMPILE_TEMPLATES.en.distractors.includes(d)), lang).toEqual([]);
        expect(t.keep('X'), lang).not.toBe('Keep of X');
      }
      for (const s of [...t.distractors, t.untitled, t.statementPrompt('x'), t.passagePrompt('x')]) expect(s, lang).not.toMatch(/[<>]/);
    }
  });

  it('translated room names never trip the English scene keywords, so rooms keep their varied scenes', () => {
    for (const lang of WIKI_LANGUAGES.filter((l) => l !== 'en')) {
      const t = COMPILE_TEMPLATES[lang];
      // A neutral title, so only the template's own words could match a keyword.
      const hall = roomVariant({ room_id: 'hall-3', name: t.hall('Zq') });
      const bare = roomVariant({ room_id: 'hall-3', name: 'Zq' });
      expect(hall, lang).toBe(bare);
      expect(roomVariant({ room_id: 'entrance', name: t.entrance('Zq') }), lang).toBe('gate');
      expect(roomVariant({ room_id: 'throne_room', name: t.throne('Zq') }), lang).toBe('hall');
    }
  });

  it('a non-English burn compiles in that language end to end', async () => {
    const offline: FetchLike = () => Promise.reject(new TypeError('offline'));
    const r = await burn('Phare', { fetch: offline, language: 'fr' });
    if (!r.ok) throw new Error('burn failed');
    expect(r.manifest.language).toBe('fr');
    expect(r.manifest.dungeons[0]!.title).toBe('Donjon de Phare');
    expect(r.manifest.trivia[0]!.prompt).toMatch(/^Quelle affirmation figure dans l’article/);
  });

  it('the template module stays pure: type-only imports, no DOM, clock, or randomness', () => {
    const src = readFileSync(resolve(__dirname, '../../src/model/compile/templates.ts'), 'utf8');
    for (const line of src.match(/^import .*$/gm) ?? []) expect(line).toMatch(/^import type /);
    for (const bad of ['document.', 'window.', 'fetch(', 'Math.random', 'Date.now', 'new Date', 'localStorage']) expect(src).not.toContain(bad);
  });
});
