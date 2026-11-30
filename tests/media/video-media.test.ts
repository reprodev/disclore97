import { describe, expect, it } from 'vitest';
import { castlesDisc } from '../../src/discs/castles';
import { loadDisc } from '../../src/discs/loader';
import { compileDisc } from '../../src/model/compiler';
import type { ExtractedSource } from '../../src/model/compiler';
import type { DiscManifest, MediaItem } from '../../src/model/manifest';
import { isVideo, MAX_VIDEOS, pickMedia, safeImageUrl, safeVideoUrl, stillOf } from '../../src/model/media';
import { buildTour } from '../../src/model/tour';

const at = (host: string, path: string) => ['https:', '', host, path].join('/');
const CLIP = at('upload.wikimedia.org', 'wikipedia/commons/a/ab/Lens.webm');
const MP4 = at('media.example.org', 'clips/tour.mp4');
const POSTER = at('upload.wikimedia.org', 'thumb/a/ab/Lens.webm/320px--Lens.webm.jpg');

describe('safeVideoUrl', () => {
  it('accepts public https WebM and MP4 clips', () => {
    expect(safeVideoUrl(CLIP)).toBe(CLIP);
    expect(safeVideoUrl(MP4)).toBe(MP4);
    expect(safeVideoUrl(at('media.example.org', 'Clip.WEBM?x=1'))).not.toBeNull();
  });

  it('rejects Ogg video, other formats, and pictures', () => {
    for (const path of ['clip.ogv', 'clip.ogg', 'clip.mov', 'clip.mkv', 'clip.webm.jpg', 'picture.png', 'clip']) {
      expect(safeVideoUrl(at('media.example.org', path)), path).toBeNull();
    }
  });

  it('keeps every picture protection: scheme, credentials, ports, private hosts, whitespace', () => {
    for (const bad of [
      'http://media.example.org/clip.webm',
      'javascript:alert(1)//clip.webm',
      'data:video/webm;base64,AAAA',
      'blob:https://media.example.org/clip.webm',
      'https://user:pw@media.example.org/clip.webm',
      'https://media.example.org:8080/clip.webm',
      'https://localhost/clip.webm',
      'https://127.0.0.1/clip.webm',
      'https://192.168.1.10/clip.mp4',
      'https://10.0.0.1/clip.mp4',
      'https://media.example.org/a clip.webm',
      '',
      42,
    ]) {
      expect(safeVideoUrl(bad), String(bad)).toBeNull();
    }
  });

  it('a picture or a poster may never be a video file', () => {
    expect(safeImageUrl(POSTER)).toBe(POSTER);
    for (const path of ['clip.webm', 'clip.mp4', 'clip.ogv']) expect(safeImageUrl(at('media.example.org', path)), path).toBeNull();
  });
});

describe('pickMedia with clips', () => {
  it('keeps a clip with its poster, and a picture with exactly its two old fields', () => {
    const out = pickMedia(
      [
        { url: POSTER, caption: 'A picture' },
        { url: CLIP, caption: 'A clip', kind: 'video', poster: POSTER },
      ],
      (c) => c,
    );
    expect(out).toEqual([
      { url: POSTER, caption: 'A picture' },
      { url: CLIP, caption: 'A clip', kind: 'video', poster: POSTER },
    ]);
  });

  it('drops an unsafe poster but keeps the clip, and drops unsafe or Ogg clips', () => {
    const out = pickMedia(
      [
        { url: CLIP, caption: 'Clip', kind: 'video', poster: 'http://media.example.org/p.jpg' },
        { url: at('media.example.org', 'old.ogv'), caption: 'Ogg', kind: 'video' },
        { url: 'http://media.example.org/x.webm', caption: 'Plain http', kind: 'video' },
        { url: MP4, caption: 'Picture that is a video', kind: 'image' },
      ],
      (c) => c,
    );
    expect(out).toEqual([{ url: CLIP, caption: 'Clip', kind: 'video' }]);
  });

  it('keeps at most MAX_VIDEOS clips', () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ url: at('media.example.org', `c${i}.webm`), caption: `C${i}`, kind: 'video' }));
    expect(pickMedia(many, (c) => c).filter(isVideo)).toHaveLength(MAX_VIDEOS);
  });

  it('stillOf gives a picture, a clip\u2019s poster, or nothing: never the video address', () => {
    expect(stillOf({ url: POSTER, caption: 'p' })).toBe(POSTER);
    expect(stillOf({ url: CLIP, caption: 'c', kind: 'video', poster: POSTER })).toBe(POSTER);
    expect(stillOf({ url: CLIP, caption: 'c', kind: 'video' })).toBeNull();
  });
});

