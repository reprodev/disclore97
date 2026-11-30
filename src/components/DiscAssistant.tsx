import type { ReactElement } from 'react';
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

/** A token colour for an SVG fill or stroke. Every colour is a shared token, so each edition recolours the art. */
const C = (token: string) => `var(--color-${token})`;

/** The mascot's canvas: a 56 x 56 square, the same in every edition. */
export const ASSISTANT_VIEWBOX = '0 0 56 56';
/** Where every character's head starts, and where the mortarboard's band ends: the cap overlaps the head by 1. */
export const HEAD_TOP = 19;
export const CAP_BASE = 20;

const OUTLINE = { stroke: C('bevel-edge'), strokeWidth: 1.5, strokeLinejoin: 'miter' as const };

/** A wedge of the disc, from the hub out to just inside the rim: the banded 256-colour CD shine. */
function wedge(cx: number, cy: number, r: number, from: number, to: number, fill: string, key: string) {
  const at = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  };
  return <polygon key={key} points={`${cx},${cy} ${at(from)} ${at((from + to) / 2)} ${at(to)}`} fill={fill} />;
}

/** The mortarboard every edition wears: a navy board, an ink band on the head, and a gold tassel that sways. */
function Mortarboard({ holly = false }: { holly?: boolean }) {
  return (
    <g className="disc-assistant__hat" data-part="mortarboard">
      <polygon points={`19,14 33,14 32,${CAP_BASE} 20,${CAP_BASE}`} fill={C('cap-band')} stroke={C('cap-outline')} strokeWidth={1} />
      {/* The board, with a dark front edge for its thickness. */}
      <polygon points="8,11 26,17 44,11 44,12.6 26,18.6 8,12.6" fill={C('cap-outline')} />
      <polygon points="8,11 26,5 44,11 26,17" fill={C('cap')} stroke={C('cap-outline')} strokeWidth={1.25} />
      <circle cx={26} cy={11} r={1.4} fill={C('tassel')} stroke={C('cap-outline')} strokeWidth={0.6} />
      <polyline points="26,11 40,13.4" fill="none" stroke={C('tassel')} strokeWidth={1.2} />
      <g className="disc-assistant__tassel" data-part="tassel">
        <line x1={40} y1={13.4} x2={40} y2={21.5} stroke={C('tassel')} strokeWidth={1.2} />
        <polygon points="38.5,21 41.5,21 42.2,26.5 37.8,26.5" fill={C('tassel')} stroke={C('cap-outline')} strokeWidth={0.6} />
      </g>
      {holly ? (
        <g data-part="holly">
          <polygon points="18.5,17 21,15.2 23.5,17 21,18.8" fill={C('forest')} stroke={C('bevel-edge')} strokeWidth={0.6} />
          <polygon points="22.5,16.4 25,14.6 27.5,16.4 25,18.2" fill={C('forest-light')} stroke={C('bevel-edge')} strokeWidth={0.6} />
          <circle cx={23} cy={18.2} r={1.1} fill={C('crimson')} stroke={C('bevel-edge')} strokeWidth={0.5} />
          <circle cx={24.9} cy={18.8} r={1.1} fill={C('crimson-light')} stroke={C('bevel-edge')} strokeWidth={0.5} />
        </g>
      ) : null}
    </g>
  );
}

/** Two eyes with a glint, grouped so they can blink together. */
function Eyes({ x1, x2, y, look = 0.6 }: { x1: number; x2: number; y: number; look?: number }) {
  return (
    <g className="disc-assistant__eyes" data-part="eyes">
      {[x1, x2].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={2.6} ry={3.2} fill={C('paper')} stroke={C('bevel-edge')} strokeWidth={0.8} />
          <circle cx={x + look} cy={y + 0.6} r={1.35} fill={C('ink')} />
          <circle cx={x + look + 0.5} cy={y - 0.2} r={0.45} fill={C('paper')} />
        </g>
      ))}
    </g>
  );
}

