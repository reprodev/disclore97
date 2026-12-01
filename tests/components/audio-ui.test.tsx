// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { setMuted } from '../../src/audio/audio';
import { MediaGallery } from '../../src/components/MediaGallery';
import { MediaReel } from '../../src/components/MediaReel';
import { MediaViewerModal } from '../../src/components/MediaViewerModal';
import { castlesDisc } from '../../src/discs/castles';
import { LOCALES, t, TABLES } from '../../src/i18n';
import type { MessageKey } from '../../src/i18n';
import type { MediaItem } from '../../src/model/manifest';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setMuted(false);
});

const at = (host: string, path: string) => ['https:', '', host, path].join('/');
const PIC: MediaItem = { url: at('upload.wikimedia.org', 'lens.jpg'), caption: 'The lens' };
const HORN: MediaItem = { url: at('upload.wikimedia.org', 'foghorn.mp3'), caption: 'The foghorn', kind: 'audio' };
const GULL: MediaItem = { url: at('upload.wikimedia.org', 'gull.ogg'), caption: 'A gull', kind: 'audio' };
const fallback = (caption: string) => <div data-testid="plate">{caption}</div>;

/** No <img> on the page ever points at a sound file. */
const noSoundInImg = () => {
  for (const img of document.querySelectorAll('img')) expect(img.getAttribute('src') ?? '').not.toMatch(/\.(mp3|wav|ogg|oga)(\?|$)/i);
};

function viewer(media: MediaItem[], index = 0, broken: ReadonlySet<string> = new Set(), onError = vi.fn()) {
  return render(
    <MediaViewerModal
      title="Lights"
      media={media}
      index={index}
      broken={broken}
      loaded={new Set()}
      fallback={fallback}
      onStep={() => {}}
      onSelect={() => {}}
      onLoad={() => {}}
      onError={onError}
      onClose={() => {}}
    />,
  );
}

describe('MediaViewerModal with a sound clip', () => {
  it('plays it in a Win95-framed <audio controls preload="metadata"> over the speaker plate', () => {
    viewer([PIC, HORN], 1);
    const audio = document.querySelector('audio')!;
    const frame = audio.closest('.picture-viewer__audio-frame')!;
    expect(frame).not.toBeNull();
    expect(frame.getAttribute('data-kind')).toBe('audio');
    expect(frame.querySelector('[data-part="speaker"]')).not.toBeNull();
    expect(audio.getAttribute('src')).toBe(HORN.url);
    expect(audio.hasAttribute('controls')).toBe(true);
    expect(audio.getAttribute('preload')).toBe('metadata');
    expect(audio.hasAttribute('autoplay')).toBe(false);
    expect(audio.getAttribute('aria-label')).toBe(t('en', 'media_audioLabel', { caption: HORN.caption }));
    expect(screen.getByRole('status').textContent).toBe(TABLES.en.media_audioLoading);
    expect(document.querySelector('video')).toBeNull();
    noSoundInImg();
  });

  it('follows the global mute, before and after it changes', () => {
    setMuted(true);
    viewer([HORN]);
    const audio = document.querySelector('audio')!;
    expect(audio.muted).toBe(true);
    act(() => setMuted(false));
    expect(audio.muted).toBe(false);
    act(() => setMuted(true));
    expect(audio.muted).toBe(true);
  });

  it('reports an error, and a broken sound is drawn as the fallback plate', () => {
    const onError = vi.fn();
    viewer([HORN], 0, new Set(), onError);
    fireEvent.error(document.querySelector('audio')!);
    expect(onError).toHaveBeenCalledWith(HORN.url);
    cleanup();
    viewer([HORN], 0, new Set([HORN.url]));
    expect(document.querySelector('audio')).toBeNull();
    expect(screen.getByTestId('plate').textContent).toBe(HORN.caption);
  });

  it('the slideshow stops when it reaches a sound, so the sound is not cut off', () => {
    vi.useFakeTimers();
    let index = 0;
    const { rerender } = render(<div />);
    const draw = () =>
      rerender(
        <MediaViewerModal
          title="Lights"
          media={[PIC, HORN, PIC]}
          index={index}
          broken={new Set()}
          loaded={new Set()}
          fallback={fallback}
          onStep={(d) => {
            index = (index + d + 3) % 3;
            draw();
          }}
          onSelect={() => {}}
          onLoad={() => {}}
          onError={() => {}}
          onClose={() => {}}
        />,
      );
    draw();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    act(() => void vi.advanceTimersByTime(4000));
    expect(index).toBe(1);
    const play = screen.getByRole('button', { name: 'Play' }) as HTMLButtonElement;
    expect(play.getAttribute('aria-pressed')).toBe('false');
    expect(play.disabled).toBe(true);
    act(() => void vi.advanceTimersByTime(20000));
    expect(index).toBe(1);
  });

  it('the thumbnail strip shows the speaker plate with the AUDIO badge and a localized label', () => {
    viewer([PIC, HORN, GULL]);
    const thumbs = [...document.querySelectorAll('.picture-viewer__thumb')];
    for (const [i, m] of [[1, HORN], [2, GULL]] as const) {
      expect(thumbs[i]!.querySelector('[data-part="speaker"]')).not.toBeNull();
      const badge = thumbs[i]!.querySelector('.media-audio-badge')!;
      expect(badge.textContent).toBe(TABLES.en.media_audioBadge);
      expect(badge.getAttribute('aria-hidden')).toBe('true');
      expect(thumbs[i]!.getAttribute('aria-label')).toBe(`Frame ${i + 1}: ${t('en', 'media_audioLabel', { caption: m.caption })}`);
      expect(thumbs[i]!.querySelector('img')).toBeNull();
    }
    noSoundInImg();
  });
});

