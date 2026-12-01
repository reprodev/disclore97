import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { isMuted, playSlideClick, setAmbienceSuppressed, subscribeMuted } from '../audio/audio';
import { useT } from '../i18n/LocaleContext';
import type { MediaItem } from '../model/manifest';
import { isAudio, isVideo } from '../model/media';
import { AudioStill, SpeakerPlate } from './AudioThumb';
import { clipLabel } from './mediaLabels';
import { BevelButton } from './BevelButton';
import { VideoStill } from './VideoThumb';
import { useModalDialog } from './useModalDialog';
import { Window } from './Window';
import '../styles/article.css';
import '../styles/video.css';

export const SLIDESHOW_INTERVAL_MS = 4000;
export const VIEWER_HINT = 'Space: Play \u2022 \u2190/\u2192: Step \u2022 Esc: Close';

export interface MediaViewerModalProps {
  /** Disc or article title shown in the caption bar. */
  title: string;
  media: readonly MediaItem[];
  /** Zero-based index of the current frame, owned by the Multimedia Reel. */
  index: number;
  /** Addresses that failed to load. They are drawn as the fallback plate. */
  broken: ReadonlySet<string>;
  /** Addresses that finished loading. */
  loaded: ReadonlySet<string>;
  fallback: (caption: string) => ReactNode;
  onStep: (delta: number) => void;
  onSelect: (index: number) => void;
  onLoad: (url: string) => void;
  onError: (url: string) => void;
  onClose: () => void;
  /** Slideshow delay while playing. */
  intervalMs?: number;
}

/**
 * Win95 Picture Viewer: a modal window with the full-size picture on a sunken mat,
 * the full caption, Prev / Play-Pause / Next controls, and a thumbnail filmstrip.
 * This is the only place the slideshow plays. It starts paused and stops when the window
 * closes. ArrowLeft and ArrowRight step, Space toggles Play, and Escape closes.
 */