/** The CD-ROM body shared by Classic '97 and Christmas: a silver disc with banded shine, a hub nose, and feet. */
function DiscBody() {
  const cx = 26;
  const cy = 35;
  const r = 16;
  return (
    <>
      {/* A hard offset shadow, the same shape 2px down and across: no blur. */}
      <circle cx={cx + 2} cy={cy + 2} r={r} fill={C('bevel-shadow')} />
      <ellipse cx={21} cy={52.6} rx={3.2} ry={1.7} fill={C('crimson-dark')} stroke={C('bevel-edge')} strokeWidth={0.8} />
      <ellipse cx={31} cy={52.6} rx={3.2} ry={1.7} fill={C('crimson-dark')} stroke={C('bevel-edge')} strokeWidth={0.8} />
      <circle cx={cx} cy={cy} r={r} fill={C('surface')} data-part="body" />
      {wedge(cx, cy, r - 0.8, 205, 235, C('bevel-hi'), 'w1')}
      {wedge(cx, cy, r - 0.8, 300, 322, C('sky-light'), 'w2')}
      {wedge(cx, cy, r - 0.8, 150, 168, C('gold-light'), 'w3')}
      {wedge(cx, cy, r - 0.8, 25, 45, C('sky-light'), 'w4')}
      <circle cx={cx} cy={cy} r={r} fill="none" {...OUTLINE} />
      <circle cx={cx} cy={cy} r={5.4} fill={C('stone')} stroke={C('bevel-edge')} strokeWidth={1} />
      <circle cx={cx} cy={cy} r={2} fill={C('bevel-shadow')} stroke={C('bevel-edge')} strokeWidth={0.6} />
    </>
  );
}

/** Classic '97: the smiling CD-ROM buddy with a tiny magnifying glass. */
function ClassicBuddy() {
  return (
    <>
      <DiscBody />
      <Eyes x1={20} x2={32} y={28} />
      <path d="M19.5 40.5 Q26 46 32.5 40.5" fill="none" stroke={C('ink')} strokeWidth={1.4} />
      <g data-part="magnifier">
        <path d="M41.6 38.5 Q45 41.5 47.6 41.8" fill="none" stroke={C('bevel-edge')} strokeWidth={1.4} />
        <line x1={49.4} y1={42.4} x2={53.2} y2={46.4} stroke={C('wood-dark')} strokeWidth={2.4} strokeLinecap="square" />
        <circle cx={46.6} cy={38.4} r={4.6} fill={C('sky-light')} stroke={C('bevel-edge')} strokeWidth={1.3} />
        <polygon points="44.4,36.6 46.2,35.2 46.8,36 45,37.4" fill={C('bevel-hi')} />
      </g>
    </>
  );
}

const GHOST = 'M12 33 A14 14 0 0 1 40 33 V50 L35.33 46.5 L30.67 50 L26 46.5 L21.33 50 L16.67 46.5 L12 50 Z';

/** Haunted Edition: a cheeky shaded ghost with a flat halo and a tiny glowing lantern. */
function HauntedGhost() {
  return (
    <>
      <path d={GHOST} transform="translate(2 2)" fill={C('bevel-shadow')} />
      {/* The glow is a flat halo ring that flickers on and off, never a blur. */}
      <path className="disc-assistant__glow" d={GHOST} fill="none" stroke={C('gold-light')} strokeWidth={3.2} />
      <path d={GHOST} fill={C('paper')} data-part="body" />
      <polygon points="33.5,22 39,28.5 39.4,49.2 35.3,46.5 35.3,31" fill={C('stone-light')} />
      <polygon points="16,24 19.5,21.2 18.5,27.5 15.5,30" fill={C('bevel-hi')} />
      <path d={GHOST} fill="none" {...OUTLINE} />
      <Eyes x1={21} x2={31} y={31} look={-0.4} />
      <ellipse cx={26} cy={39.4} rx={2.4} ry={1.8} fill={C('ink')} />
      <ellipse cx={26.7} cy={40.4} rx={1.2} ry={0.7} fill={C('crimson-light')} />
      <g data-part="lantern">
        <path d="M39.5 37.5 Q43.5 38.5 45 40.6" fill="none" stroke={C('bevel-edge')} strokeWidth={1.4} />
        <circle cx={47} cy={40.6} r={1.1} fill="none" stroke={C('bevel-edge')} strokeWidth={0.8} />
        <polygon points="44.4,42 49.6,42 48.6,43.6 45.4,43.6" fill={C('stone-dark')} stroke={C('bevel-edge')} strokeWidth={0.6} />
        <rect className="disc-assistant__glow" x={45.2} y={43.6} width={3.6} height={5} fill={C('gold-light')} stroke={C('bevel-edge')} strokeWidth={0.8} />
        <polygon points="47,44.5 47.9,46.1 47,47.8 46.1,46.1" fill={C('flame')} />
        <rect x={44.8} y={48.6} width={4.4} height={1.3} fill={C('stone-dark')} stroke={C('bevel-edge')} strokeWidth={0.6} />
      </g>
    </>
  );
}

