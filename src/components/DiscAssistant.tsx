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
  /**
   * `bottom` floats in the desktop corner, `top` keeps the bubble clear of a KeepMaze console strip, and
   * `docked` sits in the flow of the Home window's left column, so it covers nothing on Home.
   */
  placement?: 'bottom' | 'top' | 'docked';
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
  // The mortarboard's own colours.
  o: 'var(--color-cap-outline)',
  n: 'var(--color-cap)',
  d: 'var(--color-cap-band)',
  t: 'var(--color-tassel)',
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
    '................',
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
    '................',
    '................',
    '................',
    '................',
    '...wwwwwwwwww...',
    '...XppppppppX...',
    '...XpXppppXpX...',
    '...XppppppppX...',
    '...XpcppppcpX...',
    '...XppmmmmppX...',
    '....XppppppX....',
    '...ffffffffff...',
    '..ffyffffffyff..',
    '..ffffffffffff..',
    '....XX....XX....',
    '...XXX....XXX...',
  ],
};

/**
 * The graduation mortarboard, 16 x 6: a flat navy board with a black pixel outline and a gold button,
 * an ink cap band, and a gold tassel hanging off the right-hand edge. `o` outline, `n` board, `d` band, `t` gold.
 */
export const MORTARBOARD: readonly string[] = [
  '.ooooooooooooo..',
  'onnnnnnttnnnnnot',
  '.ooooooooooooo.t',
  '....oddddddo...t',
  '....oddddddo..tt',
  '.....oooooo...tt',
];

/** The Christmas cap adds a sprig of holly on the board. */
const MORTARBOARD_CHRISTMAS: readonly string[] = [MORTARBOARD[0]!, 'onfrfnnttnnnnnot', ...MORTARBOARD.slice(2)];

/** The row the cap's top sits on, per edition: its band rests on the top of each character's head. */
export const HAT_TOP: Readonly<Record<Theme, number>> = { classic: -6, haunted: -5, christmas: -2 };

/** Rows above the 16 x 16 sprite that the canvas keeps for the tallest hat, so every edition is the same size. */
const HEADROOM = 6;

/** One crisp square per lit pixel of a character grid, from the given row. */
function pixels(rows: readonly string[], top: number, prefix: string) {
  return rows.flatMap((row, y) =>
    Array.from(row).map((ch, x) =>
      ch === '.' ? null : (
        <rect
          key={`${prefix}${x}-${y}`}
          x={x}
          y={top + y}
          width={1}
          height={1}
          fill={PALETTE[ch]}
          className={ch === 'g' ? 'disc-assistant__glow' : ch === 't' ? 'disc-assistant__tassel' : undefined}
        />
      ),
    ),
  );
}

/** Flat pixel art: one crisp square per lit pixel, no curves, no gradients. The character wears a mortarboard. */
export function AssistantSprite({ edition }: { edition: Theme }) {
  const rows = SPRITES[edition];
  return (
    <svg
      className="disc-assistant__art"
      viewBox={`0 -${HEADROOM} 16 ${16 + HEADROOM}`}
      width={48}
      height={(16 + HEADROOM) * 3}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      data-sprite={edition}
    >
      {pixels(rows, 0, '')}
      <g className="disc-assistant__hat" data-part="mortarboard">
        {pixels(edition === 'christmas' ? MORTARBOARD_CHRISTMAS : MORTARBOARD, HAT_TOP[edition], 'hat-')}
      </g>
    </svg>
  );
}

/**
 * The Disc Assistant: a small 1997 companion. On Home it is docked inside the Home window under Did
 * You Know; elsewhere it floats in the inline-end corner of the desktop. It shows one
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
        <BevelButton className="disc-assistant__close" data-demo="assistant-close" aria-label={tr('asst_close')} title={tr('asst_closeTitle')} onClick={onDismiss}>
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
