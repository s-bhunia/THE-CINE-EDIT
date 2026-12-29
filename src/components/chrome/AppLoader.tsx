import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { site } from '@/content/site';
import { bootStore } from '@/store/boot';
import { curtain } from '@/store/curtain';
import { cn } from '@/lib/cn';
import { usePrefersReducedMotion } from '@/components/ui/usePrefersReducedMotion';
import { LoaderMark } from './LoaderMark';

const LETTER_STAGGER_MS = 45;
/** Long enough for the house lights to come up on the curtain before it opens. */
const MIN_SHOW_MS = 1900;
/** Someone who already waited this long for the code should not watch the intro too. */
const LATE_AFTER_MS = 4000;
const LATE_SHOW_MS = 1000;
/** The splash waits for the film; past this the visitor may choose not to. */
const OFFER_ENTRY_MS = 12000;
const FILLED_HOLD_MS = 350;
const BODY_FADE_MS = 420;

export function AppLoader({ onDone }: { onDone: () => void }) {
  const reducedMotion = usePrefersReducedMotion();
  const [late] = useState(() => performance.now() > LATE_AFTER_MS);
  const [minShown, setMinShown] = useState(false);
  const [offerEntry, setOfferEntry] = useState(false);
  const [entered, setEntered] = useState(false);
  const [opening, setOpening] = useState(false);
  const assetsReady = useSyncExternalStore(bootStore.subscribe, bootStore.getAssetsReady);
  const progress = useSyncExternalStore(bootStore.subscribe, bootStore.getAssetProgress);

  // The static splash in index.html is pixel-matched to this one.
  useLayoutEffect(() => document.getElementById('boot')?.remove(), []);

  useEffect(() => {
    const min = setTimeout(
      () => setMinShown(true),
      late || reducedMotion ? LATE_SHOW_MS : MIN_SHOW_MS,
    );
    const offer = setTimeout(
      () => setOfferEntry(true),
      Math.max(OFFER_ENTRY_MS - performance.now(), MIN_SHOW_MS),
    );
    return () => {
      clearTimeout(min);
      clearTimeout(offer);
    };
  }, [late, reducedMotion]);

  const canExit = entered || (minShown && assetsReady);

  useEffect(() => {
    if (!canExit) return;
    let done: ReturnType<typeof setTimeout> | undefined;
    const open = setTimeout(() => {
      setOpening(true);
      void curtain.premiere();
      done = setTimeout(onDone, BODY_FADE_MS);
    }, FILLED_HOLD_MS);
    return () => {
      clearTimeout(open);
      clearTimeout(done);
    };
  }, [canExit, onDone]);

  const shown = canExit ? 1 : progress;
  const animateLetters = !late && !reducedMotion;

  return (
    <div
      data-app-loader
      role="status"
      aria-live="polite"
      className={cn('loader', opening && 'loader-opening')}
    >
      <span className="sr-only">{`Loading ${site.name}`}</span>

      <div className="loader-body">
        <div aria-hidden="true" className="contents">
          <LoaderMark progress={shown} />
          <p className="loader-name metadata">
            {[...site.name].map((char, index) =>
              char === ' ' ? (
                ' '
              ) : (
                <span
                  key={index}
                  className={cn('inline-block', animateLetters && 'hero-letter')}
                  style={{ animationDelay: `${index * LETTER_STAGGER_MS}ms` }}
                >
                  {char}
                </span>
              ),
            )}
          </p>
        </div>
        {offerEntry && !canExit && (
          <button
            type="button"
            onClick={() => setEntered(true)}
            className="loader-retry metadata cursor-pointer"
          >
            Film is still loading. Enter now
          </button>
        )}
      </div>
    </div>
  );
}