describe('validateManifest with clips', () => {
  const withMedia = (media: MediaItem[]): DiscManifest => ({ ...castlesDisc, media });

  it('accepts a disc with a WebM clip and an MP4 clip', () => {
    expect(loadDisc(withMedia([{ url: CLIP, caption: 'Clip', kind: 'video', poster: POSTER }, { url: MP4, caption: 'Tour', kind: 'video' }]), false).ok).toBe(true);
  });

  it('rejects an Ogg clip, a video posing as a picture, a poster on a picture, an unsafe poster, an unknown kind, and too many clips', () => {
    const bad: unknown[] = [
      [{ url: at('media.example.org', 'old.ogv'), caption: 'Ogg', kind: 'video' }],
      [{ url: MP4, caption: 'Not a picture' }],
      [{ url: POSTER, caption: 'Picture', poster: POSTER }],
      [{ url: CLIP, caption: 'Clip', kind: 'video', poster: 'javascript:alert(1)' }],
      [{ url: CLIP, caption: 'Clip', kind: 'movie' }],
      Array.from({ length: MAX_VIDEOS + 1 }, (_, i) => ({ url: at('media.example.org', `c${i}.webm`), caption: `C${i}`, kind: 'video' })),
    ];
    for (const media of bad) {
      expect(loadDisc({ ...castlesDisc, media }, false).ok, JSON.stringify(media).slice(0, 80)).toBe(false);
    }
  });
});

describe('compiling with clips', () => {
  const source: ExtractedSource = {
    title: 'Lighthouses',
    headings: ['Lenses', 'Keepers'],
    paragraphs: ['A Fresnel lens bends light with rings of prisms.', 'Keepers wound the clockwork every night.'],
    metadata: { kind: 'topic', source: 'Topic: Lighthouses' },
  };

  it('carries the clip and its poster through, and names an untitled clip as a video', () => {
    const disc = compileDisc({ ...source, media: [{ url: POSTER, caption: 'Lens' }, { url: CLIP, caption: '', kind: 'video', poster: POSTER }] });
    expect(disc.media).toEqual([
      { url: POSTER, caption: 'Lens' },
      { url: CLIP, caption: 'Lighthouses, video 2', kind: 'video', poster: POSTER },
    ]);
    expect(loadDisc(disc, false).ok).toBe(true);
  });

  it('clips never change the seed: the disc is the same apart from its media', () => {
    const plain = compileDisc(source);
    const { media, ...rest } = compileDisc({ ...source, media: [{ url: CLIP, caption: 'Clip', kind: 'video' }] });
    expect(media).toHaveLength(1);
    expect(rest).toEqual(plain);
  });

  it('a tour card shows a clip\u2019s poster, and skips a clip with none', () => {
    const disc = compileDisc({ ...source, media: [{ url: CLIP, caption: 'Clip', kind: 'video', poster: POSTER }, { url: MP4, caption: 'No poster', kind: 'video' }] });
    const stills = buildTour(disc).map((s) => s.media?.url);
    expect(stills.every((u) => u === POSTER)).toBe(true);
    expect(stills).not.toContain(CLIP);
    expect(stills).not.toContain(MP4);
  });
});
