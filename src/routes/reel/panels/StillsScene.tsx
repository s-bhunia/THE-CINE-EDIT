import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useMediaCapability } from '@/hooks/useMediaCapability';
import { contactSheet } from '@/routes/light-table/contactSheet';
import { FilmRibbon } from './FilmRibbon';
import { FilmStrip } from './FilmStrip';
import { ReelWheel } from './ReelWheel';

export function StillsScene() {
  const { allowMotion } = useMediaCapability();
  const rootRef = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);
  const flatten = useCallback(() => setFlat(true), []);

  return (
    <div ref={rootRef} className="reel-room relative h-full w-full overflow-hidden">
      {allowMotion && !flat ? (
        <FilmRibbon rootRef={rootRef} onUnavailable={flatten} />
      ) : (
        <FilmStrip rootRef={rootRef} moving={allowMotion} />
      )}

      <div className="reel-body pointer-events-none absolute">
        <ReelWheel className="reel-flange reel-flange-back absolute inset-0 h-full w-full" />
        <ReelWheel className="reel-flange absolute inset-0 h-full w-full" />
      </div>

      <Link
        to="/stills"
        aria-label={`See all stills — ${contactSheet.length} frames`}
        className="group absolute inset-0 z-20 flex items-start justify-between gap-4 px-6 md:px-10 pt-24 md:pt-28 focus-visible:outline-2 focus-visible:outline-safelight focus-visible:-outline-offset-4"
      >
        <span className="metadata rounded-sm bg-ink/70 px-2 py-1 text-xs md:text-sm text-bone-dim uppercase tracking-widest">
          SEQ 04 — STILLS
        </span>
        <span className="metadata whitespace-nowrap text-sm md:text-base text-halation border border-safelight/60 bg-ink/85 px-4 py-2 transition-colors group-hover:bg-safelight group-hover:text-ink">
          Light table ▸
        </span>
      </Link>
    </div>
  );
}
