// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { handleExtract } from '../../src/extract/handler';
import { extractAudio } from '../../src/extract/htmlExtract';
import { handleTopic } from '../../src/extract/topicHandler';
import { MAX_AUDIO } from '../../src/model/media';

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;
const at = (host: string, path: string) => ['https:', '', host, path].join('/');
const BASE = at('example.com', 'lighthouses/index.html');

describe('extractAudio', () => {
  it('finds <audio src> and the best <source> of an <audio>, in page order, with captions', () => {
    const html = `
      <audio src="/sounds/foghorn.mp3" title="The foghorn"></audio>
      <audio controls aria-label="Gulls at the rock">
        <source src="/sounds/gulls.ogg" type="audio/ogg">
        <source src="/sounds/gulls.mp3" type="audio/mpeg">
      </audio>`;
    expect(extractAudio(html, BASE)).toEqual([
      { url: at('example.com', 'sounds/foghorn.mp3'), caption: 'The foghorn', kind: 'audio' },
      { url: at('example.com', 'sounds/gulls.mp3'), caption: 'Gulls at the rock', kind: 'audio' },
    ]);
  });
  it('gives one clip per <audio>: its own src wins over its sources', () => {
    const html = '<audio src="/a.wav"><source src="/a.mp3" type="audio/mpeg"></audio>';
    expect(extractAudio(html, BASE).map((a) => a.url)).toEqual([at('example.com', 'a.wav')]);
  });
  it('falls back to an Ogg source when there is nothing else, and names it from the file', () => {
    const html = '<audio><source src="/sounds/Bell_buoy.oga" type="audio/ogg"></audio>';
    expect(extractAudio(html, BASE)).toEqual([{ url: at('example.com', 'sounds/Bell_buoy.oga'), caption: 'Bell buoy', kind: 'audio' }]);
  });
  it('skips other types, unsafe, private, data, and duplicate sounds, loose <source> tags, and stops at MAX_AUDIO', () => {
    const html = [
      '<source src="/loose.mp3" type="audio/mpeg">',
      '<audio><source src="/a.flac" type="audio/flac"><source src="/a.m4a"></audio>',
      '<audio src="http://insecure.example.com/b.mp3"></audio>',
      '<audio src="https://192.168.0.5/c.mp3"></audio>',
      '<audio src="data:audio/mpeg;base64,AAAA"></audio>',
      '<audio src="/d.mp3"></audio>',
      '<audio src="/d.mp3"></audio>',
      '<audio src="/e.wav"></audio>',
      '<audio src="/f.mp3"></audio>',
    ].join('');
    const urls = extractAudio(html, BASE).map((a) => a.url);
    expect(MAX_AUDIO).toBe(2);
    expect(urls).toEqual([at('example.com', 'd.mp3'), at('example.com', 'e.wav')]);
  });
  it('keeps a clip from a page cut off inside an <audio>, and never throws', () => {
    expect(extractAudio('<audio><source src="/cut.mp3">', BASE).map((a) => a.url)).toEqual([at('example.com', 'cut.mp3')]);
    expect(extractAudio('<audio src="/a.mp3">', 'not a url')).toEqual([]);
    expect(() => extractAudio(undefined as unknown as string, BASE)).not.toThrow();
  });
  it('stays linear on a huge page of unclosed tags', () => {
    const html = '<audio '.repeat(20000);
    const t0 = Date.now();
    expect(extractAudio(html, BASE)).toEqual([]);
    expect(Date.now() - t0).toBeLessThan(2000);
  });
});

