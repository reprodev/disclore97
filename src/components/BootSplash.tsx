import { useEffect, useRef, useState } from 'react';
import { playChime } from '../audio/audio';
import { editionOf } from '../model/editions';
import { LOCALE_INFO } from '../i18n';
import { useLocale, useT } from '../i18n/LocaleContext';
import type { MessageKey } from '../i18n';
import type { Theme } from '../model/editions';
import { BevelButton } from './BevelButton';
import { HeroArt, InitBar } from './SplashArt';
import '../styles/splash.css';

/** Status lines shown in order, one per quarter of the boot time (English; the splash shows BOOT_MESSAGE_KEYS). */
export const BOOT_MESSAGES = [
  'Detecting 4x CD-ROM drive (D:)...',
  'Initializing procedural WebAudio synth...',
  'Verifying KeepMaze BFS solver...',
  'Mounting Expansion Packs...',
] as const;

/** The translation keys of BOOT_MESSAGES, in the same order. */
const BOOT_MESSAGE_KEYS: readonly MessageKey[] = ['boot_msg1', 'boot_msg2', 'boot_msg3', 'boot_msg4'];

export const BOOT_DURATION_MS = 10000;

/** Compact 2 x 2 spec strip under the title and edition banner: label and value keys. */
const SPECS: readonly [MessageKey, MessageKey][] = [
  ['boot_audioLabel', 'boot_audioValue'],
  ['boot_atlasLabel', 'boot_atlasValue'],
  ['boot_mazeLabel', 'boot_mazeValue'],
  ['boot_driveLabel', 'boot_driveValue'],
];

export interface BootSplashProps {
  /** Called once when the splash ends, by timer, click, Enter, Escape, or Skip. */
  onDone: () => void;
  /** Auto-advance delay in milliseconds. */
  delayMs?: number;
  /** The edition on show: it sets the subtitle. Defaults to Classic '97. */
  edition?: Theme;
}

/**
 * Stage 1: a compact boot plaque shown alone on the teal desktop. It advances
 * after 10 seconds, or at once on click, Enter, Escape, or Skip. Reduced motion
 * only simplifies the CSS animation. It never dismisses the splash.
 */
export function BootSplash({ onDone, delayMs = BOOT_DURATION_MS, edition = 'classic' }: BootSplashProps) {
  const locale = useLocale();
  const tr = useT();
  // A non-English splash states the shell's lang and dir (English adds nothing, so its page is unchanged).
  const subtitleLang = locale === 'en' ? {} : { lang: locale, dir: LOCALE_INFO[locale].dir };
  const finished = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const [step, setStep] = useState(0);

  /** The chime plays only for a user gesture, never for the auto-advance timer. */
  const finish = (userInitiated = false) => {
    if (finished.current) return;
    finished.current = true;
    if (userInitiated) playChime();
    doneRef.current();
  };

  useEffect(() => {
    const quarter = delayMs / BOOT_MESSAGES.length;
    const timer = window.setTimeout(() => finish(), delayMs);
    const ticker = window.setInterval(() => setStep((s) => Math.min(s + 1, BOOT_MESSAGES.length - 1)), quarter);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        finish(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(ticker);
      document.removeEventListener('keydown', onKey);
    };
  }, [delayMs]);

  return (
    <div className="boot-splash" onClick={() => finish(true)} {...subtitleLang}>
      <div className="boot-card" role="region" aria-label="DiscLore '97 boot splash">
        <div className="boot-card__frame">
          <div className="boot-hero">
            <HeroArt edition={edition} />
          </div>

          <div className="boot-titleblock">
            {/* Like the Home masthead: the name in ink, the year in burgundy. */}
            <h1 className="boot-title">
              DiscLore <span className="boot-title__year">'97</span>
            </h1>
            <p className="boot-subtitle" {...subtitleLang}>
              {tr(`home_eyebrow_${editionOf(edition).id}`)}
            </p>
            <p className="boot-seal">{tr('boot_seal')}</p>
          </div>

          <dl className="boot-specs">
            {SPECS.map(([label, value]) => (
              <div key={label} className="boot-specs__row">
                <dt>{tr(label)}</dt>
                <dd>{tr(value)}</dd>
              </div>
            ))}
          </dl>

          {/* The bottom of the card: the driver progress and its status, then the way in. */}
          <div className="boot-console">
            <InitBar durationSec={delayMs / 1000} step={step} message={tr(BOOT_MESSAGE_KEYS[step]!)} />
            <div className="boot-footer">
              <span className="boot-plaque__hint">{tr('boot_hint')}</span>
              <BevelButton
                data-demo="boot-skip"
                onClick={(e) => {
                  e.stopPropagation();
                  finish(true);
                }}
              >
                {tr('boot_skip')}
              </BevelButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}