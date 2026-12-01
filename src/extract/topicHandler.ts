/**
 * handleTopic: testable core of the /api/topic Pages Function.
 * Looks a topic up on Wikipedia and answers with an ExtractedSource-shaped JSON body:
 * title, section headings, plain-text paragraphs, and a few safe pictures.
 *
 * The Wikipedia hosts are fixed here and built from parts, one per language in the WIKI_LANGUAGES
 * allowlist. Callers choose only the search text and one of those language codes (`lang`, English
 * when absent). Any other `lang` is refused, so this cannot be pointed at any other address.
 */

import { DEFAULT_LANGUAGE, isWikiLanguage, toWikiLanguage, WIKI_LANGUAGES } from '../model/languages';
import type { WikiLanguage } from '../model/languages';
import { MAX_AUDIO, MAX_CAPTION, MAX_MEDIA, MAX_VIDEOS, pickMedia } from '../model/media';
import type { MediaItem } from '../model/manifest';
import type { ExtractedSource } from '../model/source';

export interface TopicDeps {
  fetch: (input: string, init?: RequestInit) => Promise<Response>;
}

export const TOPIC_DEADLINE_MS = 8000;
export const MAX_QUERY_CHARS = 100;
const MAX_TEXT_CHARS = 2 * 1024 * 1024;
const MAX_HEADINGS = 12;
const MAX_PARAGRAPHS = 40;
const MAX_PARAGRAPH_CHARS = 1200;
const MIN_PARAGRAPH_CHARS = 40;
const MIN_IMAGE_WIDTH = 200;
const MIN_IMAGE_HEIGHT = 150;
const THUMB_WIDTH = 800;

const SCHEME = 'https:';
/** One fixed host per allowlisted language, for example fr.wikipedia.org. Nothing else is ever looked up. */
// A frozen, null-prototype table, so no inherited key (such as "__proto__") can ever name a host.
const WIKI_HOSTS: Readonly<Record<WikiLanguage, string>> = Object.freeze(
  Object.assign(
    Object.create(null) as Record<WikiLanguage, string>,
    Object.fromEntries(WIKI_LANGUAGES.map((code) => [code, [code, 'wikipedia', 'org'].join('.')])),
  ),
);
const USER_AGENT = 'Disclore97-Topic/1.0 (encyclopedia topic lookup for a retro disc viewer)';

/** Sections that hold lists of links or citations rather than prose. */
const SKIP_SECTIONS = new Set([
  'see also',
  'references',
  'external links',
  'further reading',
  'notes',
  'footnotes',
  'citations',
  'bibliography',
  'sources',
  'general references',
  'explanatory notes',
  // The same reference-style sections in the other allowlisted languages.
  'voir aussi',
  'références',
  'liens externes',
  'bibliographie',
  'siehe auch',
  'einzelnachweise',
  'weblinks',
  'literatur',
  'anmerkungen',
  'véase también',
  'referencias',
  'enlaces externos',
  'bibliografía',
  'voci correlate',
  'collegamenti esterni',
  'bibliografia',
  'ver também',
  'referências',
  'ligações externas',
  'zie ook',
  'externe links',
  'bronnen',
  'zobacz też',
  'przypisy',
  'linki zewnętrzne',
  'se även',
  'referenser',
  'externa länkar',
  'ayrıca bakınız',
  'kaynakça',
  'dış bağlantılar',
  'kaynaklar',
  '関連項目',
  '脚注',
  '外部リンク',
  '参考文献',
  '같이 보기',
  '각주',
  '외부 링크',
  '참고 문헌',
  '参见',
  '参考资料',
  '外部链接',
  'انظر أيضا',
  'انظر أيضًا',
  'مراجع',
  'وصلات خارجية',
]);
const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
/** Clip formats kept from Wikimedia Commons. Ogg video (.ogv) is left out because Safari and iOS cannot play it. */
const VIDEO_MIMES = new Set(['video/webm', 'video/mp4']);
/**
 * Sound formats kept from Wikimedia Commons, with the file endings each may have. `application/ogg` is
 * also used for Ogg video, so it counts as sound only for a .ogg or .oga file with no picture size.
 */
