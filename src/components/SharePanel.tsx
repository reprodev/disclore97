import { useEffect, useId, useRef, useState } from 'react';
import { useT } from '../i18n/LocaleContext';
import { socialShareLinks } from '../model/share';
import { BevelButton } from './BevelButton';
import '../styles/share.css';

export interface SharePanelProps {
  /** The address to share, already canonical. */
  url: string;
  /** The share text, in the shell language. */
  text: string;
  /** The title for the browser's share sheet. */
  title: string;
  /** Shows the link box and Copy Link. Leave it off where the page already has its own copy button. */
  copy?: boolean;
}

type CopyState = 'idle' | 'copied' | 'manual';

/** Whether the browser has a share sheet. Never throws. */
function canShareNatively(): boolean {
  try {
    return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  } catch {
    return false;
  }
}

/**
 * Copy Link, the browser's Share... sheet when it has one, and X, LinkedIn, and Bluesky links. The
 * social links open in a new tab, carry only the text and the address, and send no referrer.
 */
export function SharePanel({ url, text, title, copy = true }: SharePanelProps) {
  const tr = useT();
  const uid = useId();
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const urlRef = useRef<HTMLInputElement | null>(null);
  const native = canShareNatively();
  const links = socialShareLinks(url, text);

  useEffect(() => {
    if (copyState !== 'copied') return;
    const id = setTimeout(() => setCopyState('idle'), 3000);
    return () => clearTimeout(id);
  }, [copyState]);

  const copyLink = async () => {
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard) throw new Error('no clipboard');
      await navigator.clipboard.writeText(url);
      setCopyState('copied');
    } catch {
      // No clipboard: select the address so Ctrl+C works.
      setCopyState('manual');
      urlRef.current?.focus();
      urlRef.current?.select();
    }
  };

  const shareNatively = async () => {
    try {
      await navigator.share({ title, text, url });
    } catch {
      // Closing the share sheet rejects; there is nothing to do.
    }
  };

  const social = [
    { key: 'x', href: links.x, label: tr('share_onX') },
    { key: 'linkedin', href: links.linkedin, label: tr('share_onLinkedIn') },
    { key: 'bluesky', href: links.bluesky, label: tr('share_onBluesky') },
  ];

  return (
    <div className="share-panel" data-demo="share-panel">
      {copy ? (
        <div className="share-panel__row">
          <label htmlFor={`${uid}-url`} className="share-panel__label">
            {tr('share_linkLabel')}
          </label>
          <input
            id={`${uid}-url`}
            ref={urlRef}
            className="share-panel__url"
            type="text"
            readOnly
            dir="ltr"
            value={url}
            onFocus={(e) => e.currentTarget.select()}
          />
          <BevelButton className="share-panel__copy" data-demo="share-copy" onClick={() => void copyLink()}>
            {tr('share_copy')}
          </BevelButton>
        </div>
      ) : null}
      {copy ? (
        // Mounted empty first, so the confirmation is announced when its text arrives.
        <p className="share-panel__status" aria-live="polite">
          {copyState === 'copied' ? tr('share_copied') : copyState === 'manual' ? tr('share_manual') : ''}
        </p>
      ) : null}
      <div className="share-panel__row share-panel__row--social">
        {native ? (
          <BevelButton className="share-panel__native" data-demo="share-native" onClick={() => void shareNatively()}>
            {tr('share_native')}
          </BevelButton>
        ) : null}
        {social.map((s) => (
          <a
            key={s.key}
            className="share-panel__link"
            data-demo={`share-${s.key}`}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${s.label} ${tr('share_newTab')}`}
          >
            {s.label}
          </a>
        ))}
      </div>
    </div>
  );
}