describe('/api/extract with sounds', () => {
  it('returns the sounds after the pictures and videos, without the pictures crowding them out', async () => {
    const imgs = Array.from({ length: 10 }, (_, i) => `<img src="/p${i}.jpg" width="400" height="300" alt="Picture ${i}">`).join('');
    const html = `<html><head><title>Lights</title></head><body><h1>Lights</h1><p>A long enough paragraph about lighthouses and their lenses.</p>${imgs}<video src="/clip.webm"></video><audio src="/horn.mp3"></audio></body></html>`;
    const fetch = vi.fn<Fetch>(async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html' } }));
    const res = await handleExtract(new Request(`https://app.test/api/extract?url=${encodeURIComponent(BASE)}`), { fetch });
    const body = (await res.json()) as { media: { url: string; kind?: string }[] };
    expect(body.media).toHaveLength(8);
    expect(body.media.slice(-2)).toEqual([
      { url: at('example.com', 'clip.webm'), caption: 'clip', kind: 'video' },
      { url: at('example.com', 'horn.mp3'), caption: 'horn', kind: 'audio' },
    ]);
    expect(body.media.slice(0, 6).every((m) => m.kind === undefined)).toBe(true);
  });
});

describe('/api/topic with sounds', () => {
  const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  const file = (n: string) => at('upload.wikimedia.org', n);
  const EXTRACT = 'A lighthouse is a tower that guides ships at night with a bright lamp.\nIts foghorn sounds in thick weather so ships keep clear of the rocks.';
  const topic = async (pages: unknown[]) => {
    const fetch = vi.fn<Fetch>(async (input) => {
      const u = new URL(input);
      if (u.searchParams.get('generator') === 'search') return reply({ query: { pages: [{ pageid: 1, title: 'Lighthouse', extract: EXTRACT }] } });
      return reply({ query: { pages } });
    });
    const res = await handleTopic(new Request('https://disclore.test/api/topic?q=Lighthouse'), { fetch });
    return ((await res.json()) as { media?: unknown[] }).media ?? [];
  };

  it('keeps Commons sounds, MP3 and WAV before Ogg, after the pictures and videos, at most MAX_AUDIO', async () => {
    const media = await topic([
      { title: 'File:Lens.jpg', imageinfo: [{ mime: 'image/jpeg', width: 800, height: 600, thumburl: file('thumb/Lens.jpg'), url: file('Lens.jpg') }] },
      { title: 'File:Gull call.ogg', imageinfo: [{ mime: 'application/ogg', url: file('Gull_call.ogg') }] },
      { title: 'File:Waves.oga', imageinfo: [{ mime: 'audio/ogg', url: file('Waves.oga') }] },
      { title: 'File:Foghorn.mp3', imageinfo: [{ mime: 'audio/mpeg', url: file('Foghorn.mp3') }] },
      { title: 'File:Bell.wav', imageinfo: [{ mime: 'audio/x-wav', url: file('Bell.wav') }] },
      { title: 'File:Beam.webm', imageinfo: [{ mime: 'video/webm', width: 640, height: 360, url: file('Beam.webm') }] },
    ]);
    expect(media).toEqual([
      { url: file('thumb/Lens.jpg'), caption: 'Lens' },
      { url: file('Beam.webm'), caption: 'Beam', kind: 'video' },
      { url: file('Foghorn.mp3'), caption: 'Foghorn', kind: 'audio' },
      { url: file('Bell.wav'), caption: 'Bell', kind: 'audio' },
    ]);
  });

  it('uses an Ogg sound when it is the only one, and never takes an Ogg video for a sound', async () => {
    const media = await topic([
      { title: 'File:Old reel.ogg', imageinfo: [{ mime: 'application/ogg', width: 640, height: 480, url: file('Old_reel.ogg') }] },
      { title: 'File:Theora.ogv', imageinfo: [{ mime: 'application/ogg', url: file('Theora.ogv') }] },
      { title: 'File:Gull call.ogg', imageinfo: [{ mime: 'application/ogg', url: file('Gull_call.ogg') }] },
      { title: 'File:Track.flac', imageinfo: [{ mime: 'audio/flac', url: file('Track.flac') }] },
    ]);
    expect(media).toEqual([{ url: file('Gull_call.ogg'), caption: 'Gull call', kind: 'audio' }]);
  });
});