describe('the Multimedia Reel and the Media Gallery with a sound', () => {
  it('the reel shows the speaker plate and badge, with no loading note and no <img> for the sound', () => {
    render(<MediaReel media={[HORN, PIC]} fallback={fallback} />);
    expect(document.querySelector('.media-frame [data-part="speaker"]')).not.toBeNull();
    expect(document.querySelector('.media-audio-badge')).not.toBeNull();
    expect(screen.getByRole('button', { name: `View larger: ${t('en', 'media_audioLabel', { caption: HORN.caption })}` })).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
    expect(document.querySelector('audio')).toBeNull();
    noSoundInImg();
  });

  it('the gallery card shows the plate and badge, and opens the sound in the viewer', () => {
    render(<MediaGallery disc={{ ...castlesDisc, media: [PIC, HORN] }} onOpenSection={() => {}} />);
    const card = screen.getByRole('button', { name: `Open picture 2: ${t('en', 'media_audioLabel', { caption: HORN.caption })}` });
    expect(card.querySelector('.media-audio-badge')).not.toBeNull();
    expect(card.querySelector('[data-part="speaker"]')).not.toBeNull();
    noSoundInImg();
    fireEvent.click(card);
    expect(document.querySelector('audio')!.getAttribute('src')).toBe(HORN.url);
  });

  it('labels follow the shell language: Arabic names the clip in Arabic', () => {
    expect(t('ar', 'media_audioLabel', { caption: 'X' })).toBe('مقطع صوتي: X');
  });
});

describe('audio labels and styles', () => {
  const KEYS: MessageKey[] = ['media_audioBadge', 'media_audioLabel', 'media_audioLoading'];
  it('are translated in all 12 languages, keep {caption}, and name no tribute product', () => {
    expect(LOCALES).toHaveLength(12);
    for (const l of LOCALES) {
      for (const k of KEYS) {
        expect(TABLES[l][k]?.trim(), `${l}.${k}`).toBeTruthy();
        expect(TABLES[l][k], `${l}.${k}`).not.toMatch(/Encarta|MindMaze|Clippy|[<>]/i);
      }
      expect(t(l, 'media_audioLabel', { caption: 'ZZ' }), l).toContain('ZZ');
      expect(TABLES[l].media_audioBadge, l).not.toBe(TABLES[l].media_videoBadge);
    }
  });

  it('the audio styles and plate use tokens, square corners, no blur, and logical sides', () => {
    const css = readFileSync(resolve(__dirname, '../../src/styles/audio.css'), 'utf8');
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/(?<![-\w])(left|right|top|bottom|width|height|margin-left|margin-right|padding-left|padding-right)\s*:/);
    expect(css).not.toMatch(/gradient\(|blur\(|box-shadow/);
    for (const m of css.matchAll(/border-radius:\s*([^;]+);/g)) expect(m[1]!.trim()).toBe('0');
    expect(css).toContain('inset-inline-start');
    const art = readFileSync(resolve(__dirname, '../../src/components/AudioThumb.tsx'), 'utf8');
    expect(art).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(art).not.toMatch(/AudioContext|createOscillator/);
  });
});
