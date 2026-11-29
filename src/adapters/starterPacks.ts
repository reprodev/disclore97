/**
 * Language Starter Packs: one short, pre-compiled study disc per non-English shell language, kept as
 * static files in `public/packs/<code>.json`. Nothing here is in the initial bundle: the Burn dialog
 * loads this module lazily, and a pack file is fetched only when someone presses Mount.
 *
 * A pack is never trusted. It is fetched from this site only (a relative path, no host), refused when
 * the reply is HTML (a missing file answered by the single-page fallback), and then goes through
 * parseDiscImage, which is JSON.parse followed by loadDisc(manifest, false), the gate every mounted
 * disc passes. Never throws.
 */
import { MAX_IMAGE_BYTES, parseDiscImage } from '../library/discImage';
import type { WikiLanguage } from '../model/languages';
import type { DiscManifest } from '../model/manifest';
import type { BurnError, FetchLike, Result } from './types';

/** The languages that have a starter pack: every shell language except English. */
export const PACK_LANGUAGES = ['fr', 'de', 'es', 'it', 'pt', 'nl', 'pl', 'ja', 'ko', 'zh', 'ar'] as const satisfies readonly WikiLanguage[];
export type PackLanguage = (typeof PACK_LANGUAGES)[number];

export function isPackLanguage(value: unknown): value is PackLanguage {
  return typeof value === 'string' && (PACK_LANGUAGES as readonly string[]).includes(value);
}

/** Where a pack lives on this site. Same origin only, built from a fixed list of codes. */
export function packPath(code: PackLanguage): string {
  return `/packs/${code}.json`;
}

const fail = (code: BurnError['code'], message: string, validation?: BurnError['validation']): Result<DiscManifest> => ({
  ok: false,
  error: { code, message, ...(validation ? { validation } : {}) },
});

/** Fetches and validates one starter pack. Never throws. */
export async function fetchStarterPack(
  code: PackLanguage,
  options: { fetch?: FetchLike; signal?: AbortSignal } = {},
): Promise<Result<DiscManifest>> {
  if (!isPackLanguage(code)) return fail('fetch-failed', 'There is no starter pack for that language.');
  const fetchImpl: FetchLike | undefined = options.fetch ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!fetchImpl) return fail('network', 'The starter pack could not be downloaded.');
  let response: Response;
  try {
    response = await fetchImpl(packPath(code), { ...(options.signal ? { signal: options.signal } : {}), headers: { Accept: 'application/json' } });
  } catch {
    return fail('network', 'The starter pack could not be downloaded.');
  }
  const type = response.headers?.get('content-type') ?? '';
  if (!response.ok || /text\/html/i.test(type)) return fail('fetch-failed', 'The starter pack is not available.');
  const length = Number(response.headers?.get('content-length') ?? '0');
  if (length > MAX_IMAGE_BYTES) return fail('fetch-failed', 'The starter pack is too large.');
  let text: string;
  try {
    text = await response.text();
  } catch {
    return fail('network', 'The starter pack could not be downloaded.');
  }
  const parsed = parseDiscImage(text);
  if (!parsed.ok) return fail('validation-failed', parsed.message, parsed.errors);
  // A pack must be the disc it says it is: the French pack is a French disc.
  if (parsed.manifest.language !== code) return fail('validation-failed', 'The starter pack is not in the language it was asked for.');
  return { ok: true, value: parsed.manifest };
}
