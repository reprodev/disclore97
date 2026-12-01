/**
 * Safe-media rules shared by the compiler, the validator, and the adapters.
 * Pure: no network access. Only public https pictures, video clips, and audio clips are allowed.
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
 * The only audio formats allowed: MP3, WAV, and Ogg (.ogg, .oga). Safari and iOS cannot play Ogg, so
 * the extractors prefer an MP3 or WAV file when there is a choice.
 */
const AUDIO_PATH = /\.(mp3|wav|ogg|oga)$/i;
/** Any sound file, safe or not: a picture must never point at one. */
const ANY_AUDIO_PATH = /\.(mp3|wav|ogg|oga|opus|flac|m4a|aac|mid|midi)$/i;
/** At most this many audio clips on a disc, within MAX_MEDIA. */
export const MAX_AUDIO = 2;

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

/**
 * The safe address of an audio clip: the same rules as a picture (public https, no credentials, ports
 * 80 and 443 only, no private or reserved hosts), plus a path ending in .mp3, .wav, .ogg, or .oga.
 * Otherwise null.
 */
export function safeAudioUrl(raw: unknown): string | null {
  const url = safeMediaUrl(raw);
  return url !== null && AUDIO_PATH.test(new URL(url).pathname) ? url : null;
}

/**
 * A safe picture address that is neither a video nor a sound file: what an image item, or a video's
 * poster, may use.
 */
export function safeImageUrl(raw: unknown): string | null {
  const url = safeMediaUrl(raw);
  if (url === null) return null;
  const path = new URL(url).pathname;
  return !ANY_VIDEO_PATH.test(path) && !ANY_AUDIO_PATH.test(path) ? url : null;
}

/** Whether a media item is a video clip. */
export const isVideo = (m: Pick<MediaItem, 'kind'>): boolean => m.kind === 'video';

/** Whether a media item is an audio clip. */
export const isAudio = (m: Pick<MediaItem, 'kind'>): boolean => m.kind === 'audio';

/**
 * The picture to draw for an item in a frame, a thumbnail, or a tour card: the picture itself, or a
 * video's poster. A video without a poster, and every audio clip, has no picture (null), so a video or
 * sound address never reaches an <img>.
 */
export function stillOf(m: MediaItem): string | null {
  if (isAudio(m)) return null;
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
  let sounds = 0;
  for (let i = 0; i < raw.length && out.length < limit; i++) {
    const item: unknown = raw[i];
    if (typeof item !== 'object' || item === null) continue;
    const rec = item as Record<string, unknown>;
    const video = rec.kind === 'video';
    const audio = rec.kind === 'audio';
    if (video && videos >= MAX_VIDEOS) continue;
    if (audio && sounds >= MAX_AUDIO) continue;
    const url = video ? safeVideoUrl(rec.url) : audio ? safeAudioUrl(rec.url) : safeImageUrl(rec.url);
    if (url === null || seen.has(url)) continue;
    seen.add(url);
    const caption = typeof rec.caption === 'string' ? cleanCaption(rec.caption) : '';
    if (audio) {
      // A sound has no still of its own: the viewer draws the speaker plate. It never keeps a poster.
      sounds++;
      out.push({ url, caption, kind: 'audio' });
      continue;
    }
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
