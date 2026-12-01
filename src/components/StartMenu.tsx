import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { playClick, playSpinUp } from '../audio/audio';
import { EDITIONS, THEMES } from '../model/editions';
import type { Theme } from '../model/editions';
import type { DiscManifest } from '../model/manifest';
import { useT } from '../i18n/LocaleContext';
import { PixelIcon } from './PixelIcon';
import type { IconName } from './PixelIcon';
import '../styles/taskbar.css';

/** What the Start menu can do. An action that is left out is dimmed. */
export interface StartMenuActions {
  onBurnNew?: () => void;
  onMountImage?: () => void;
  /** Saves every disclore97.* progress key to a .json file. */
  onExportProgress?: () => void;
  /** Restores progress from a .json file chosen by the user. */
  onImportProgress?: () => void;
  onOpenDictionary?: () => void;
  onTour?: () => void;
  onFlashcards?: () => void;
  /** Opens the Keyboard Shortcuts dialog. */
  onOpenShortcuts?: () => void;
  onOpenReadMe?: () => void;
  onReplaySplash?: () => void;
  /** Picks an edition. With theme, the Settings flyout shows which one is on. */
  onSetTheme?: (theme: Theme) => void;
  theme?: Theme;
  /** Whether the built-in demo discs are mounted. */
  demoDiscs?: boolean;
  /** Turns the built-in demo discs on or off. Omit to hide the Demo Discs item. */
  onToggleDemoDiscs?: (on: boolean) => void;
  /** Opens Display Properties (Change Wallpaper). */
  onDisplayProperties?: () => void;
  /** Opens the Language dialog. */
  onLanguage?: () => void;
  /** Whether the Disc Assistant is on. */
  assistantOn?: boolean;
  /** Turns the Disc Assistant on or off. Omit to hide the item. */
  onToggleAssistant?: (on: boolean) => void;
  /** Whether Dark Mode is on. */
  darkMode?: boolean;
  /** Turns Dark Mode on or off. Omit to hide the item. */
  onToggleDarkMode?: (dark: boolean) => void;
  /** Shows the browser's install prompt. Given only while the browser offers one, so the item hides once installed. */
  onInstallApp?: () => void;
}

export interface StartMenuProps extends StartMenuActions {
  discs: DiscManifest[];
  onOpenDisc: (discId: string) => void;
  onCloseAll: () => void;
  /** Closes the menu and returns the focus to the Start button. */
  onClose: () => void;
}

/** The three flyouts. Each opens beside its row: to the right, or to the left in a right-to-left shell. */
export type StartFlyout = 'discs' | 'study' | 'settings';
type Open = StartFlyout | null;

/** Space kept between a flyout and the top of the screen or the taskbar, in pixels. */
const FLYOUT_MARGIN = 4;

/**
 * The Win95 Start menu: a vertical "DiscLore 97" strip beside a short list of rows. Discs, Study
 * Tools, and Settings open flyouts beside the menu, on hover, click or tap, or the arrow key that
 * points into them (Right, or Left right to left). The other arrow key, or Escape, closes a flyout
 * and returns to its row. Up and Down move through the rows, Enter or Space runs an item, and
 * Escape on the main list closes the menu.
 */
