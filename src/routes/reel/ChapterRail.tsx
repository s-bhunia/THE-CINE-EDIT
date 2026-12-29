import { useEffect, useRef, useState } from 'react';
import { useMediaCapability } from '@/hooks/useMediaCapability';
import { scrollToPosition } from '@/lib/scroll';
import { cn } from '@/lib/cn';

const CHAPTERS = ['Reel', 'Why', 'Films', 'Craft', 'Stills', 'Words', 'Process', 'Book'];

/** Where each scene and each curtain has the screen to itself. */
function chapterStarts() {
  return Array.from(document.querySelectorAll<HTMLElement>('.act')).flatMap(
    (act, index) => {
      const hold = act.querySelector<HTMLElement>('.dwell');
      if (!hold) return [];
      return [
        act.offsetTop + (index ? window.innerHeight : 0),
        act.offsetTop + hold.offsetTop + hold.offsetHeight,
      ];
    },
  );
}

export function ChapterRail() {
  const { allowMotion } = useMediaCapability();
  const starts = useRef<number[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!allowMotion || !window.matchMedia('(min-width: 1024px)').matches) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const middle = window.scrollY + window.innerHeight / 2;
      setCurrent(
        Math.max(0, starts.current.filter((start) => start <= middle).length - 1),
      );
    };
    const measure = () => {
      starts.current = chapterStarts();
      read();
    };
    const request = () => {
      frame ||= requestAnimationFrame(read);
    };

    measure();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', measure);
    };
  }, [allowMotion]);

  if (!allowMotion) return null;

  return (
    <nav
      aria-label="Chapters"
      className="fixed right-1 top-1/2 z-40 hidden -translate-y-1/2 flex-col lg:flex short:hidden"
    >
      {CHAPTERS.map((name, index) => (
        <button
          key={name}
          type="button"
          aria-label={`Chapter ${index + 1}: ${name}`}
          aria-current={current === index ? 'step' : undefined}
          onClick={() => scrollToPosition((starts.current[index] ?? 0) + 2)}
          className="group flex h-7 w-8 items-center justify-end pr-1 focus-visible:outline-2 focus-visible:outline-safelight"
        >
          <span
            aria-hidden="true"
            className="metadata pointer-events-none absolute right-10 bg-ink px-2 py-1 text-[11px] uppercase tracking-widest text-halation opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            {name}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              'h-px origin-right transition-[width,background-color] duration-280',
              current === index ? 'w-6 bg-halation' : 'w-3 bg-bone-dim group-hover:w-5',
            )}
          />
        </button>
      ))}
    </nav>
  );
}
