/**
 * Showcase links for demo recordings: pure parsing and resolving, no React, no DOM, no storage.
 *
 *   ?demo=1                      seeded Showcase Mode (see library/demoSeed.ts)
 *   ?open=display|language|booklet|keepmaze|assistant|dictionary   (archivist is an alias for dictionary)
 *   ?theme=classic97|classic|haunted|christmas
 *
 * They compose with each other and with the ordinary deep links (?disc=, ?section=). Anything
 * unknown is ignored, so a link can never break the app. Without these parameters nothing changes.
 */
import type { DeepLink } from './deepLink';
import { resolveDeepLink } from './deepLink';
import type { Theme } from './editions';
import type { DiscManifest } from './manifest';
import type { View } from './nav';

export const OPEN_TARGETS = ['display', 'language', 'booklet', 'keepmaze', 'assistant', 'dictionary'] as const;

/** Other names a demo script may use for an open target. */
const OPEN_ALIASES: Readonly<Record<string, OpenTarget>> = { archivist: 'dictionary' };
export type OpenTarget = (typeof OPEN_TARGETS)[number];

export interface Showcase {
  /** `?demo=1`: Showcase Mode, with seeded progress in a storage of its own. */
  demo: boolean;
  /** `?open=...`: a view or dialog to open on load. */
  open?: OpenTarget;
  /** `?theme=...`: the edition to start in, for this visit only. */
  theme?: Theme;
}

/** `?theme=` values: the edition ids, plus `classic97` as the long name of Classic '97. */
const THEME_PARAMS: Readonly<Record<string, Theme>> = {
  classic: 'classic',
  classic97: 'classic',
  haunted: 'haunted',
  christmas: 'christmas',
};

/** Reads the showcase parameters out of a query string (with or without the leading "?"). Never throws. */
export function parseShowcase(search: string): Showcase {
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(typeof search === 'string' ? search : '');
  } catch {
    return { demo: false };
  }
  const out: Showcase = { demo: false };
  const demo = params.get('demo')?.trim().toLowerCase();
  if (demo === '1' || demo === 'true') out.demo = true;
  const open = params.get('open')?.trim().toLowerCase();
  if (open && (OPEN_TARGETS as readonly string[]).includes(open)) out.open = open as OpenTarget;
  else if (open && Object.prototype.hasOwnProperty.call(OPEN_ALIASES, open)) out.open = OPEN_ALIASES[open];
  const theme = params.get('theme')?.trim().toLowerCase();
  if (theme && Object.prototype.hasOwnProperty.call(THEME_PARAMS, theme)) out.theme = THEME_PARAMS[theme];
  return out;
}

/** Whether any showcase parameter that skips the boot splash is present (a theme alone keeps it). */
export const skipsSplash = (s: Showcase): boolean => s.demo || s.open !== undefined;

export interface ShowcaseTarget {
  discId: string;
  view: View | null;
  /** Open the article's Cite / Print Preview on its Jewel-Case Booklet tab. */
  booklet?: true;
}

/**
 * Where a link lands once the discs are known, with the showcase parameters applied:
 * - `open=keepmaze` opens the linked disc's KeepMaze (the demo disc, or else the first disc).
 * - `open=booklet` opens an article of that disc (the linked one, or its first) with the booklet showing.
 * - `open=assistant` stays on Home unless the link names a disc, so the Disc Assistant can speak.
 * - Otherwise a linked disc opens as usual, and Showcase Mode opens the demo disc at `demoSectionId`.
 * Returns null to stay on Home. Unknown discs and sections fall back as resolveDeepLink does.
 */
export function showcaseTarget(
  link: DeepLink,
  showcase: Showcase,
  discs: readonly DiscManifest[],
  demoDiscId: string,
  demoSectionId?: string,
): ShowcaseTarget | null {
  const fallback = link.disc ?? (showcase.demo ? demoDiscId : discs[0]?.disc_id);
  if (showcase.open === 'keepmaze') {
    return fallback === undefined ? null : resolveDeepLink({ disc: fallback, view: 'keepmaze' }, discs);
  }
  if (showcase.open === 'booklet') {
    const disc = discs.find((d) => d.disc_id === fallback);
    if (!disc || disc.sections.length === 0) return null;
    const section = disc.sections.find((s) => s.section_id === link.section) ?? disc.sections[0]!;
    return { discId: disc.disc_id, view: { kind: 'section', section_id: section.section_id }, booklet: true };
  }
  if (link.disc !== undefined) return resolveDeepLink(link, discs);
  if (showcase.demo && showcase.open !== 'assistant') {
    return resolveDeepLink({ disc: demoDiscId, ...(demoSectionId ? { section: demoSectionId } : {}) }, discs);
  }
  return null;
}
