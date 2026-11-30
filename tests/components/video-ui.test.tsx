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
const CLIP: MediaItem = { url: at('upload.wikimedia.org', 'beam.webm'), caption: 'The beam', kind: 'video', poster: at('upload.wikimedia.org', 'beam.jpg') };
const BARE: MediaItem = { url: at('upload.wikimedia.org', 'keeper.mp4'), caption: 'The keeper', kind: 'video' };
const fallback = (caption: string) => <div data-testid="plate">{caption}</div>;
/** No <img> on the page ever points at a video file. */
const noVideoInImg = () => {
  for (const img of document.querySelectorAll('img')) expect(img.getAttribute('src') ?? '').not.toMatch(/\.(webm|mp4)$/i);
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

describe('MediaViewerModal with a clip', () => {
  it('plays it in a Win95-framed <video> with controls, inline playback, metadata preload, and the poster', () => {
    viewer([PIC, CLIP], 1);
    const video = document.querySelector('video')!;
    expect(video.closest('.picture-viewer__video-frame')).not.toBeNull();
    expect(video.getAttribute('src')).toBe(CLIP.url);
    expect(video.hasAttribute('controls')).toBe(true);
    expect(video.hasAttribute('playsinline')).toBe(true);
    expect(video.getAttribute('preload')).toBe('metadata');
    expect(video.getAttribute('poster')).toBe(CLIP.poster);
    expect(video.getAttribute('aria-label')).toBe(t('en', 'media_videoLabel', { caption: CLIP.caption }));
    expect(screen.getByRole('status').textContent).toBe(TABLES.en.media_videoLoading);
    noVideoInImg();
  });

  it('follows the global mute, before and after it changes', () => {
    setMuted(true);
    viewer([CLIP]);
    const video = document.querySelector('video')!;
    expect(video.muted).toBe(true);
    act(() => setMuted(false));
    expect(video.muted).toBe(false);
    act(() => setMuted(true));
    expect(video.muted).toBe(true);
  });

  it('reports an error, and a broken clip is drawn as the fallback plate', () => {
    const onError = vi.fn();
    viewer([CLIP], 0, new Set(), onError);
    fireEvent.error(document.querySelector('video')!);
    expect(onError).toHaveBeenCalledWith(CLIP.url);
    cleanup();
    viewer([CLIP], 0, new Set([CLIP.url]));
    expect(document.querySelector('video')).toBeNull();
    expect(screen.getByTestId('plate').textContent).toBe(CLIP.caption);
  });

  it('the slideshow stops when it reaches a clip, so the clip is not cut off', () => {
    vi.useFakeTimers();
    let index = 0;
    const { rerender } = render(<div />);
    const draw = () =>
      rerender(
        <MediaViewerModal
          title="Lights"
          media={[PIC, CLIP, PIC]}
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

  it('the thumbnail strip shows the clip\u2019s poster with the badge, or the filmstrip without one', () => {
    viewer([PIC, CLIP, BARE]);
    const thumbs = [...document.querySelectorAll('.picture-viewer__thumb')];
    expect(thumbs[1]!.querySelector('img')!.getAttribute('src')).toBe(CLIP.poster);
    expect(thumbs[1]!.querySelector('.media-video-badge')!.textContent).toBe(TABLES.en.media_videoBadge);
    expect(thumbs[2]!.querySelector('[data-part="filmstrip"]')).not.toBeNull();
    noVideoInImg();
  });
});

describe('the Multimedia Reel and the Media Gallery', () => {
  it('the reel shows a clip\u2019s poster and the badge, never the video in an <img>', () => {
    render(<MediaReel media={[CLIP, PIC]} fallback={fallback} />);
    expect(document.querySelector('.media-frame__img')!.getAttribute('src')).toBe(CLIP.poster);
    expect(document.querySelector('.media-video-badge')).not.toBeNull();
    expect(screen.getByRole('button', { name: `View larger: ${t('en', 'media_videoLabel', { caption: CLIP.caption })}` })).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
    noVideoInImg();
  });

  it('a clip with no poster, or a poster that fails, shows the filmstrip plate', () => {
    render(<MediaReel media={[BARE]} fallback={fallback} />);
    expect(document.querySelector('[data-part="filmstrip"]')).not.toBeNull();
    cleanup();
    render(<MediaReel media={[CLIP]} fallback={fallback} />);
    fireEvent.error(document.querySelector('.media-frame__img')!);
    expect(document.querySelector('[data-part="filmstrip"]')).not.toBeNull();
    noVideoInImg();
  });

  it('the gallery card shows the still and badge, and opens the clip in the viewer', () => {
    render(<MediaGallery disc={{ ...castlesDisc, media: [PIC, CLIP] }} onOpenSection={() => {}} />);
    const card = screen.getByRole('button', { name: `Open picture 2: ${t('en', 'media_videoLabel', { caption: CLIP.caption })}` });
    expect(card.querySelector('.media-video-badge')).not.toBeNull();
    noVideoInImg();
    fireEvent.click(card);
    expect(document.querySelector('video')!.getAttribute('src')).toBe(CLIP.url);
  });
});

describe('video labels and styles', () => {
  const KEYS: MessageKey[] = ['media_videoBadge', 'media_videoLabel', 'media_videoLoading'];
  it('are translated in all 12 languages, keep {caption}, and name no tribute product', () => {
    for (const l of LOCALES) {
      for (const k of KEYS) {
        expect(TABLES[l][k]?.trim(), `${l}.${k}`).toBeTruthy();
        expect(TABLES[l][k], `${l}.${k}`).not.toMatch(/Encarta|MindMaze|Clippy|[<>]/i);
      }
      expect(t(l, 'media_videoLabel', { caption: 'ZZ' }), l).toContain('ZZ');
    }
  });

  it('the video styles use tokens, square corners, no blur, and logical sides', () => {
    const css = readFileSync(resolve(__dirname, '../../src/styles/video.css'), 'utf8');
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/(?<![-\w])(left|right)\s*:/);
    expect(css).not.toMatch(/gradient\(|blur\(/);
    for (const m of css.matchAll(/border-radius:\s*([^;]+);/g)) expect(m[1]!.trim()).toBe('0');
    expect(css).toContain('inset-inline-start');
    const art = readFileSync(resolve(__dirname, '../../src/components/VideoThumb.tsx'), 'utf8');
    expect(art).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});
