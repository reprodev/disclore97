import { describe, expect, it } from 'vitest';
import { castlesDisc } from '../../src/discs/castles';
import { loadDisc } from '../../src/discs/loader';
import { compileDisc } from '../../src/model/compiler';
import type { ExtractedSource } from '../../src/model/compiler';
import type { DiscManifest, MediaItem } from '../../src/model/manifest';
import { isAudio, MAX_AUDIO, MAX_MEDIA, pickMedia, safeAudioUrl, safeImageUrl, safeVideoUrl, stillOf } from '../../src/model/media';
import { buildTour } from '../../src/model/tour';

const at = (host: string, path: string) => ['https:', '', host, path].join('/');
const MP3 = at('upload.wikimedia.org', 'wikipedia/commons/a/ab/Foghorn.mp3');
const WAV = at('media.example.org', 'sounds/bell.wav');
const OGG = at('upload.wikimedia.org', 'wikipedia/commons/c/cd/Gull.ogg');
const OGA = at('media.example.org', 'sounds/waves.oga');
const PIC = at('upload.wikimedia.org', 'thumb/lens.jpg');

describe('safeAudioUrl', () => {
  it('accepts public https MP3, WAV, Ogg, and Oga files, in any letter case and with a query', () => {
    for (const url of [MP3, WAV, OGG, OGA, at('media.example.org', 'Horn.MP3?x=1')]) expect(safeAudioUrl(url), url).not.toBeNull();
  });
  it('rejects other formats, pictures, and videos', () => {
    for (const path of ['a.flac', 'a.m4a', 'a.opus', 'a.aac', 'a.mid', 'a.webm', 'a.mp4', 'a.jpg', 'a.mp3.jpg', 'a']) {
      expect(safeAudioUrl(at('media.example.org', path)), path).toBeNull();
    }
  });
  it('keeps every picture protection: scheme, credentials, ports, private hosts, whitespace', () => {
    for (const bad of [
      'http://media.example.org/a.mp3',
      'javascript:alert(1)//a.mp3',
      'data:audio/mpeg;base64,AAAA',
      'blob:https://media.example.org/a.mp3',
      'https://user:pw@media.example.org/a.mp3',
      'https://media.example.org:8443/a.mp3',
      'https://localhost/a.mp3',
      'https://127.0.0.1/a.wav',
      'https://192.168.1.10/a.ogg',
      'https://10.0.0.1/a.oga',
      'https://[::1]/a.mp3',
      'https://media.example.org/a b.mp3',
      '',
      7,
      null,
    ]) {
      expect(safeAudioUrl(bad), String(bad)).toBeNull();
    }
  });
  it('a picture, a poster, or a video may never be a sound file', () => {
    for (const url of [MP3, WAV, OGG, OGA]) {
      expect(safeImageUrl(url), url).toBeNull();
      expect(safeVideoUrl(url), url).toBeNull();
    }
    expect(safeImageUrl(PIC)).toBe(PIC);
  });
});

describe('pickMedia with sounds', () => {
  it('keeps a sound as { url, caption, kind: "audio" }, dropping any poster', () => {
    const out = pickMedia([{ url: MP3, caption: 'Foghorn', kind: 'audio', poster: PIC }], (c) => c);
    expect(out).toEqual([{ url: MP3, caption: 'Foghorn', kind: 'audio' }]);
  });
  it('drops unsafe sounds, a sound posing as a picture, and a picture posing as a sound', () => {
    const out = pickMedia(
      [
        { url: 'http://media.example.org/a.mp3', caption: 'Plain http', kind: 'audio' },
        { url: at('media.example.org', 'a.flac'), caption: 'FLAC', kind: 'audio' },
        { url: MP3, caption: 'Sound as picture' },
        { url: PIC, caption: 'Picture as sound', kind: 'audio' },
        { url: WAV, caption: 'Bell', kind: 'audio' },
      ],
      (c) => c,
    );
    expect(out).toEqual([{ url: WAV, caption: 'Bell', kind: 'audio' }]);
  });
  it('keeps at most MAX_AUDIO sounds', () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ url: at('media.example.org', `s${i}.mp3`), caption: `S${i}`, kind: 'audio' }));
    expect(MAX_AUDIO).toBeGreaterThanOrEqual(2);
    expect(MAX_AUDIO).toBeLessThanOrEqual(3);
    expect(pickMedia(many, (c) => c).filter(isAudio)).toHaveLength(MAX_AUDIO);
  });
  it('stillOf gives nothing for a sound, so a sound address never reaches an <img>', () => {
    expect(stillOf({ url: MP3, caption: 's', kind: 'audio' })).toBeNull();
  });
});

