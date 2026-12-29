import { useEffect, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';

const RESTING_SPLIT = 46;
const SIZES = '(min-width: 1024px) 45vw, 100vw';

const shot = (name: string) => ({
  src: `/assets/grade/${name}-1280.avif`,
  srcSet: `/assets/grade/${name}-640.avif 640w, /assets/grade/${name}-1280.avif 1280w`,
  sizes: SIZES,
  width: 1280,
  height: 720,
  loading: 'lazy' as const,
  decoding: 'async' as const,
  draggable: false,
  className: 'absolute inset-0 h-full w-full object-cover',
});

/** The same shot straight out of camera and after the grade, wiped by hand. */
export function GradeSlider({ shown }: { shown: boolean }) {
  const [split, setSplit] = useState(100);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setSplit(RESTING_SPLIT), 500);
    return () => clearTimeout(timer);
  }, [shown]);

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (
      event.pointerType !== 'mouse' &&
      !event.currentTarget.hasPointerCapture(event.pointerId)
    )
      return;
    const rect = event.currentTarget.getBoundingClientRect();
    setHeld(true);
    setSplit(
      Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100)),
    );
  };

  // Only transforms move: the wipe runs while the panel is still sliding in.
  const wipe = (transform: string): CSSProperties => ({
    transform,
    transition: held ? undefined : 'transform 1400ms cubic-bezier(0.16, 1, 0.3, 1)',
    willChange: 'transform',
  });

  return (
    <figure className="gilt-frame p-2">
      <div
        className="relative aspect-video cursor-ew-resize touch-pan-y select-none overflow-hidden bg-ink-raise focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-safelight"
        style={{ '--split': `${split}%` } as CSSProperties}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          follow(event);
        }}
        onPointerMove={follow}
      >
        <img
          {...shot('graded')}
          alt="Bride in a purple and gold saree, fully colour graded"
        />
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={wipe('translateX(calc(var(--split) - 100%))')}
        >
          <img
            {...shot('log')}
            alt=""
            style={wipe('translateX(calc(100% - var(--split)))')}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={wipe('translateX(var(--split))')}
        >
          <span className="absolute inset-y-0 left-0 w-px bg-halation">
            <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-halation bg-ink/80 text-xs text-halation">
              ◂▸
            </span>
          </span>
        </div>
        <span className="metadata absolute bottom-2 left-2 bg-ink/80 px-2 py-1 text-[11px] text-bone">
          S-LOG3
        </span>
        <span className="metadata absolute bottom-2 right-2 bg-ink/80 px-2 py-1 text-[11px] text-halation">
          FINAL GRADE
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(split)}
          aria-label="Compare the ungraded and graded shot"
          onChange={(event) => setSplit(Number(event.target.value))}
          className="sr-only"
        />
      </div>
    </figure>
  );
}