const AUDIO_MIMES: ReadonlyMap<string, RegExp> = new Map([
  ['audio/mpeg', /\.mp3$/i],
  ['audio/wav', /\.wav$/i],
  ['audio/x-wav', /\.wav$/i],
  ['audio/wave', /\.wav$/i],
  ['audio/ogg', /\.(ogg|oga)$/i],
  ['application/ogg', /\.(ogg|oga)$/i],
]);
/** MP3 and WAV play everywhere. Safari and iOS cannot play Ogg, so Ogg sounds come last. */
const audioRank = (url: string): number => (/\.(mp3|wav)(?:$|[?#])/i.test(url) ? 0 : 1);
/** File names of site furniture, maps of flags, and other non-illustrative images. */
const JUNK_FILE =
  /(?:^|[^a-z])(?:icons?|logos?|flags?|symbols?|commons|wikimedia|wikidata|wikiquote|disambig|stub|ambox|padlock|portal|question|edit|oojs|ooui|nuvola|crystal|blank)(?![a-z])/i;
/** Disambiguation pages open with a short line such as "X may refer to:". */
const DISAMBIGUATION =
  /(?:\brefers? to|peut (?:faire référence|désigner)|steht für|puede referirse|può riferirsi|pode referir-se|kan verwijzen|może oznaczać|kan syfta på|şu anlamlara gelebilir|يمكن أن يشير)[^\n]*:\s*$/i;

function json(status: number, body: Record<string, unknown>, extra?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
}

class Failure extends Error {
  constructor(readonly response: Response) {
    super('topic-failure');
  }
}

const fail = (status: number, error: string): Failure => new Failure(json(status, { error }));

/** Collapses whitespace, drops control characters, and caps the length. */
export function cleanQuery(raw: string | null): string {
  if (raw === null) return '';
  return raw
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_QUERY_CHARS)
    .trim();
}

function apiUrl(lang: WikiLanguage, params: Record<string, string>): string {
  const u = new URL(`${SCHEME}//${WIKI_HOSTS[lang]}/w/api.php`);
  const all: Record<string, string> = { action: 'query', format: 'json', formatversion: '2', ...params };
  for (const [k, v] of Object.entries(all)) u.searchParams.set(k, v);
  return u.href;
}

/** The public page address for an article title. */
export function pageUrl(title: string, lang: WikiLanguage = DEFAULT_LANGUAGE): string {
  return `${SCHEME}//${WIKI_HOSTS[toWikiLanguage(lang)]}/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
}

/**
 * Splits a plain-text article extract (section headings written as `== Name ==`) into
 * section headings and paragraphs. Reference-style sections and short list fragments are dropped.
 */
export function parseExtract(text: string): { headings: string[]; paragraphs: string[] } {
  const headings: string[] = [];
  const paragraphs: string[] = [];
  let skip = false;
  for (const line of text.split(/\r\n|\r|\n/)) {
    const t = line.trim();
    if (t === '') continue;
    if (t.startsWith('==')) {
      const m = /^(={2,6})\s*(.+?)\s*\1$/.exec(t);
      if (m) {
        const level = m[1].length;
        if (level <= 3) {
          skip = SKIP_SECTIONS.has(m[2].toLowerCase());
          if (!skip && headings.length < MAX_HEADINGS) headings.push(m[2]);
        }
        continue;
      }
    }
    if (skip || t.length < MIN_PARAGRAPH_CHARS) continue;
    if (paragraphs.length < MAX_PARAGRAPHS) paragraphs.push(t.slice(0, MAX_PARAGRAPH_CHARS));
  }
  return { headings, paragraphs };
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

async function getJson(url: string, deps: TopicDeps, signal: AbortSignal, timedOut: Promise<never>): Promise<unknown> {
  let res: Response;
  try {
    res = await Promise.race([
      deps.fetch(url, {
        method: 'GET',
        signal,
        headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
      }),
      timedOut,
    ]);
  } catch (e) {
    if (e instanceof Failure) throw e;
    if (signal.aborted) throw fail(504, 'timeout');
    throw fail(502, 'upstream-failed');
  }
  if (!res.ok) {
    await res.body?.cancel().catch(() => undefined);
    throw fail(502, 'upstream-failed');
  }
  try {
    const text = await Promise.race([res.text(), timedOut]);
    if (text.length > MAX_TEXT_CHARS) throw fail(502, 'too-large');
    return JSON.parse(text) as unknown;
  } catch (e) {
    if (e instanceof Failure) throw e;
    if (signal.aborted) throw fail(504, 'timeout');
    throw fail(502, 'upstream-failed');
  }
}

/** "File:Fresnel_lens.jpg" becomes "Fresnel lens". */
function captionFromFile(fileTitle: string): string {
  return fileTitle
    .replace(/^[^:]*:/, '')
    .replace(/\.[A-Za-z0-9]{2,5}$/, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The article's pictures and clips from an imageinfo reply. A picture uses its thumbnail. A clip uses
 * the original WebM or MP4 file, and Commons' still frame of it (the thumbnail) as its poster. A sound
 * uses the original MP3, WAV, or Ogg file; MP3 and WAV sounds are listed before Ogg ones.
 */
function articleMedia(data: unknown): { images: MediaItem[]; videos: MediaItem[]; sounds: MediaItem[] } {
  const pages = isObj(data) && isObj(data.query) && Array.isArray(data.query.pages) ? data.query.pages : [];
  const images: MediaItem[] = [];
  const videos: MediaItem[] = [];
  const sounds: MediaItem[] = [];
  for (const page of pages) {
    if (!isObj(page) || typeof page.title !== 'string' || JUNK_FILE.test(page.title)) continue;
    if (/\.svg$/i.test(page.title)) continue;
    const info = Array.isArray(page.imageinfo) && isObj(page.imageinfo[0]) ? page.imageinfo[0] : undefined;
    if (!info || typeof info.mime !== 'string') continue;
    const w = typeof info.width === 'number' ? info.width : 0;
    const h = typeof info.height === 'number' ? info.height : 0;
    const original = typeof info.url === 'string' ? info.url : '';
    // A sound has no picture size, so it is checked before the size filter below.
    const soundEnding = AUDIO_MIMES.get(info.mime);
    if (soundEnding !== undefined) {
      if (original !== '' && soundEnding.test(page.title) && w === 0 && h === 0) {
        sounds.push({ url: original, caption: captionFromFile(page.title), kind: 'audio' });
      }
      continue;
    }
    if (w < MIN_IMAGE_WIDTH || h < MIN_IMAGE_HEIGHT) continue;
    const thumb = typeof info.thumburl === 'string' ? info.thumburl : '';
    if (IMAGE_MIMES.has(info.mime)) {
      images.push({ url: thumb || original, caption: captionFromFile(page.title) });
    } else if (VIDEO_MIMES.has(info.mime) && original !== '') {
      videos.push({ url: original, caption: captionFromFile(page.title), kind: 'video', ...(thumb ? { poster: thumb } : {}) });
    }
  }
  // A stable sort: MP3 and WAV first, each group in the article's order.
  const ranked = sounds
    .map((m, i) => ({ m, i, r: audioRank(m.url) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.m);
  return { images, videos, sounds: ranked };
}

async function lookup(
  query: string,
  lang: WikiLanguage,
  deps: TopicDeps,
  signal: AbortSignal,
  timedOut: Promise<never>,
): Promise<Response> {
  const found = await getJson(
    apiUrl(lang, {
      generator: 'search',
      gsrsearch: query,
      gsrlimit: '1',
      gsrnamespace: '0',
      prop: 'extracts|pageimages',
      explaintext: '1',
      exsectionformat: 'wiki',
      exlimit: '1',
      piprop: 'thumbnail',
      pithumbsize: String(THUMB_WIDTH),
    }),
    deps,
    signal,
    timedOut,
  );
  const pages = isObj(found) && isObj(found.query) && Array.isArray(found.query.pages) ? found.query.pages : [];
  const page = pages.find(isObj);
  if (!page || typeof page.title !== 'string' || typeof page.extract !== 'string') throw fail(404, 'not-found');

  const { headings, paragraphs } = parseExtract(page.extract);
  const firstLine = page.extract.split(/\r\n|\r|\n/).find((l) => l.trim() !== '') ?? '';
  if (paragraphs.length === 0 || DISAMBIGUATION.test(firstLine.trim())) throw fail(404, 'not-found');

  const candidates: MediaItem[] = [];
  const clips: MediaItem[] = [];
  const sounds: MediaItem[] = [];
  const lead = isObj(page.thumbnail) && typeof page.thumbnail.source === 'string' ? page.thumbnail.source : '';
  if (lead !== '') candidates.push({ url: lead, caption: page.title });
  try {
    const more = await getJson(
      apiUrl(lang, {
        titles: page.title,
        generator: 'images',
        gimlimit: '30',
        prop: 'imageinfo',
        iiprop: 'url|mime|size',
        iiurlwidth: String(THUMB_WIDTH),
      }),
      deps,
      signal,
      timedOut,
    );
    const found = articleMedia(more);
    candidates.push(...found.images);
    clips.push(...found.videos);
    sounds.push(...found.sounds);
  } catch (e) {
    // Pictures are a bonus. The article text is still worth returning.
    if (e instanceof Failure && e.response.status === 504) throw e;
  }
  // Clips (at most 3 videos and 2 sounds) claim their places first, so the pictures never crowd them
  // out. Pictures lead the reel, then videos, then sounds.
  const videos = pickMedia(clips, (c) => c.slice(0, MAX_CAPTION), MAX_VIDEOS);
  const audio = pickMedia(sounds, (c) => c.slice(0, MAX_CAPTION), MAX_AUDIO);
  const room = MAX_MEDIA - videos.length - audio.length;
  const media = [...pickMedia(candidates, (c) => c.slice(0, MAX_CAPTION), room), ...videos, ...audio];

  const body: ExtractedSource = {
    title: page.title,
    headings,
    paragraphs,
    ...(media.length > 0 ? { media } : {}),
    metadata: { kind: 'topic', source: pageUrl(page.title, lang) },
  };
  return json(200, body as unknown as Record<string, unknown>);
}

export async function handleTopic(request: Request, deps: TopicDeps): Promise<Response> {
  if (request.method !== 'GET') {
    return json(405, { error: 'method-not-allowed' }, { allow: 'GET' });
  }
  let raw: string | null;
  let rawLang: string | null;
  try {
    const params = new URL(request.url).searchParams;
    raw = params.get('q');
    rawLang = params.get('lang');
  } catch {
    raw = null;
    rawLang = null;
  }
  const query = cleanQuery(raw);
  if (query === '') return json(400, { error: 'missing-query' });
  // Only an allowlisted code ever reaches a host name. Anything else is refused, not guessed at.
  if (rawLang !== null && rawLang !== '' && !isWikiLanguage(rawLang)) return json(400, { error: 'unsupported-language' });
  const lang: WikiLanguage = isWikiLanguage(rawLang) ? rawLang : DEFAULT_LANGUAGE;

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(fail(504, 'timeout'));
    }, TOPIC_DEADLINE_MS);
  });
  timedOut.catch(() => undefined);
  try {
    return await lookup(query, lang, deps, controller.signal, timedOut);
  } catch (e) {
    if (e instanceof Failure) return e.response;
    return json(502, { error: 'upstream-failed' });
  } finally {
    clearTimeout(timer);
  }
}
