import type { useT } from '../i18n/LocaleContext';
import type { MediaItem } from '../model/manifest';
import { isAudio, isVideo } from '../model/media';

/** The spoken name of a media item: its caption, or "Video: ..." / "Audio clip: ..." in the shell language. */
export function clipLabel(m: MediaItem, tr: ReturnType<typeof useT>): string {
  if (isVideo(m)) return tr('media_videoLabel', { caption: m.caption });
  if (isAudio(m)) return tr('media_audioLabel', { caption: m.caption });
  return m.caption;
}
