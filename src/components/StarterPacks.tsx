import { useEffect, useId, useRef, useState } from 'react';
import { fetchStarterPack, isPackLanguage, PACK_LANGUAGES } from '../adapters/starterPacks';
import type { PackLanguage } from '../adapters/starterPacks';
import type { FetchLike } from '../adapters/types';
import { useLocale, useT } from '../i18n/LocaleContext';
import { discTextAttrs, LANGUAGE_NAMES } from '../model/languages';
import type { DiscManifest } from '../model/manifest';
import { BevelButton } from './BevelButton';
import '../styles/burn.css';

export interface StarterPacksProps {
  /** Called with a validated pack disc, ready to add to the library and open. */
  onMounted: (m: DiscManifest) => void;
  fetch?: FetchLike;
  /** Dims the controls while the Burn dialog is busy. */
  disabled?: boolean;
}

/**
 * "Language Starter Packs": pick a language and mount its short study disc. This module is loaded
 * lazily by the Burn dialog, and each pack file is fetched only on Mount, so neither adds to the
 * initial bundle. A non-English shell starts on its own language.
 */
export default function StarterPacks({ onMounted, fetch: fetchImpl, disabled = false }: StarterPacksProps) {
  const tr = useT();
  const locale = useLocale();
  const uid = useId();
  const [code, setCode] = useState<PackLanguage>(() => (isPackLanguage(locale) ? locale : PACK_LANGUAGES[0]));
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const mount = async () => {
    if (state === 'loading') return;
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    setState('loading');
    const r = await fetchStarterPack(code, { ...(fetchImpl ? { fetch: fetchImpl } : {}), signal: c.signal });
    if (c.signal.aborted) return;
    if (!r.ok) {
      setState('failed');
      return;
    }
    setState('idle');
    onMounted(r.value);
  };

  const busy = disabled || state === 'loading';
  return (
    <fieldset className="groupbox burn-packs" data-demo="starter-packs">
      <legend className="groupbox__legend">{tr('sp_title')}</legend>
      <p className="burn-packs__note">{tr('sp_note')}</p>
      <div className="burn-packs__row">
        <label htmlFor={`${uid}-lang`}>{tr('sp_language')}</label>
        <select
          id={`${uid}-lang`}
          className="win95-select"
          value={code}
          disabled={busy}
          onChange={(e) => {
            if (isPackLanguage(e.target.value)) setCode(e.target.value);
            setState('idle');
          }}
        >
          {PACK_LANGUAGES.map((c) => (
            <option key={c} value={c} {...discTextAttrs(c, locale)}>
              {`${LANGUAGE_NAMES[c]} (${c.toUpperCase()})`}
            </option>
          ))}
        </select>
        <BevelButton className="burn-packs__mount" data-demo="starter-pack-mount" disabled={busy} onClick={() => void mount()}>
          {tr('sp_mount')}
        </BevelButton>
      </div>
      <p className="burn-packs__status" role="status" aria-live="polite">
        {state === 'loading' ? tr('sp_loading') : state === 'failed' ? tr('sp_failed') : ''}
      </p>
    </fieldset>
  );
}
