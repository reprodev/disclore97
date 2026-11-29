import { useId, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { playClick } from '../audio/audio';
import { discOrigin, originClassName } from '../library/discOrigin';
import type { DiscManifest } from '../model/manifest';
import type { DiscProgress } from '../model/mastery';
import { useLocale, useT } from '../i18n/LocaleContext';
import { discTextAttrs, LANGUAGE_NAMES, toWikiLanguage } from '../model/languages';
import { BevelButton } from './BevelButton';
import { discMeta } from './ExpansionPackList';
import { PixelIcon } from './PixelIcon';
import { emblemFor } from './discEmblems';
import { prebakedDiscs } from '../discs';
import '../styles/home.css';

export type PackFilter = 'all' | 'builtin' | 'burned';

export interface PackShelfProps {
  discs: DiscManifest[];
  /** Ids of burned or mounted discs. Everything else counts as Built-In. */
  removableIds?: ReadonlySet<string>;
  onPick: (discId: string) => void;
  /** Exports a burned disc as a .json disc image. Omit to hide the Save .json button. */
  onSaveDiscImage?: (disc: DiscManifest) => void;
  /** Removes a burned disc from the library. Omit to hide the Eject button. */
  onRemoveDisc?: (discId: string) => void;
  /** Burns a sample disc about a topic. When given, the empty Burned CD-Rs tab offers three quick-start buttons. */
  onBurnSample?: (topic: string) => void;
  /** The sample burns to offer. Defaults to the Classic '97 list. */
  sampleBurns?: readonly { label: string; topic: string }[];
  /** Whether the built-in demo discs are mounted. */
  demoDiscs?: boolean;
  /** Turns the built-in demo discs on or off. When given, a Demo Discs checkbox sits beside the tabs. */
  onToggleDemoDiscs?: (on: boolean) => void;
  /** Opens the Burn dialog, offered when the shelf is empty. */
  onBurnNew?: () => void;
  /** Opens the file picker for a .json disc image, offered when the shelf is empty. */
  onMountImage?: () => void;
  /** Each disc's progress. A card with an entry shows an articles-read badge, and a stamp once its KeepMaze is won. */
  progress?: ReadonlyMap<string, DiscProgress>;
}

/** How many demo discs ship with the app, for the checkbox label. */
const DEMO_DISC_COUNT = prebakedDiscs.length;

/** Quick-start burns offered while the library has no burned discs: a button label and the topic to look up. */
export const SAMPLE_BURNS: readonly { label: string; topic: string }[] = [
  { label: 'Burn Sample: Halloween', topic: 'Halloween' },
  { label: 'Burn Sample: Gothic fiction', topic: 'Gothic fiction' },
  { label: 'Burn Sample: CD-ROM', topic: 'CD-ROM' },
];


const TABS: readonly PackFilter[] = ['all', 'builtin', 'burned'];

/**
 * The Expansion Packs shelf: Win95 folder tabs (All, Built-In, Burned CD-Rs) above a sunken
 * scrolling shelf with a compact two-column grid of disc cards. Each card has an origin tag,
 * and burned discs add Save .json and Eject buttons.
 */
export function PackShelf({
  discs,
  removableIds,
  onPick,
  onSaveDiscImage,
  onRemoveDisc,
  onBurnSample,
  sampleBurns = SAMPLE_BURNS,
  demoDiscs = true,
  onToggleDemoDiscs,
  onBurnNew,
  onMountImage,
  progress,
}: PackShelfProps) {
  const tr = useT();
  const locale = useLocale();
  const [filter, setFilter] = useState<PackFilter>('all');
  const uid = useId();
  const isBurned = (d: DiscManifest) => removableIds?.has(d.disc_id) ?? false;

  const burnedCount = discs.filter(isBurned).length;
  const counts: Record<PackFilter, number> = {
    all: discs.length,
    builtin: discs.length - burnedCount,
    burned: burnedCount,
  };
  const labels: Record<PackFilter, string> = {
    all: `All (${counts.all})`,
    builtin: `Built-In (${counts.builtin})`,
    burned: `Burned CD-Rs (${counts.burned})`,
  };

  const shown = discs.filter((d) => (filter === 'all' ? true : filter === 'burned' ? isBurned(d) : !isBurned(d)));

  const choose = (next: PackFilter) => {
    if (next !== filter) playClick();
    setFilter(next);
  };

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const edge = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : null;
    if (step === 0 && edge === null) return;
    e.preventDefault();
    const next = TABS[edge ?? (i + step + TABS.length) % TABS.length]!;
    choose(next);
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  };

  const turnOnDemo =
    onToggleDemoDiscs && !demoDiscs ? (
      <BevelButton className="pack-sample" onClick={() => onToggleDemoDiscs(true)}>
        Turn On Demo Discs
      </BevelButton>
    ) : null;

  return (
    <div className="pack-tabs-area">
      <div className="pack-tabs-bar">
        <div className="pack-tabs" role="tablist" aria-label="Expansion Pack filter">
          {TABS.map((t, i) => (
            <button
              key={t}
              id={`${uid}-tab-${t}`}
              type="button"
              role="tab"
              className="pack-tab"
              aria-selected={filter === t}
              aria-controls={`${uid}-panel`}
              tabIndex={filter === t ? 0 : -1}
              data-active={filter === t ? 'true' : 'false'}
              onClick={() => choose(t)}
              onKeyDown={(e) => onTabKeyDown(e, i)}
            >
              {labels[t]}
            </button>
          ))}
        </div>
        {onToggleDemoDiscs ? (
          <label className="win95-check pack-demo" title="Show or hide the built-in demo discs. Your burned and mounted discs stay.">
            <input
              type="checkbox"
              className="win95-check__box"
              checked={demoDiscs}
              onChange={(e) => {
                playClick();
                onToggleDemoDiscs(e.target.checked);
              }}
            />
            <span className="win95-check__label">{`Demo Discs (${DEMO_DISC_COUNT} Built-In)`}</span>
          </label>
        ) : null}
      </div>
      <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${filter}`} className="pack-shelf">
        {shown.length === 0 ? (
          <div className="pack-shelf__empty">
            <p className="home__empty pack-shelf__message">
              {filter === 'burned'
                ? 'No burned CD-Rs yet. Burn a new disc, or mount a saved disc image.'
                : filter === 'builtin' && !demoDiscs
                  ? 'The Demo Discs are turned off.'
                  : 'No discs are available.'}
            </p>
            {filter !== 'burned' && discs.length === 0 && (onBurnNew || onMountImage || turnOnDemo) ? (
              <>
                <p className="home__empty pack-shelf__message">
                  {turnOnDemo
                    ? 'Burn a new disc, mount a saved disc image, or turn the Demo Discs back on.'
                    : 'Burn a new disc, or mount a saved disc image.'}
                </p>
                <div className="pack-samples" role="group" aria-label="Get started">
                  {onBurnNew ? (
                    <BevelButton className="pack-sample" onClick={onBurnNew}>
                      Burn New CD-R Disc...
                    </BevelButton>
                  ) : null}
                  {onMountImage ? (
                    <BevelButton className="pack-sample" onClick={onMountImage}>
                      Mount Disc Image (.json)...
                    </BevelButton>
                  ) : null}
                  {turnOnDemo}
                </div>
              </>
            ) : filter === 'builtin' && turnOnDemo ? (
              <div className="pack-samples" role="group" aria-label="Demo Discs">
                {turnOnDemo}
              </div>
            ) : null}
            {filter === 'burned' && onBurnSample ? (
              <div className="pack-samples" role="group" aria-label="Sample burns">
                {sampleBurns.map((s) => (
                  <BevelButton key={s.topic} className="pack-sample" onClick={() => onBurnSample(s.topic)}>
                    {s.label}
                  </BevelButton>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <ul className="pack-grid" aria-label="Discs">
            {shown.map((disc) => {
              const burned = isBurned(disc);
              const origin = discOrigin(disc, !burned);
              const meta = discMeta(disc, tr);
              const done = progress?.get(disc.disc_id);
              // A disc in another language than the shell gets a code tag, so a mixed shelf reads at a glance.
              const language = toWikiLanguage(disc.language);
              return (
                <li key={disc.disc_id} className="pack-tile" data-origin={origin}>
                  <BevelButton className="pack-tile__open" onClick={() => onPick(disc.disc_id)}>
                    <span className="pack-card__emblem">
                      <PixelIcon name={emblemFor(disc.disc_id)} size={32} />
                    </span>
                    <span className="disc-text" {...discTextAttrs(disc.language, locale)}>
                      <span className="disc-title">{disc.title}</span>
                      <span className="disc-tagline">{disc.tagline}</span>
                      <span className="pack-card__meta" title={meta}>
                        {meta}
                      </span>
                    </span>
                  </BevelButton>
                  <div className="pack-tile__foot">
                    <span className="pack-tile__tags">
                      <span className={`pack-badge ${originClassName(origin)}`} data-origin={origin}>
                        {origin}
                      </span>
                      {language !== locale ? (
                        <span className="pack-badge pack-badge--lang" data-lang={language} title={tr('pack_langTitle', { language: LANGUAGE_NAMES[language] })}>
                          <span aria-hidden="true">{language.toUpperCase()}</span>
                          <span className="pack-badge__name">{tr('pack_langTitle', { language: LANGUAGE_NAMES[language] })}</span>
                        </span>
                      ) : null}
                      {done ? (
                        <span className="pack-progress" title={tr('badge_label')}>
                          <span className="pack-progress__read" data-complete={done.total > 0 && done.read >= done.total ? 'true' : 'false'}>
                            {tr('badge_read', { n: done.read, total: done.total })}
                          </span>
                          {done.cleared ? <span className="pack-progress__stamp">{tr('badge_cleared')}</span> : null}
                        </span>
                      ) : null}
                    </span>
                    {burned ? (
                      <span className="pack-tile__actions">
                        {onSaveDiscImage ? (
                          <BevelButton
                            className="pack-mini"
                            title={tr('pack_saveTitle', { title: disc.title })}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSaveDiscImage(disc);
                            }}
                          >
                            {tr('pack_save')}
                          </BevelButton>
                        ) : null}
                        {onRemoveDisc ? (
                          <BevelButton
                            className="pack-mini"
                            title={tr('pack_ejectTitle', { title: disc.title })}
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveDisc(disc.disc_id);
                            }}
                          >
                            {tr('pack_eject')}
                          </BevelButton>
                        ) : null}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
