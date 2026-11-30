import { useT } from '../i18n/LocaleContext';
import type { MediaItem } from '../model/manifest';
import '../styles/video.css';

/** A crisp Win95 "VIDEO" tag, laid over a clip's still. */
export function VideoBadge() {
  const tr = useT();
  return (
    <span className="media-video-badge" aria-hidden="true">
      {tr('media_videoBadge')}
    </span>
  );
}

/** A flat filmstrip plate, for a clip with no poster or one that did not load: dark film, sprocket holes, a play mark. */
export function FilmstripPlate() {
  const holes = [8, 30, 52, 74, 96, 118, 140];
  return (
    <svg className="media-filmstrip" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" data-part="filmstrip">
      <rect x="0" y="0" width="160" height="100" fill="var(--color-night)" />
      {holes.map((x) => (
        <g key={x}>
          <rect x={x} y="6" width="12" height="8" fill="var(--color-paper)" />
          <rect x={x} y="86" width="12" height="8" fill="var(--color-paper)" />
        </g>
      ))}
      <rect x="20" y="22" width="120" height="56" fill="var(--color-night-light)" stroke="var(--color-bevel-edge)" strokeWidth="2" />
      <polygon points="70,36 70,64 94,50" fill="var(--color-paper)" stroke="var(--color-bevel-edge)" strokeWidth="2" />
    </svg>
  );
}

export interface VideoStillProps {
  item: MediaItem;
  /** Addresses that failed to load, shared with the frame that owns this still. */
  broken: ReadonlySet<string>;
  onPosterError: (poster: string) => void;
  /** Class for the poster <img>, so it sizes like the pictures around it. */
  imgClassName?: string;
}

/**
 * The still for a clip in a frame or thumbnail: its poster when it has one that loads, otherwise
 * the filmstrip plate. The video address itself is never put into an <img>.
 */
export function VideoStill({ item, broken, onPosterError, imgClassName }: VideoStillProps) {
  const poster = item.poster;
  return (
    <span className="media-video-still" data-kind="video">
      {poster && !broken.has(poster) ? (
        <img className={imgClassName} src={poster} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => onPosterError(poster)} />
      ) : (
        <FilmstripPlate />
      )}
      <VideoBadge />
    </span>
  );
}
