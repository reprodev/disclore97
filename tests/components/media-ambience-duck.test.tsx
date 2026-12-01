// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { __setContextFactory, isAmbienceOn, isAmbienceSuppressed, setMuted, startAmbience, stopAmbience } from '../../src/audio/audio';
import { MediaViewerModal } from '../../src/components/MediaViewerModal';
import type { MediaItem } from '../../src/model/manifest';

const at = (host: string, path: string) => ['https:', '', host, path].join('/');
const PIC: MediaItem = { url: at('upload.wikimedia.org', 'lens.jpg'), caption: 'The lens' };
const FILM: MediaItem = { url: at('upload.wikimedia.org', 'film.webm'), caption: 'The film', kind: 'video' };
const HORN: MediaItem = { url: at('upload.wikimedia.org', 'horn.mp3'), caption: 'The horn', kind: 'audio' };

const viewer = (media: MediaItem[], index: number) => (
  <MediaViewerModal
    title="Lights"
    media={media}
    index={index}
    broken={new Set()}
    loaded={new Set()}
    fallback={(c) => <div>{c}</div>}
    onStep={() => {}}
    onSelect={() => {}}
    onLoad={() => {}}
    onError={() => {}}
    onClose={() => {}}
  />
);

beforeEach(() => {
  __setContextFactory(null);
  setMuted(false);
  startAmbience('study');
});
afterEach(() => {
  cleanup();
  stopAmbience();
  __setContextFactory(null);
});

describe.each([
  ['<video>', 'video', FILM],
  ['<audio>', 'audio', HORN],
] as const)('the ambience steps aside while a %s clip plays', (_label, tag, clip) => {
  const el = () => document.querySelector(tag)!;

  it('play fades it out; pause brings it back; Ambience stays On', () => {
    render(viewer([PIC, clip], 1));
    expect(isAmbienceSuppressed()).toBe(false);
    fireEvent.play(el());
    expect(isAmbienceSuppressed()).toBe(true);
    expect(isAmbienceOn()).toBe(true);
    fireEvent.pause(el());
    expect(isAmbienceSuppressed()).toBe(false);
    expect(isAmbienceOn()).toBe(true);
  });

  it('the clip ending brings it back', () => {
    render(viewer([PIC, clip], 1));
    fireEvent.play(el());
    fireEvent.ended(el());
    expect(isAmbienceSuppressed()).toBe(false);
  });

  it('a clip that fails while playing brings it back', () => {
    render(viewer([PIC, clip], 1));
    fireEvent.play(el());
    fireEvent.error(el());
    expect(isAmbienceSuppressed()).toBe(false);
  });

  it('closing the viewer mid-clip brings it back', () => {
    const { unmount } = render(viewer([PIC, clip], 1));
    fireEvent.play(el());
    unmount();
    expect(isAmbienceSuppressed()).toBe(false);
    expect(isAmbienceOn()).toBe(true);
  });

  it('stepping to another frame mid-clip brings it back', () => {
    const { rerender } = render(viewer([PIC, clip], 1));
    fireEvent.play(el());
    rerender(viewer([PIC, clip], 0));
    expect(isAmbienceSuppressed()).toBe(false);
  });
});

describe('a picture never touches the ambience', () => {
  it('opening and closing a picture leaves it alone', () => {
    const { unmount } = render(viewer([PIC], 0));
    expect(isAmbienceSuppressed()).toBe(false);
    unmount();
    expect(isAmbienceSuppressed()).toBe(false);
  });
});
