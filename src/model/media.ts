/**
 * Safe-media rules shared by the compiler, the validator, and the adapters.
 * Pure: no network access. Only public https images are allowed.
 */
import { checkTarget } from '../extract/ssrf';
import type { MediaItem } from './manifest';

export const MAX_MEDIA = 8;
export const MAX_CAPTION = 120;
export const MAX_MEDIA_URL = 2048;

// Whitespace and control characters never belong in an address.
const BAD_CHARS = /[\s\u0000-\u001f\u007f-\u009f]/;
const SVG_PATH = /\.svgz?$/i;
/** The only video formats allowed: WebM and MP4. Ogg (.ogv) is left out because Safari and iOS cannot play it. */
const VIDEO_PATH = /\.(webm|mp4)$/i;
/** Any video file, safe or not: an image item must never point at one. */
const ANY_VIDEO_PATH = /\.(webm|mp4|ogv|ogg|mov|m4v|mkv|avi)$/i;
/** At most this many clips on a disc, within MAX_MEDIA. */
export const MAX_VIDEOS = 3;

/**
 * Returns the normalized address when `raw` is a safe image URL, otherwise null.
 * Rejects non-https schemes (http, javascript, data, blob, ...), credentials,
 * odd ports, localhost and private or reserved hosts, and .svg images.
 */
export function safeMediaUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw === '' || raw.length > MAX_MEDIA_URL || BAD_CHARS.test(raw)) {
    return null;
  }
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  if (!checkTarget(u).ok) return null;
  if (SVG_PATH.test(u.pathname)) return null;
  return u.href;
}

/** The safe address of a WebM or MP4 clip: the same rules as a picture, plus the file type. Otherwise null. */
export function safeVideoUrl(raw: unknown): string | null {
  const url = safeMediaUrl(raw);
  return url !== null && VIDEO_PATH.test(new URL(url).pathname) ? url : null;
}

/** A safe picture address that is not a video file: what an image item, or a video's poster, may use. */
export function safeImageUrl(raw: unknown): string | null {
  const url = safeMediaUrl(raw);
  return url !== null && !ANY_VIDEO_PATH.test(new URL(url).pathname) ? url : null;
}

/** Whether a media item is a video clip. */
export const isVideo = (m: Pick<MediaItem, 'kind'>): boolean => m.kind === 'video';

/**
 * The picture to draw for an item in a frame, a thumbnail, or a tour card: the picture itself, or a
 * video's poster. A video without a poster has no picture (null), so a video address never reaches an <img>.
 */
export function stillOf(m: MediaItem): string | null {
  return isVideo(m) ? (m.poster ?? null) : m.url;
}

/** True when a caption is usable as-is: non-empty text with no angle brackets. */
export function isValidCaption(c: unknown): c is string {
  return typeof c === 'string' && c.trim() !== '' && c.length <= 200 && !/[<>]/.test(c);
}

/** Keeps the safe, unique items of an untrusted list. Captions are passed through `cleanCaption`. */
export function pickMedia(
  raw: unknown,
  cleanCaption: (c: string) => string,
  limit: number = MAX_MEDIA,
): MediaItem[] {
  if (!Array.isArray(raw)) return [];
  const out: MediaItem[] = [];
  const seen = new Set<string>();
  let videos = 0;
  for (let i = 0; i < raw.length && out.length < limit; i++) {
    const item: unknown = raw[i];
    if (typeof item !== 'object' || item === null) continue;
    const rec = item as Record<string, unknown>;
    const video = rec.kind === 'video';
    if (video && videos >= MAX_VIDEOS) continue;
    const url = video ? safeVideoUrl(rec.url) : safeImageUrl(rec.url);
    if (url === null || seen.has(url)) continue;
    seen.add(url);
    const caption = typeof rec.caption === 'string' ? cleanCaption(rec.caption) : '';
    if (!video) {
      // A picture keeps its original two fields, so existing discs compile exactly as before.
      out.push({ url, caption });
      continue;
    }
    videos++;
    const poster = safeImageUrl(rec.poster);
    out.push({ url, caption, kind: 'video', ...(poster !== null ? { poster } : {}) });
  }
  return out;
}
