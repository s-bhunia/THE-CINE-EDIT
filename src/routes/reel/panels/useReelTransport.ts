import { useEffect, useRef, type RefObject } from 'react';

const SPEED_PX_PER_SECOND = 26;
/** Matches the sprocket ring in ReelWheel, in its own viewBox units. */
const WHEEL_RADIUS = 104;
const CIRCUMFERENCE = 2 * Math.PI * WHEEL_RADIUS;
/** Matches .reel-rail in theme.css. */
const RAIL_PITCH = 22;
/** Absorbs the jump after a tab switch rather than lurching the strip. */
const MAX_FRAME_SECONDS = 0.05;

/**
 * Runs the filmstrip past the wheel.
 *
 * Deliberately time-based rather than scroll-linked: the panel is pinned, so
 * scroll progress is already spent holding it in place and there is none left
 * to drive the reel with. Driving both the strip and the wheel from one scalar
 * means their relationship is structural — they cannot fall out of sync, so
 * nothing has to correct them.
 */
export function useReelTransport(
  rootRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const strip = stripRef.current;
    if (!enabled || !root || !strip) return;

    // The strip holds two copies of the frames; one copy is the loop.
    let cycle = 0;
    const remeasure = () => {
      const frames = strip.querySelectorAll('figure');
      const first = frames[0];
      const repeat = frames[frames.length / 2];
      cycle = first && repeat ? repeat.offsetLeft - first.offsetLeft : 0;
    };
    remeasure();

    let offset = 0;
    let rail = 0;
    let last = 0;
    let raf = 0;

    const tick = (now: number) => {
      const delta = last ? Math.min((now - last) / 1000, MAX_FRAME_SECONDS) : 0;
      last = now;

      offset += SPEED_PX_PER_SECOND * delta;
      if (cycle > 0 && offset >= cycle) {
        offset -= cycle;
        // The perforations repeat on their own pitch, so carry the remainder over.
        rail = (rail - cycle) % RAIL_PITCH;
        strip.style.setProperty('--rail', `${rail}px`);
      }

      strip.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
      // On the root, not the strip: the wheel is the strip's sibling, and
      // custom properties only reach it by inheriting from a shared ancestor.
      root.style.setProperty(
        '--turn',
        `${((offset / CIRCUMFERENCE) * 360).toFixed(2)}deg`,
      );

      raf = requestAnimationFrame(tick);
    };

    // The panel stays mounted for the life of the page once deferred content
    // arrives, so the loop is gated on it actually being on screen.
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      if (entry?.isIntersecting) raf = requestAnimationFrame(tick);
    });
    observer.observe(root);
    window.addEventListener('resize', remeasure);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', remeasure);
      strip.style.transform = '';
    };
  }, [rootRef, enabled]);

  return stripRef;
}
