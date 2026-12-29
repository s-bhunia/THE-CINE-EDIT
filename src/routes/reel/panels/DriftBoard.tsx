import { useEffect, useRef } from 'react';
import { works } from '@/content/works';
import { Still } from '@/components/ui/Still';
import { cn } from '@/lib/cn';

const POSTERS_PER_COLUMN = 5;

/** The films board where there is no cursor to pan with: columns drifting past each other. */
export function DriftBoard({ columns }: { columns: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) =>
      node.toggleAttribute('data-live', entry?.isIntersecting ?? false),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="drift-board grid h-full gap-2 overflow-hidden px-2"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: columns }, (_, column) => {
        const posters = Array.from(
          { length: POSTERS_PER_COLUMN },
          (_poster, index) =>
            works[(column * POSTERS_PER_COLUMN + index) % works.length]!,
        );
        return (
          <div key={column} className="h-0">
            <div className={cn('drift', column % 2 === 1 && 'drift-reverse')}>
              {[...posters, ...posters].map((work, index) => (
                <div key={index} className="pb-2">
                  <Still
                    src={work.posterAvif}
                    sizes="50vw"
                    className="aspect-[4/5] w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
