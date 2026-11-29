import { useT } from '../i18n/LocaleContext';
import { EDITIONS, nextTheme } from '../model/editions';
import type { Theme } from '../model/editions';
import { BevelButton } from './BevelButton';
import '../styles/taskbar.css';

export interface DemoTrayProps {
  /** The edition on show. The button names the one it switches to. */
  edition: Theme;
  /** Switches to the next edition (the same as Alt+T). */
  onNextEdition: () => void;
  /** Writes the demo seed again and goes back to the demo disc. */
  onReset: () => void;
}

/**
 * Showcase Mode's small taskbar strip, shown only with `?demo=1`: a DEMO tag, a one-click edition
 * switch, and Reset Demo. Every control has a `data-demo` hook for scripted recordings.
 */
export function DemoTray({ edition, onNextEdition, onReset }: DemoTrayProps) {
  const tr = useT();
  const next = EDITIONS[nextTheme(edition)].name;
  return (
    <div className="demo-tray" role="group" aria-label={tr('demo_tray')} data-demo="demo-tray">
      <span className="demo-tray__label" aria-hidden="true">
        {tr('demo_label')}
      </span>
      <BevelButton
        className="demo-tray__button"
        data-demo="demo-next-edition"
        data-edition={edition}
        title={tr('demo_nextTitle', { name: next })}
        aria-label={tr('demo_nextTitle', { name: next })}
        onClick={onNextEdition}
      >
        {`${EDITIONS[edition].name} \u25B8`}
      </BevelButton>
      <BevelButton className="demo-tray__button" data-demo="demo-reset" onClick={onReset}>
        {tr('demo_reset')}
      </BevelButton>
    </div>
  );
}
