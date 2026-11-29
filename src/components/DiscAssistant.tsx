import { useT } from '../i18n/LocaleContext';
import type { MessageKey } from '../i18n';
import { quoteQuery } from '../model/assistant';
import type { AssistantTip } from '../model/assistant';
import type { Theme } from '../model/editions';
import { BevelButton } from './BevelButton';
import '../styles/assistant.css';

export interface DiscAssistantProps {
  /** The edition on show: it picks the companion's artwork. */
  edition: Theme;
  /** Which one-liner to show. */
  tip: AssistantTip;
  /** The Pinpointer text, quoted on the Burn button of the no-match tip. */
  query?: string;
  /** Runs the tip's one-click action. */
  onAction: () => void;
  /** Hides the assistant (the caller saves the choice). */
  onDismiss: () => void;
  /** `top` keeps the bubble clear of a KeepMaze console strip at the bottom of the window. */
  placement?: 'bottom' | 'top';
}

const TIPS: Readonly<Record<AssistantTip, { text: MessageKey; action: MessageKey }>> = {
  burnFirst: { text: 'asst_burnFirst', action: 'asst_burnAction' },
  burnMore: { text: 'asst_burnMore', action: 'asst_burnAction' },
  welcomeBack: { text: 'asst_welcomeBack', action: 'mastery_continue' },
  noMatch: { text: 'asst_noMatch', action: 'asst_noMatchAction' },
  wrongDoor: { text: 'asst_wrongDoor', action: 'asst_wrongDoorAction' },
};

/** Pixel palette: every color is a shared token, so each edition recolors the sprite. */
const PALETTE: Readonly<Record<string, string>> = {
  X: 'var(--color-bevel-edge)',
  e: 'var(--color-bevel-edge)',
  l: 'var(--color-stone-light)',
  s: 'var(--color-stone)',
  w: 'var(--color-paper)',
  h: 'var(--color-bevel-shadow)',
  m: 'var(--color-crimson)',
  c: 'var(--color-crimson-light)',
  r: 'var(--color-crimson)',
  p: 'var(--color-parchment)',
  f: 'var(--color-forest)',
  y: 'var(--color-gold)',
  g: 'var(--color-gold-light)',
};

/** 16 x 16 sprites, one character per pixel. `.` is clear, `g` pixels are the ghost's flat glow. */
export const SPRITES: Readonly<Record<Theme, readonly string[]>> = {
  // Classic '97: a smiling CD-ROM buddy with a shine and a spindle hole.
  classic: [
    '.....XXXXXX.....',
    '...XXllllllXX...',
    '..XlwwllllllsX..',
    '.XlwwlllllllssX.',
    '.XllleellleelsX.',
    'XllllellllellssX',
    'XllllllXXlllsssX',
    'XlllllXhhXllsssX',
    'XllmlllXXlllmssX',
    '.XllmmmmmmmmssX.',
    '.XlllllllllsssX.',
    '..XlllllllsssX..',
    '...XXssssssXX...',
    '.....XXXXXX.....',
    '....XX....XX....',
    '...XXX....XXX...',
  ],
  // Haunted Edition: a cheeky ghost with an "O" boo mouth and a ring of flat glowing pixels.
  haunted: [
    '....gg.gg.gg....',
    '.g...XXXXXX...g.',
    '....XwwwwwwX....',
    '...XwwwwwwwwX...',
    '..XwwXXwwXXwwX..',
    '..XwwXXwwXXwwX..',
    'g.XwwwwwwwwwwX.g',
    '..XwwwwmmwwwwX..',
    '..XwwwwmmwwwwX..',
    '..XwwwwwwwwwwX..',
    '..XwwwwwwwwwwX..',
    '..XwwwwwwwwwwX..',
    '..XwwXwwwwXwwX..',
    '..XwX.XwwX.XwX..',
    '..XX...XX...XX..',
    '.g.....g.....g..',
  ],
  // Christmas Edition: a festive elf with a star, a pompom hat, rosy cheeks, and gold buttons.
  christmas: [
    '........yy......',
    '.......rrr......',
    '......rrrrr.....',
    '.....rrrrrrr.ww.',
    '....wwwwwwwwwww.',
    '....XppppppppX..',
    '....XpXppppXpX..',
    '....XppppppppX..',
    '....XpcppppcpX..',
    '....XppmmmmppX..',
    '.....XppppppX...',
    '....fffffffff...',
    '...ffyffffyfff..',
    '...fffffffffff..',
    '....XX....XX....',
    '...XXX....XXX...',
  ],
};

/** Flat pixel art: one crisp square per lit pixel, no curves, no gradients. */
export function AssistantSprite({ edition }: { edition: Theme }) {
  const rows = SPRITES[edition];
  return (
    <svg
      className="disc-assistant__art"
      viewBox="0 0 16 16"
      width={48}
      height={48}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      data-sprite={edition}
    >
      {rows.flatMap((row, y) =>
        Array.from(row).map((ch, x) =>
          ch === '.' ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={PALETTE[ch]}
              className={ch === 'g' ? 'disc-assistant__glow' : undefined}
            />
          ),
        ),
      )}
    </svg>
  );
}

/**
 * The Disc Assistant: a small 1997 companion in the inline-end corner of the desktop. It shows one
 * short, playful line about where the reader is, always with one button for the next step. The close
 * button hides it until Help > Disc Assistant turns it back on.
 */
export function DiscAssistant({ edition, tip, query = '', onAction, onDismiss, placement = 'bottom' }: DiscAssistantProps) {
  const tr = useT();
  const { text, action } = TIPS[tip];
  return (
    <aside className="disc-assistant" aria-label={tr('asst_title')} data-edition={edition} data-tip={tip} data-placement={placement} data-demo="assistant">
      <div className="disc-assistant__sprite">
        <AssistantSprite edition={edition} />
      </div>
      <div className="disc-assistant__bubble">
        <BevelButton className="disc-assistant__close" data-demo="assistant-close" aria-label={tr('asst_close')} title={tr('asst_close')} onClick={onDismiss}>
          <span aria-hidden="true">{'\u00d7'}</span>
        </BevelButton>
        <p className="disc-assistant__text" aria-live="polite">
          {tr(text)}
        </p>
        <BevelButton
          className="disc-assistant__action"
          data-demo="assistant-action"
          onClick={onAction}
        >
          {tr(action, { query: quoteQuery(query) })}
        </BevelButton>
      </div>
    </aside>
  );
}