describe('validateManifest with sounds', () => {
  const withMedia = (media: unknown[]): DiscManifest => ({ ...castlesDisc, media: media as MediaItem[] });
  it('accepts a disc with an MP3 and an Ogg sound next to a picture', () => {
    expect(loadDisc(withMedia([{ url: PIC, caption: 'Lens' }, { url: MP3, caption: 'Foghorn', kind: 'audio' }, { url: OGG, caption: 'Gull', kind: 'audio' }]), false).ok).toBe(true);
  });
  it('rejects an unsafe sound, a FLAC sound, a sound posing as a picture, a poster on a sound, and too many sounds', () => {
    const bad: unknown[][] = [
      [{ url: 'http://media.example.org/a.mp3', caption: 'Plain http', kind: 'audio' }],
      [{ url: 'https://127.0.0.1/a.mp3', caption: 'Loopback', kind: 'audio' }],
      [{ url: at('media.example.org', 'a.flac'), caption: 'FLAC', kind: 'audio' }],
      [{ url: MP3, caption: 'Not a picture' }],
      [{ url: MP3, caption: 'Foghorn', kind: 'audio', poster: PIC }],
      [{ url: MP3, caption: '<b>x</b>', kind: 'audio' }],
      Array.from({ length: MAX_AUDIO + 1 }, (_, i) => ({ url: at('media.example.org', `s${i}.mp3`), caption: `S${i}`, kind: 'audio' })),
    ];
    for (const media of bad) expect(loadDisc(withMedia(media), false).ok, JSON.stringify(media).slice(0, 90)).toBe(false);
  });
});

describe('compiling with sounds', () => {
  const source: ExtractedSource = {
    title: 'Lighthouses',
    headings: ['Lenses', 'Keepers'],
    paragraphs: ['A Fresnel lens bends light with rings of prisms.', 'Keepers wound the clockwork every night.'],
    metadata: { kind: 'topic', source: 'Topic: Lighthouses' },
  };
  it('carries a sound through and names an untitled one as an audio clip', () => {
    const disc = compileDisc({ ...source, media: [{ url: PIC, caption: 'Lens' }, { url: MP3, caption: '', kind: 'audio' }] });
    expect(disc.media).toEqual([
      { url: PIC, caption: 'Lens' },
      { url: MP3, caption: 'Lighthouses, audio clip 2', kind: 'audio' },
    ]);
    expect(loadDisc(disc, false).ok).toBe(true);
  });
  it('sounds never change the seed: the disc is the same apart from its media', () => {
    const plain = compileDisc(source);
    const { media, ...rest } = compileDisc({ ...source, media: [{ url: MP3, caption: 'Foghorn', kind: 'audio' }, { url: WAV, caption: 'Bell', kind: 'audio' }] });
    expect(media).toHaveLength(2);
    expect(rest).toEqual(plain);
  });
  it('the compiler drops sounds beyond the cap and keeps the reel within MAX_MEDIA', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ url: at('media.example.org', `s${i}.mp3`), caption: `S${i}`, kind: 'audio' as const }));
    const disc = compileDisc({ ...source, media: many });
    expect(disc.media!.filter(isAudio)).toHaveLength(MAX_AUDIO);
    expect(disc.media!.length).toBeLessThanOrEqual(MAX_MEDIA);
  });
  it('a tour card never shows a sound', () => {
    const disc = compileDisc({ ...source, media: [{ url: MP3, caption: 'Foghorn', kind: 'audio' }, { url: PIC, caption: 'Lens' }] });
    const stills = buildTour(disc).map((s) => s.media?.url);
    expect(stills.every((u) => u === PIC)).toBe(true);
  });
});
