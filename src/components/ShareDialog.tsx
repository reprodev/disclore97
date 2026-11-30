import { useCallback, useRef } from 'react';
import { useLocale, useT } from '../i18n/LocaleContext';
import { discTextAttrs } from '../model/languages';
import { BevelButton } from './BevelButton';
import { SharePanel } from './SharePanel';
import { useModalDialog } from './useModalDialog';
import { Window } from './Window';
import '../styles/share.css';

export interface ShareDialogProps {
  /** The disc's title, which is disc text in the disc's language. */
  discTitle: string;
  discLanguage?: string;
  /** The canonical address for this disc (see model/share.ts). */
  url: string;
  onClose: () => void;
}

/** View > Share...: a Win95 box with Copy Link, the share sheet, and the X, LinkedIn, and Bluesky links. */
export function ShareDialog({ discTitle, discLanguage, url, onClose }: ShareDialogProps) {
  const tr = useT();
  const locale = useLocale();
  const layerRef = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => onClose(), [onClose]);
  useModalDialog(layerRef, close, true);
  const text = tr('share_discText', { title: discTitle });
  return (
    <div ref={layerRef} className="modal-layer">
      <Window title={tr('share_title')} className="share-dialog" modal onClose={close}>
        <div className="share-dialog__body">
          <p className="share-dialog__intro">
            <strong {...discTextAttrs(discLanguage, locale)}>{discTitle}</strong>
          </p>
          <SharePanel url={url} text={text} title={discTitle} />
          <div className="share-dialog__buttons">
            <BevelButton onClick={close}>{tr('dp_ok')}</BevelButton>
          </div>
        </div>
      </Window>
    </div>
  );
}