export function MediaViewerModal({
  title,
  media,
  index,
  broken,
  loaded,
  fallback,
  onStep,
  onSelect,
  onLoad,
  onError,
  onClose,
  intervalMs = SLIDESHOW_INTERVAL_MS,
}: MediaViewerModalProps) {
  const tr = useT();
  const layerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  /** The <video> or <audio> on show, so it can follow the global mute. */
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const setMedia = useCallback((el: HTMLMediaElement | null) => {
    mediaRef.current = el;
    if (el) el.muted = isMuted();
  }, []);
  const stripRef = useRef<HTMLUListElement | null>(null);
  const [playing, setPlaying] = useState(false);
  // A video or sound clip follows the global Sound button: muted while the program is muted.
  const [muted, setMutedState] = useState(() => isMuted());
  useEffect(() => subscribeMuted(setMutedState), []);
  const stepRef = useRef(onStep);
  stepRef.current = onStep;
  const close = useCallback(() => onClose(), [onClose]);
  useModalDialog(layerRef, close, true);

  const count = media.length;
  const multi = count > 1;

  // Start on the picture itself so Space toggles Play instead of pressing the Close button.
  useEffect(() => {
    stageRef.current?.focus();
  }, []);

  const at = Math.min(index, count - 1);
  const current = media[at];
  /** A video or a sound: something that plays on its own timeline. */
  const onClip = current !== undefined && (isVideo(current) || isAudio(current));

  // The slideshow lives only here: the timer ends with the window, so closing always pauses.
  // It never runs over a clip: reaching a video or a sound pauses the show, so the clip is not cut off.
  useEffect(() => {
    if (!playing || !multi || onClip) return;
    const id = window.setInterval(() => stepRef.current(1), intervalMs);
    return () => window.clearInterval(id);
  }, [playing, multi, intervalMs, onClip]);
  useEffect(() => {
    if (onClip && playing) setPlaying(false);
  }, [onClip, at, playing]);

  // Keep the current thumbnail in view, so a viewer opened on frame 8 of a narrow phone strip shows it.
  // Only the strip scrolls sideways (not the page). Screen rectangles make this work in RTL too.
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!strip || !thumb || typeof strip.scrollBy !== 'function') return;
    // The strip's inside edges (past its border), so the thumb's gold frame is never cut.
    const left = strip.getBoundingClientRect().left + strip.clientLeft;
    const right = left + strip.clientWidth;
    const t = thumb.getBoundingClientRect();
    const delta = t.left < left ? t.left - left : t.right > right ? t.right - right : 0;
    if (delta !== 0) strip.scrollBy({ left: delta });
  }, [at]);

  // The ambience steps aside while a clip plays. Moving to another frame, or closing the viewer,
  // always gives it back, even when the browser never reports a pause for the removed element.
  useEffect(() => () => setAmbienceSuppressed(false), [at]);

  // React does not keep the muted attribute in step, so the element's property is set directly.
  useEffect(() => {
    if (mediaRef.current) mediaRef.current.muted = muted;
  }, [muted, at]);

  const item = current;
  if (!item) return null;
  const failed = broken.has(item.url);
  const loading = !failed && !loaded.has(item.url);

  /** A hand-made step gets the slide-projector click. Slideshow steps stay quiet. */
  const stepBy = (d: number) => {
    playSlideClick();
    onStep(d);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (!multi) return;
      e.preventDefault();
      stepBy(e.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    // A focused button keeps its own Space behavior.
    if (e.key === ' ' && multi && !(e.target as HTMLElement).closest('button')) {
      e.preventDefault();
      setPlaying((p) => !p);
    }
  };

  const host = document.querySelector('.desktop__work') ?? document.body;

  return createPortal(
    <div ref={layerRef} className="modal-layer" onKeyDown={onKeyDown}>
      <Window title={tr('media_viewerTitle', { title })} className="picture-viewer" modal onClose={close}>
        <div className="picture-viewer__body">
          <div
            ref={stageRef}
            className="picture-viewer__mat"
            tabIndex={-1}
            role="group"
            aria-label="Picture"
          >
            {failed ? (
              <div className="picture-viewer__fallback">{fallback(item.caption)}</div>
            ) : isVideo(item) ? (
              <span className="picture-viewer__video-frame" data-kind="video">
                {/* A clip that cannot play (offline, or a bad file) falls back to the plate above. */}
                <video
                  key={item.url}
                  ref={setMedia}
                  className="picture-viewer__video"
                  src={item.url}
                  {...(item.poster ? { poster: item.poster } : {})}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={tr('media_videoLabel', { caption: item.caption })}
                  onLoadedMetadata={() => onLoad(item.url)}
                  onPlay={() => setAmbienceSuppressed(true)}
                  onPause={() => setAmbienceSuppressed(false)}
                  onEnded={() => setAmbienceSuppressed(false)}
                  onError={() => {
                    setAmbienceSuppressed(false);
                    onError(item.url);
                  }}
                />
              </span>
            ) : isAudio(item) ? (
              <span className="picture-viewer__audio-frame" data-kind="audio">
                <SpeakerPlate />
                {/* A sound that cannot play (offline, or a bad file) falls back to the plate above. */}
                <audio
                  key={item.url}
                  ref={setMedia}
                  className="picture-viewer__audio"
                  src={item.url}
                  controls
                  preload="metadata"
                  aria-label={tr('media_audioLabel', { caption: item.caption })}
                  onLoadedMetadata={() => onLoad(item.url)}
                  onPlay={() => setAmbienceSuppressed(true)}
                  onPause={() => setAmbienceSuppressed(false)}
                  onEnded={() => setAmbienceSuppressed(false)}
                  onError={() => {
                    setAmbienceSuppressed(false);
                    onError(item.url);
                  }}
                />
              </span>
            ) : (
              <img
                key={item.url}
                className="picture-viewer__img"
                src={item.url}
                alt={item.caption}
                referrerPolicy="no-referrer"
                onLoad={() => onLoad(item.url)}
                onError={() => onError(item.url)}
              />
            )}
            {loading ? (
              <span className="media-loading" role="status">
                {isVideo(item) ? tr('media_videoLoading') : isAudio(item) ? tr('media_audioLoading') : tr('media_loadingPicture')}
              </span>
            ) : null}
          </div>
          <p className="picture-viewer__caption">{item.caption}</p>

          <div className="media-reel picture-viewer__controls" role="group" aria-label="Picture Viewer controls">
            <BevelButton className="media-reel__button" quiet onClick={() => stepBy(-1)} disabled={!multi}>
              {tr('media_prev')}
            </BevelButton>
            <BevelButton
              className="media-reel__button article-tools__toggle"
              aria-pressed={playing}
              onClick={() => setPlaying((p) => !p)}
              disabled={!multi || onClip}
            >
              {playing ? 'Pause' : 'Play'}
            </BevelButton>
            <BevelButton className="media-reel__button" quiet onClick={() => stepBy(1)} disabled={!multi}>
              {tr('media_next')}
            </BevelButton>
            <span className="media-reel__counter">
              Frame {at + 1} / {count}
            </span>
          </div>

          {multi ? (
            <ul ref={stripRef} className="picture-viewer__strip" aria-label="Thumbnails">
              {media.map((m, i) => (
                <li key={m.url}>
                  <button
                    type="button"
                    className="picture-viewer__thumb"
                    data-active={i === at ? 'true' : 'false'}
                    aria-label={`Frame ${i + 1}: ${clipLabel(m, tr)}`}
                    aria-current={i === at ? 'true' : undefined}
                    onClick={() => {
                      playSlideClick();
                      onSelect(i);
                    }}
                  >
                    {isAudio(m) ? (
                      <AudioStill />
                    ) : isVideo(m) ? (
                      <VideoStill item={m} broken={broken} onPosterError={onError} />
                    ) : broken.has(m.url) ? (
                      <span className="picture-viewer__thumb-miss" aria-hidden="true">
                        {i + 1}
                      </span>
                    ) : (
                      <img
                        src={m.url}
                        alt=""
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() => onError(m.url)}
                      />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <p className="picture-viewer__hint">{VIEWER_HINT}</p>
        </div>
      </Window>
    </div>,
    host,
  );
}