/** Christmas Edition: the CD-ROM buddy in a striped winter scarf, with holly on the cap and a candy cane. */
function ChristmasBuddy() {
  const cane = 'M9 53 V40.5 A3.2 3.2 0 0 1 15.4 40.5';
  return (
    <>
      <DiscBody />
      <Eyes x1={20} x2={32} y={27.5} />
      <circle cx={16.8} cy={36} r={1.7} fill={C('crimson-light')} />
      <circle cx={35.2} cy={36} r={1.7} fill={C('crimson-light')} />
      <path d="M20.5 38.8 Q26 43 31.5 38.8" fill="none" stroke={C('ink')} strokeWidth={1.4} />
      <g data-part="scarf">
        <path d="M12.4 42.6 Q26 49 39.6 42.6 L39.2 46.6 Q26 53 12.8 46.6 Z" fill={C('crimson')} stroke={C('bevel-edge')} strokeWidth={1} />
        <line x1={19} y1={45} x2={18.6} y2={49.1} stroke={C('forest-light')} strokeWidth={1.6} />
        <line x1={26} y1={46} x2={26} y2={50.3} stroke={C('forest-light')} strokeWidth={1.6} />
        <line x1={33} y1={45} x2={33.4} y2={49.1} stroke={C('forest-light')} strokeWidth={1.6} />
        <polygon points="32.6,47 36.8,46 38.6,54.6 34.4,55" fill={C('crimson')} stroke={C('bevel-edge')} strokeWidth={1} />
        <line x1={34.6} y1={53.8} x2={38.4} y2={53.4} stroke={C('forest-light')} strokeWidth={1.4} />
      </g>
      <g data-part="candy-cane">
        <path d={cane} fill="none" stroke={C('bevel-edge')} strokeWidth={3.4} />
        <path d={cane} fill="none" stroke={C('paper')} strokeWidth={2} />
        <path d={cane} fill="none" stroke={C('crimson')} strokeWidth={2} strokeDasharray="1.6 1.6" />
      </g>
    </>
  );
}

const CHARACTER: Readonly<Record<Theme, () => ReactElement>> = {
  classic: ClassicBuddy,
  haunted: HauntedGhost,
  christmas: ChristmasBuddy,
};

/**
 * The companion: crisp 256-colour style vector art in a 56 x 56 square, outlined in the bevel edge
 * colour, with a hard offset shadow and banded shine. No gradients, filters, or blur. Every edition
 * wears the mortarboard and carries its own prop.
 */
export function AssistantSprite({ edition }: { edition: Theme }) {
  const Character = CHARACTER[edition];
  return (
    <svg
      className="disc-assistant__art"
      viewBox={ASSISTANT_VIEWBOX}
      width={56}
      height={56}
      aria-hidden="true"
      focusable="false"
      data-sprite={edition}
    >
      <Character />
      <Mortarboard holly={edition === 'christmas'} />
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
        <p className="disc-assistant__nameplate" data-part="nameplate">
          {tr('asst_nameplate')}
        </p>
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
