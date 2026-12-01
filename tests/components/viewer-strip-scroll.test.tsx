// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MediaViewerModal } from '../../src/components/MediaViewerModal';
import type { MediaItem } from '../../src/model/manifest';

const at = (host: string, path: string) => ['https:', '', host, path].join('/');
const media: MediaItem[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ url: at('upload.wikimedia.org', `still-${i}.jpg`), caption: `Still ${i + 1}` })),
  { url: at('upload.wikimedia.org', 'film.webm'), caption: 'The film', kind: 'video', poster: at('upload.wikimedia.org', 'film.jpg') },
];

const STRIP_WIDTH = 343;
const THUMB = 68;
const rect = (left: number, width: number): DOMRect =>
  ({ left, right: left + width, width, top: 0, bottom: 48, height: 48, x: left, y: 0, toJSON: () => ({}) }) as DOMRect;

let scrollBy: ReturnType<typeof vi.fn>;
let thumbOffset: (i: number) => number;
beforeEach(() => {
  scrollBy = vi.fn();
  Object.defineProperty(HTMLElement.prototype, 'scrollBy', { configurable: true, value: scrollBy });
  Object.defineProperty(HTMLUListElement.prototype, 'clientWidth', { configurable: true, get: () => STRIP_WIDTH });
  Object.defineProperty(HTMLUListElement.prototype, 'clientLeft', { configurable: true, get: () => 2 });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains('picture-viewer__strip')) return rect(20, STRIP_WIDTH + 4);
    if (this.classList.contains('picture-viewer__thumb')) {
      const i = [...document.querySelectorAll('.picture-viewer__thumb')].indexOf(this);
      return rect(thumbOffset(i), THUMB);
    }
    return rect(0, 0);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete (HTMLElement.prototype as { scrollBy?: unknown }).scrollBy;
  delete (HTMLUListElement.prototype as { clientWidth?: unknown }).clientWidth;
  delete (HTMLUListElement.prototype as { clientLeft?: unknown }).clientLeft;
});

const open = (index: number) =>
  render(
    <MediaViewerModal
      title="Plan 9"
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
    />,
  );

describe('Picture Viewer thumbnail strip on a narrow screen', () => {
  it('scrolls the strip sideways so the current clip thumbnail is fully in view', () => {
    thumbOffset = (i) => 26 + i * 72; // left to right: frame 8 sits at 530..598, past the 365 inner edge
    open(7);
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ left: 530 + THUMB - (22 + STRIP_WIDTH) });
  });

  it('scrolls the other way in right-to-left layout', () => {
    thumbOffset = (i) => 296 - i * 72; // right to left: frame 8 sits at -208..-140
    open(7);
    expect(scrollBy).toHaveBeenCalledWith({ left: -208 - 22 });
  });

  it('leaves the strip alone when the current thumbnail already shows', () => {
    thumbOffset = (i) => 26 + i * 72;
    open(1);
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
