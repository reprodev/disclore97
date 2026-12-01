import { useEffect, useMemo, useRef } from 'react';
import { projectStar, starfield3d, stepStar } from '../model/easterEggs';
import type { Star3D } from '../model/easterEggs';
import '../styles/eastereggs.css';

export interface StarfieldProps {
  /** Ends the screensaver. Called on any click, Escape, or other key press. */
  onExit: () => void;
}

/** Whether the user asked for reduced motion: then the stars stand still. */
function reducedMotion(): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * The 1997 Starfield screensaver: token-coloured stars flying out from the centre in 3D. Each frame
 * (requestAnimationFrame, so about 60 a second) moves every star toward the viewer and draws it at
 * (x/z, y/z) in a flat SVG. It stands still under prefers-reduced-motion. Any click or key press
 * ends it at once.
 */
export function Starfield({ onExit }: StarfieldProps) {
  const initial = useMemo(() => starfield3d(), []);
  const first = useMemo(() => initial.map(projectStar), [initial]);
  const circles = useRef<(SVGCircleElement | null)[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      onExit();
    };
    // Capture, so the key that ends the screensaver does nothing else on the page.
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onExit]);

  // The flight: moves the stars and writes their new positions straight onto the circles.
  useEffect(() => {
    if (reducedMotion() || typeof window.requestAnimationFrame !== 'function') return;
    let stars: Star3D[] = initial.slice();
    let last: number | null = null;
    let frame = 0;
    const tick = (now: number) => {
      const dt = last === null ? 0 : (now - last) / 1000;
      last = now;
      stars = stars.map((s) => stepStar(s, dt));
      stars.forEach((s, i) => {
        const el = circles.current[i];
        if (!el) return;
        const p = projectStar(s);
        el.setAttribute('cx', String(p.cx));
        el.setAttribute('cy', String(p.cy));
        el.setAttribute('r', String(p.r));
        el.setAttribute('opacity', String(p.opacity));
      });
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [initial]);

  return (
    <div
      className="starfield"
      role="dialog"
      aria-modal="true"
      aria-label="Starfield screensaver. Press any key or click to return."
      // Exit on the click itself, so the press never reaches a window underneath.
      onClick={(e) => {
        e.stopPropagation();
        onExit();
      }}
    >
      <svg className="starfield__svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        {first.map((p, i) => (
          <circle
            key={i}
            ref={(el) => {
              circles.current[i] = el;
            }}
            className="starfield__star"
            cx={p.cx}
            cy={p.cy}
            r={p.r}
            opacity={p.opacity}
          />
        ))}
      </svg>
    </div>
  );
}
