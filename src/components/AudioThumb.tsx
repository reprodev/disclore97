import { useT } from '../i18n/LocaleContext';
import '../styles/audio.css';

/** A crisp Win95 "AUDIO" tag, laid over a sound clip's speaker plate. */
export function AudioBadge() {
  const tr = useT();
  return (
    <span className="media-audio-badge" aria-hidden="true">
      {tr('media_audioBadge')}
    </span>
  );
}

/** Bar heights of the waveform strip under the speaker: fixed, so every sound clip draws the same plate. */
const WAVE = [6, 12, 20, 9, 16, 24, 14, 7, 18, 11, 22, 8, 15, 5, 19, 10];

/**
 * A flat Win95 speaker plate for a sound clip: a beveled speaker with sound waves over a sunken
 * console screen, and a waveform strip along the bottom. Token colours only. Sound clips have no
 * picture, so this plate is what thumbnails, gallery cards, and the player show.
 */
export function SpeakerPlate() {
  return (
    <svg className="media-speaker" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" data-part="speaker">
      <rect x="0" y="0" width="160" height="100" fill="var(--color-console-bg)" />
      <rect x="6" y="6" width="148" height="88" fill="none" stroke="var(--color-bevel-shadow)" strokeWidth="2" />
      {/* The speaker: a box and a cone, drawn as a raised Win95 control. */}
      <rect x="44" y="30" width="16" height="22" fill="var(--color-surface)" stroke="var(--color-bevel-edge)" strokeWidth="2" />
      <polygon points="60,30 78,16 78,66 60,52" fill="var(--color-surface)" stroke="var(--color-bevel-edge)" strokeWidth="2" />
      <line x1="46" y1="32" x2="58" y2="32" stroke="var(--color-bevel-hi)" strokeWidth="2" />
      {/* Sound waves, square-capped. */}
      <path d="M88 32 Q96 41 88 50" fill="none" stroke="var(--color-console-accent)" strokeWidth="3" strokeLinecap="square" />
      <path d="M96 24 Q110 41 96 58" fill="none" stroke="var(--color-console-accent)" strokeWidth="3" strokeLinecap="square" />
      <path d="M104 16 Q124 41 104 66" fill="none" stroke="var(--color-console-dim)" strokeWidth="3" strokeLinecap="square" />
      {/* Waveform strip. */}
      <rect x="14" y="70" width="132" height="18" fill="var(--color-crt-bg)" stroke="var(--color-bevel-edge)" strokeWidth="1" />
      {WAVE.map((h, i) => (
        <rect key={i} x={18 + i * 8} y={79 - h / 3} width="5" height={Math.max(2, (h * 2) / 3)} fill="var(--color-phosphor-dim)" />
      ))}
    </svg>
  );
}

/** The still for a sound clip in a frame, thumbnail, or gallery card: the speaker plate and the AUDIO tag. */
export function AudioStill() {
  return (
    <span className="media-audio-still" data-kind="audio">
      <SpeakerPlate />
      <AudioBadge />
    </span>
  );
}
