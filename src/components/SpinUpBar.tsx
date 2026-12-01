export const SPINUP_BLOCKS = 16;
/** Milliseconds per block: about 1.6 s total, a quick 4x drive spin-up. */
export const SPINUP_STEP_MS = 100;

/**
 * Brief "reading disc" progress bar shown when a disc opens. Pure CSS: the
 * blocks appear in sequence, then the bar collapses. It never delays the disc
 * contents. Remount with a new `key` to replay. Block i turns solid at exactly
 * i x SPINUP_STEP_MS (whole milliseconds, so the delays strictly increase).
 */
export function SpinUpBar() {
  return (
    <div className="spinup" role="progressbar" aria-label="Reading disc at 4x speed" aria-busy="true">
      <span>Reading disc... 4x</span>
      <div className="spinup__track" aria-hidden="true">
        {Array.from({ length: SPINUP_BLOCKS }, (_, i) => (
          <span key={i} className="spinup__block" style={{ animationDelay: `${i * SPINUP_STEP_MS}ms` }} />
        ))}
      </div>
    </div>
  );
}
