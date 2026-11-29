/**
 * Language Starter Packs: the committed files pass the loadDisc gate, and the adapter mounts them.
 * build-packs.test.ts writes the files and catches drift from their source.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { fetchStarterPack, isPackLanguage, PACK_LANGUAGES, packPath } from '../../src/adapters/starterPacks';
import type { FetchLike } from '../../src/adapters/types';
import { prebakedDiscs } from '../../src/discs';
import { loadDisc } from '../../src/discs/loader';
import { LOCALES } from '../../src/i18n';
import { compileDisc } from '../../src/model/compiler';
import { packSource } from '../../src/packs/sources';

const file = (code: string) => resolve(__dirname, `../../public/packs/${code}.json`);
const compiled = (code: (typeof PACK_LANGUAGES)[number]) => compileDisc(packSource(code), { language: code });

/** A fetch that serves the committed pack files the way a static host does. */
const staticHost: FetchLike = async (input) => {
  const m = /^\/packs\/([a-z]{2})\.json$/.exec(input);
  if (!m) return new Response('<!doctype html><title>DiscLore</title>', { status: 200, headers: { 'content-type': 'text/html' } });
  try {
    return new Response(readFileSync(file(m[1]!), 'utf8'), { status: 200, headers: { 'content-type': 'application/json' } });
  } catch {
    return new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } });
  }
};

describe('Language Starter Packs on disk', () => {
  it('cover every shell language except English', () => {
    expect([...PACK_LANGUAGES].sort()).toEqual(LOCALES.filter((l) => l !== 'en').sort());
  });

  it.each(PACK_LANGUAGES.map((c) => [c]))('%s.json passes the loadDisc gate, is in its language, and stays small', (code) => {
    const text = readFileSync(file(code), 'utf8');
    expect(text.length).toBeLessThan(32 * 1024);
    const r = loadDisc(JSON.parse(text), false);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.manifest.language).toBe(code);
    expect(r.manifest.title).toBe(packSource(code).title);
    expect(r.manifest.sections.length).toBeGreaterThanOrEqual(2);
    expect(r.manifest.sections[0]!.title).toBe(packSource(code).headings[0]);
  });

  it.each(PACK_LANGUAGES.map((c) => [c]))('%s: every paragraph sits under its own heading, with no filler section', (code) => {
    const src = packSource(code);
    const disc = compiled(code);
    expect(disc.sections.map((s) => s.title)).toEqual(src.headings);
    src.paragraphs.forEach((p, i) => {
      expect(disc.sections[i]!.paragraphs, `${code} section ${i + 1}`).toContain(p);
      for (const [j, other] of disc.sections.entries()) if (j !== i) expect(other.paragraphs).not.toContain(p);
    });
  });

  it('every pack has its own disc id, and none is a built-in disc', () => {
    const ids = PACK_LANGUAGES.map((c) => compiled(c).disc_id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of prebakedDiscs) expect(ids).not.toContain(d.disc_id);
  });
});

describe('fetchStarterPack', () => {
  it.each(PACK_LANGUAGES.map((c) => [c]))('mounts %s from the static host', async (code) => {
    const r = await fetchStarterPack(code, { fetch: staticHost });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual(compiled(code));
  });

  it('asks this site only, with a relative path', async () => {
    const spy = vi.fn(staticHost);
    await fetchStarterPack('de', { fetch: spy });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]![0]).toBe('/packs/de.json');
    expect(packPath('ja')).toBe('/packs/ja.json');
  });

  it('refuses the single-page fallback, a 404, bad JSON, a disc that fails the gate, and the wrong language', async () => {
    const reply = (body: string, init: ResponseInit = {}) => async () => new Response(body, { status: 200, headers: { 'content-type': 'application/json' }, ...init });
    const html = await fetchStarterPack('fr', { fetch: async () => new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }) });
    expect(html.ok).toBe(false);
    expect((await fetchStarterPack('fr', { fetch: reply('{}', { status: 404 }) })).ok).toBe(false);
    const bad = await fetchStarterPack('fr', { fetch: reply('not json') });
    expect(bad.ok || bad.error.code).toBe('validation-failed');
    const unsafe = await fetchStarterPack('fr', { fetch: reply(JSON.stringify({ ...compiled('fr'), diagrams: [{ ...compiled('fr').diagrams[0]!, hotspots: [{ label: 'x', x: 500, y: 5, section_id: 'nope' }] }] })) });
    expect(unsafe.ok).toBe(false);
    const wrong = await fetchStarterPack('fr', { fetch: reply(JSON.stringify(compiled('de'))) });
    expect(wrong.ok).toBe(false);
  });

  it('never throws, offline or for an unknown code', async () => {
    await expect(fetchStarterPack('fr', { fetch: () => Promise.reject(new TypeError('offline')) })).resolves.toMatchObject({ ok: false, error: { code: 'network' } });
    expect(isPackLanguage('en')).toBe(false);
    expect(isPackLanguage('xx')).toBe(false);
    await expect(fetchStarterPack('xx' as never, { fetch: staticHost })).resolves.toMatchObject({ ok: false });
  });
});