export function StartMenu({
  discs,
  onOpenDisc,
  onCloseAll,
  onClose,
  onBurnNew,
  onMountImage,
  onExportProgress,
  onImportProgress,
  onOpenDictionary,
  onTour,
  onFlashcards,
  onOpenShortcuts,
  onOpenReadMe,
  onReplaySplash,
  onSetTheme,
  theme = 'classic',
  demoDiscs = true,
  onToggleDemoDiscs,
  onDisplayProperties,
  onLanguage,
  assistantOn = true,
  onToggleAssistant,
  darkMode = false,
  onToggleDarkMode,
  onInstallApp,
}: StartMenuProps) {
  const tr = useT();
  const [open, setOpen] = useState<Open>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  /** Set when the keyboard opened a flyout, so its first item takes the focus once it renders. */
  const focusInto = useRef(false);

  // Open with the first item focused, so the keyboard works at once.
  useEffect(() => {
    rootRef.current?.querySelector<HTMLElement>('[role^="menuitem"]:not([disabled])')?.focus();
  }, []);

  // Keep an open flyout on screen: shift it up so it ends above the taskbar, and never past the top.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const fly = root?.querySelector<HTMLElement>('.startmenu__sub');
    if (!root || !fly) return;
    fly.style.removeProperty('inset-block-start');
    fly.style.removeProperty('max-block-size');
    // Only a side flyout needs moving. On a narrow phone it opens inline, inside the scrolling menu.
    if (getComputedStyle(fly).position === 'absolute') {
      const limit = root.getBoundingClientRect().bottom;
      const box = fly.getBoundingClientRect();
      const tooLow = box.bottom - limit;
      if (tooLow > 0) {
        const shift = Math.min(tooLow, Math.max(0, box.top - FLYOUT_MARGIN));
        const base = parseFloat(getComputedStyle(fly).insetBlockStart) || 0;
        fly.style.setProperty('inset-block-start', `${base - shift}px`);
        if (tooLow > shift) fly.style.setProperty('max-block-size', `${Math.max(120, box.height - (tooLow - shift))}px`);
      }
    }
    if (focusInto.current) {
      focusInto.current = false;
      fly.querySelector<HTMLElement>('[role^="menuitem"]:not([disabled])')?.focus();
    }
  }, [open]);

  /** Runs an action: click sound, close the menu, then the action. */
  const run = (fn?: () => void) => () => {
    if (!fn) return;
    playClick();
    onClose();
    fn();
  };

  const closeFlyout = () => {
    const owner = open ? rootRef.current?.querySelector<HTMLElement>(`[data-flyout="${open}"]`) : null;
    setOpen(null);
    owner?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const items = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([disabled])') ?? []);
    const inSub = target.closest('.startmenu__sub') !== null;
    // Right to left, a flyout opens toward the left (its arrow is mirrored), so the open and close keys swap.
    const rtl = rootRef.current ? getComputedStyle(rootRef.current).direction === 'rtl' : false;
    const openKey = rtl ? 'ArrowLeft' : 'ArrowRight';
    const closeKey = rtl ? 'ArrowRight' : 'ArrowLeft';
    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        if (inSub) closeFlyout();
        else onClose();
        break;
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        // Stay inside the open flyout while the focus is in it, and on the main rows otherwise.
        const sub = target.closest('.startmenu__sub');
        const scope = inSub ? items.filter((i) => i.closest('.startmenu__sub') === sub) : items.filter((i) => !i.closest('.startmenu__sub'));
        const list = scope.length > 0 ? scope : items;
        const i = list.indexOf(target);
        const next = e.key === 'ArrowDown' ? (i + 1) % list.length : (i - 1 + list.length) % list.length;
        list[next]?.focus();
        break;
      }
      case 'Home':
      case 'End': {
        e.preventDefault();
        const sub = target.closest('.startmenu__sub');
        const scope = inSub ? items.filter((i) => i.closest('.startmenu__sub') === sub) : items.filter((i) => !i.closest('.startmenu__sub'));
        (e.key === 'Home' ? scope[0] : scope[scope.length - 1])?.focus();
        break;
      }
      case openKey: {
        const key = target.getAttribute('data-flyout') as Open;
        if (key && !inSub) {
          e.preventDefault();
          focusInto.current = true;
          if (open === key) {
            rootRef.current?.querySelector<HTMLElement>('.startmenu__sub [role^="menuitem"]:not([disabled])')?.focus();
            focusInto.current = false;
          } else setOpen(key);
        }
        break;
      }
      case closeKey:
        if (inSub) {
          e.preventDefault();
          closeFlyout();
        }
        break;
    }
  };

  /** A mouse moving onto a row opens its flyout, or closes the open one. Touch opens on tap instead. */
  const hover = (key: Open) => (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    setOpen((o) => (o === key ? o : key));
  };

  const item = (label: string, icon: IconName, fn: (() => void) | undefined, hint?: string, demo?: string, size: 16 | 32 = 32) => (
    <button
      type="button"
      role="menuitem"
      className="startmenu__item"
      data-demo={demo}
      disabled={fn === undefined}
      onClick={run(fn)}
      title={hint}
    >
      <PixelIcon name={icon} size={size} />
      <span>{label}</span>
    </button>
  );

  /** A plain top-level row: hovering it closes any open flyout, as in Windows 95. */
  const row = (node: ReactNode, key: string) => (
    <div key={key} className="startmenu__row" onPointerEnter={hover(null)}>
      {node}
    </div>
  );

  const check = (on: boolean) => (
    <span className="startmenu__check startmenu__check--wide" aria-hidden="true">
      {on ? '\u2713' : ''}
    </span>
  );

  /** A top-level row with a flyout beside it. */
  const group = (key: StartFlyout, label: string, icon: IconName, demo: string, body: ReactNode) => (
    <div className="startmenu__group" onPointerEnter={hover(key)}>
      <button
        type="button"
        role="menuitem"
        className="startmenu__item"
        aria-haspopup="menu"
        aria-expanded={open === key}
        data-flyout={key}
        data-demo={demo}
        // As in Windows 95, a click opens the flyout and never closes it. A mouse has usually opened it
        // already on the way in, so a toggle would shut it again under the pointer.
        onClick={() => {
          if (open !== key) playClick();
          setOpen(key);
        }}
      >
        <PixelIcon name={icon} size={32} />
        <span>{label}</span>
        <span className="startmenu__arrow" aria-hidden="true">
          {'\u25BA'}
        </span>
      </button>
      {open === key ? (
        <div className="startmenu__sub" role="menu" aria-label={label} data-flyout-menu={key}>
          {body}
        </div>
      ) : null}
    </div>
  );

  const sep = <div className="startmenu__sep" role="separator" />;

  return (
    <div ref={rootRef} className="startmenu" role="menu" aria-label="Start menu" onKeyDown={onKeyDown}>
      <div className="startmenu__banner" aria-hidden="true">
        <span>DiscLore 97</span>
      </div>
      <div className="startmenu__items">
        {group(
          'discs',
          tr('start_discs'),
          'cd',
          'start-discs',
          <>
            <div className="startmenu__list" role="group" aria-label={tr('start_mountedDiscs')}>
              {discs.length === 0 ? <p className="startmenu__empty">No discs are mounted.</p> : null}
              {discs.map((d) => (
                <button
                  key={d.disc_id}
                  type="button"
                  role="menuitem"
                  className="startmenu__item"
                  onClick={run(() => {
                    playSpinUp();
                    onOpenDisc(d.disc_id);
                  })}
                >
                  <PixelIcon name="cd" size={16} />
                  <span>{d.title}</span>
                </button>
              ))}
            </div>
            {sep}
            {item(tr('start_burn'), 'cd', onBurnNew, undefined, 'open-burn', 16)}
            {item(tr('start_mount'), 'cd', onMountImage, undefined, undefined, 16)}
          </>,
        )}
        {group(
          'study',
          tr('start_study'),
          'book',
          'start-study',
          <>
            {item(tr('start_dictionary'), 'book', onOpenDictionary, undefined, undefined, 16)}
            {item(tr('start_tour'), 'castle', onTour, undefined, undefined, 16)}
            {item(tr('start_flashcards'), 'key', onFlashcards, undefined, undefined, 16)}
            {item(tr('start_shortcuts'), 'notepad', onOpenShortcuts, undefined, 'open-shortcuts', 16)}
            {sep}
            {item(tr('start_exportProgress'), 'notepad', onExportProgress, undefined, undefined, 16)}
            {item(tr('start_importProgress'), 'notepad', onImportProgress, undefined, undefined, 16)}
          </>,
        )}
        {group(
          'settings',
          tr('start_settings'),
          'computer',
          'start-settings',
          <>
            {item(tr('start_display'), 'computer', onDisplayProperties, undefined, 'open-display', 16)}
            {item(tr('start_language'), 'book', onLanguage, undefined, 'open-language', 16)}
            {onSetTheme ? (
              <>
                {sep}
                <div className="startmenu__radios" role="group" aria-label={tr('start_edition')}>
                  {THEMES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="menuitemradio"
                      aria-checked={t === theme}
                      data-demo={`theme-${t === 'classic' ? 'classic97' : t}`}
                      className="startmenu__item"
                      onClick={run(() => onSetTheme(t))}
                    >
                      <span className="startmenu__check startmenu__check--wide" aria-hidden="true">
                        {t === theme ? '\u2022' : ''}
                      </span>
                      <span>{EDITIONS[t].name}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            {onToggleDemoDiscs || onToggleAssistant ? sep : null}
            {onToggleDemoDiscs ? (
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={demoDiscs}
                className="startmenu__item"
                title="Show or hide the four built-in demo discs"
                onClick={run(() => onToggleDemoDiscs(!demoDiscs))}
              >
                {check(demoDiscs)}
                <span>{tr('start_demo')}</span>
              </button>
            ) : null}
            {onToggleAssistant ? (
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={assistantOn}
                className="startmenu__item"
                data-demo="assistant-toggle"
                title={tr('asst_show')}
                onClick={run(() => onToggleAssistant(!assistantOn))}
              >
                {check(assistantOn)}
                <span>{tr('asst_title')}</span>
              </button>
            ) : null}
            {onToggleDarkMode ? (
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={darkMode}
                className="startmenu__item"
                data-demo="dark-mode-toggle"
                onClick={run(() => onToggleDarkMode(!darkMode))}
              >
                {check(darkMode)}
                <span>{tr('dp_darkMode')}</span>
              </button>
            ) : null}
          </>,
        )}
        {row(sep, 'sep-1')}
        {row(item(tr('start_readme'), 'notepad', onOpenReadMe), 'readme')}
        {row(item(tr('start_replay'), 'key', onReplaySplash), 'replay')}
        {onInstallApp ? row(item(tr('start_install'), 'computer', onInstallApp, tr('start_installTitle'), 'install-app'), 'install') : null}
        {row(sep, 'sep-2')}
        {row(item(tr('start_closeAll'), 'key', onCloseAll), 'close-all')}
      </div>
    </div>
  );
}
