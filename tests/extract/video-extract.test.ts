// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { handleExtract } from '../../src/extract/handler';
import { extractVideos } from '../../src/extract/htmlExtract';
import { handleTopic } from '../../src/extract/topicHandler';

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;
const at = (host: string, path: string) => ['https:', '', host, path].join('/');
const BASE = at('example.com', 'lighthouses/index.html');

describe('extractVideos', () => {
  it('finds <video src>, <source> clips, and og:video, with posters, in page order', () => {
    const html = `
      <meta property="og:image" content="/img/card.jpg">
      <meta property="og:video" content="/media/intro.mp4">
      <video src="/media/lens.webm" poster="/img/lens.jpg" title="The Fresnel lens"></video>
      <video poster="https://cdn.example.com/still.jpg" aria-label="Keepers at work">
        <source src="/media/keepers.ogv" type="video/ogg">
        <source src="/media/keepers.webm" type="video/webm">
      </video>`;
    expect(extractVideos(html, BASE)).toEqual([
      { url: at('example.com', 'media/intro.mp4'), caption: 'intro', kind: 'video', poster: at('example.com', 'img/card.jpg') },
      { url: at('example.com', 'media/lens.webm'), caption: 'The Fresnel lens', kind: 'video', poster: at('example.com', 'img/lens.jpg') },
      { url: at('example.com', 'media/keepers.webm'), caption: 'Keepers at work', kind: 'video', poster: at('cdn.example.com', 'still.jpg') },
    ]);
  });

  it('skips Ogg, unsafe, private, data, and duplicate clips, and stops at three', () => {
    const html = [
      '<video src="/a.ogv"></video>',
      '<video src="http://insecure.example.com/b.webm"></video>',
      '<video src="https://192.168.0.5/c.webm"></video>',
      '<video src="data:video/webm;base64,AAAA"></video>',
      '<video src="/d.webm"></video>',
      '<video src="/d.webm"></video>',
      '<video src="/e.mp4"></video>',
      '<video src="/f.webm"></video>',
      '<video src="/g.webm"></video>',
    ].join('');
    const urls = extractVideos(html, BASE).map((v) => v.url);
    expect(urls).toEqual([at('example.com', 'd.webm'), at('example.com', 'e.mp4'), at('example.com', 'f.webm')]);
  });

  it('drops an unsafe poster but keeps the clip, and never throws', () => {
    const [v] = extractVideos('<video src="/clip.webm" poster="javascript:alert(1)"></video>', BASE);
    expect(v).toEqual({ url: at('example.com', 'clip.webm'), caption: 'clip', kind: 'video' });
    expect(extractVideos('<video src="/clip.webm">', 'not a url')).toEqual([]);
    expect(() => extractVideos(undefined as unknown as string, BASE)).not.toThrow();
  });
});

describe('/api/extract with clips', () => {
  it('returns the clips after the pictures, without the pictures crowding them out', async () => {
    const imgs = Array.from({ length: 10 }, (_, i) => `<img src="/p${i}.jpg" width="400" height="300" alt="Picture ${i}">`).join('');
    const html = `<html><head><title>Lights</title></head><body><h1>Lights</h1><p>A long enough paragraph about lighthouses and their lenses.</p>${imgs}<video src="/clip.webm" poster="/clip.jpg"></video></body></html>`;
    const fetch = vi.fn<Fetch>(async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html' } }));
    const res = await handleExtract(new Request(`https://app.test/api/extract?url=${encodeURIComponent(BASE)}`), { fetch });
    const body = (await res.json()) as { media: { url: string; kind?: string }[] };
    expect(body.media).toHaveLength(8);
    expect(body.media[body.media.length - 1]).toMatchObject({ url: at('example.com', 'clip.webm'), kind: 'video' });
    expect(body.media.slice(0, 7).every((m) => m.kind === undefined)).toBe(true);
  });
});

describe('/api/topic with clips', () => {
  const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  const file = (n: string) => at('upload.wikimedia.org', n);
  const EXTRACT = 'A lighthouse is a tower that guides ships at night with a bright lamp.\nIts lens is a Fresnel lens made of rings of glass prisms that bend the light.';

  it('keeps WebM and MP4 clips from Commons, with the still frame as the poster, and skips Ogg', async () => {
    const pages = [
      { title: 'File:Lens.jpg', imageinfo: [{ mime: 'image/jpeg', width: 800, height: 600, thumburl: file('thumb/Lens.jpg'), url: file('Lens.jpg') }] },
      { title: 'File:Beam.webm', imageinfo: [{ mime: 'video/webm', width: 640, height: 360, thumburl: file('thumb/Beam.webm.jpg'), url: file('Beam.webm') }] },
      { title: 'File:Keeper.mp4', imageinfo: [{ mime: 'video/mp4', width: 640, height: 360, url: file('Keeper.mp4') }] },
      { title: 'File:Old reel.ogv', imageinfo: [{ mime: 'video/ogg', width: 640, height: 360, thumburl: file('thumb/Old.ogv.jpg'), url: file('Old.ogv') }] },
    ];
    const fetch = vi.fn<Fetch>(async (input) => {
      const u = new URL(input);
      if (u.searchParams.get('generator') === 'search') return reply({ query: { pages: [{ pageid: 1, title: 'Lighthouse', extract: EXTRACT }] } });
      return reply({ query: { pages } });
    });
    const res = await handleTopic(new Request('https://disclore.test/api/topic?q=Lighthouse'), { fetch });
    const body = (await res.json()) as { media: unknown[] };
    expect(body.media).toEqual([
      { url: file('thumb/Lens.jpg'), caption: 'Lens' },
      { url: file('Beam.webm'), caption: 'Beam', kind: 'video', poster: file('thumb/Beam.webm.jpg') },
      { url: file('Keeper.mp4'), caption: 'Keeper', kind: 'video' },
    ]);
  });
});
