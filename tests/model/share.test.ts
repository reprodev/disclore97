import { describe, expect, it } from 'vitest';
import { castlesDisc } from '../../src/discs/castles';
import { parseDeepLink, topicQuery } from '../../src/model/deepLink';
import type { DiscManifest } from '../../src/model/manifest';
import { canonicalShareQuery, canonicalShareUrl, challengeShareUrl, socialShareLinks } from '../../src/model/share';

const PAGE = 'https://example.test/app/?disc=old#frag';
const section = castlesDisc.sections[1]!;
const topicDisc: DiscManifest = { ...castlesDisc, disc_id: 'topic-lighthouse-ab12', title: 'Lighthouse' };

describe('canonical share links', () => {
  it('a built-in disc reopens the same page and article', () => {
    expect(canonicalShareQuery(castlesDisc, { kind: 'section', section_id: section.section_id }, true)).toBe(`?disc=castles&section=${section.section_id}`);
    expect(canonicalShareUrl(PAGE, castlesDisc, null, true)).toBe('https://example.test/app/?disc=castles');
  });

  it('a Wikipedia disc becomes a topic link, in its own language', () => {
    expect(canonicalShareQuery(topicDisc, null, false)).toBe('?topic=Lighthouse');
    expect(canonicalShareQuery({ ...topicDisc, title: '灯台', language: 'ja' }, null, false)).toBe(`?topic=${encodeURIComponent('灯台')}&lang=ja`);
  });

  it('an offline outline of a topic shares the topic it stands in for; other outlines share Home', () => {
    const outline = { ...castlesDisc, disc_id: 'topic-x', outline: { kind: 'topic' as const, input: 'Bioluminescence' } };
    expect(canonicalShareQuery(outline, null, false)).toBe('?topic=Bioluminescence');
    expect(canonicalShareQuery({ ...outline, outline: { kind: 'github' as const, input: 'https://github.com/o/r' } }, null, false)).toBe('');
  });

  it('a GitHub, web page, Markdown, or mounted disc lives only here, so it shares the home page', () => {
    for (const id of ['github-o-r', 'webpage-example', 'markdown-notes', 'my-image']) {
      expect(canonicalShareUrl(PAGE, { ...castlesDisc, disc_id: id }, null, false), id).toBe('https://example.test/app/');
    }
  });

  it('the Daily Challenge link drops the old query', () => {
    expect(challengeShareUrl(PAGE, 'castles')).toBe('https://example.test/app/?disc=castles&view=keepmaze&daily=1');
  });
});

describe('topic links with a language', () => {
  it('adds lang only for a non-English Wikipedia, and parses it back', () => {
    expect(topicQuery('Lighthouse')).toBe('?topic=Lighthouse');
    expect(topicQuery('Lighthouse', 'en')).toBe('?topic=Lighthouse');
    expect(parseDeepLink(topicQuery('Phare', 'fr'))).toEqual({ topic: 'Phare', lang: 'fr' });
  });

  it('ignores an unknown lang, and lang without a topic', () => {
    expect(parseDeepLink('?topic=Phare&lang=xx')).toEqual({ topic: 'Phare' });
    expect(parseDeepLink('?topic=Phare&lang=FR')).toEqual({ topic: 'Phare', lang: 'fr' });
    expect(parseDeepLink('?lang=fr')).toEqual({});
  });
});

describe('socialShareLinks', () => {
  const url = 'https://example.test/?disc=castles';
  const text = "Exploring Castles & Keeps in DiscLore '97";
  const links = socialShareLinks(url, text);

  it('builds the X, LinkedIn, and Bluesky addresses on their fixed hosts', () => {
    expect(new URL(links.x).origin + new URL(links.x).pathname).toBe('https://twitter.com/intent/tweet');
    expect(new URL(links.linkedin).origin + new URL(links.linkedin).pathname).toBe('https://www.linkedin.com/sharing/share-offsite/');
    expect(new URL(links.bluesky).origin + new URL(links.bluesky).pathname).toBe('https://bsky.app/intent/compose');
  });

  it('carries only the text and the link, encoded, with nothing else', () => {
    const x = new URL(links.x).searchParams;
    expect([...x.keys()]).toEqual(['text', 'url']);
    expect(x.get('text')).toBe(text);
    expect(x.get('url')).toBe(url);
    expect([...new URL(links.linkedin).searchParams.entries()]).toEqual([['url', url]]);
    expect([...new URL(links.bluesky).searchParams.entries()]).toEqual([['text', `${text} ${url}`]]);
    expect(links.x).not.toContain("'");
    expect(links.x).toContain('%26');
  });
});
