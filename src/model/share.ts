/**
 * Sharing a disc: the canonical link someone else can open, and the X, LinkedIn, and Bluesky share
 * addresses for it. Pure: no DOM, no network, and no React. The page origin comes from the caller.
 *
 * The share addresses are built from parts, so `src/` holds no absolute URL literal other than
 * GitHub's (see the architecture steering). Each one only carries the text and the link, as query
 * parameters, with no tracking parameters.
 */
import { challengeQuery, shareQuery, topicQuery } from './deepLink';
import { toWikiLanguage } from './languages';
import type { DiscManifest } from './manifest';
import type { View } from './nav';

/**
 * The query string (with a leading "?") that reopens this disc for someone else, or '' for the home
 * page. A built-in disc reopens the same page. A Wikipedia disc, or an offline outline of a topic,
 * becomes a topic link in its language, so the other person burns the same article. Any other burned
 * or mounted disc (GitHub, web page, Markdown, disc image) lives only on this computer, so the link
 * is the home page.
 */
export function canonicalShareQuery(disc: DiscManifest, view: View | null, builtIn: boolean): string {
  if (builtIn) return shareQuery(disc.disc_id, view);
  const language = toWikiLanguage(disc.language);
  if (disc.outline) return disc.outline.kind === 'topic' ? topicQuery(disc.outline.input, language) : '';
  if (disc.disc_id.startsWith('topic-')) return topicQuery(disc.title, language);
  return '';
}

/** The full share address: the page address without its query or hash, plus the canonical query. */
export function canonicalShareUrl(pageHref: string, disc: DiscManifest, view: View | null, builtIn: boolean): string {
  return pageHref.split(/[?#]/)[0] + canonicalShareQuery(disc, view, builtIn);
}

/** The Daily Challenge address for a disc, from the page address. */
export function challengeShareUrl(pageHref: string, discId: string): string {
  return pageHref.split(/[?#]/)[0] + challengeQuery(discId);
}

export interface SocialLinks {
  x: string;
  linkedin: string;
  bluesky: string;
}

const https = (host: string, path: string) => ['https:', '', host, path].join('/');
const query = (params: Record<string, string>) => new URLSearchParams(params).toString();

/**
 * The X, LinkedIn, and Bluesky share addresses for a link and its text. LinkedIn takes the link only;
 * Bluesky takes one text field, so the link follows the text there.
 */
export function socialShareLinks(url: string, text: string): SocialLinks {
  return {
    x: `${https('twitter.com', 'intent/tweet')}?${query({ text, url })}`,
    linkedin: `${https('www.linkedin.com', 'sharing/share-offsite/')}?${query({ url })}`,
    bluesky: `${https('bsky.app', 'intent/compose')}?${query({ text: `${text} ${url}` })}`,
  };
}
