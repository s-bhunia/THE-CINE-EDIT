import { useState } from 'react';
import { Link } from 'react-router';
import type { CSSProperties } from 'react';
import { gridWorks, GRID_COLUMNS, GRID_ROWS, works } from '@/content/works';
import { MicroPreview } from '@/components/media/MicroPreview';
import { useMediaCapability } from '@/hooks/useMediaCapability';
import { useIsPhone } from '@/hooks/useIsPhone';
import { DriftBoard } from './DriftBoard';
import { SceneTitle } from './SceneTitle';
import { usePointerPan } from './usePointerPan';

/** How far past the frame the board extends. The excess is the pan travel. */
const BOARD_SCALE = 1.35;

const MAX_DISTANCE = Math.hypot((GRID_COLUMNS - 1) / 2, (GRID_ROWS - 1) / 2);

/** How far a tile sits from the middle of the board, 0 to 1. */
function edgeness(index: number) {
  const dx = Math.abs((index % GRID_COLUMNS) - (GRID_COLUMNS - 1) / 2);
  const dy = Math.abs(Math.floor(index / GRID_COLUMNS) - (GRID_ROWS - 1) / 2);
  return +(Math.hypot(dx, dy) / MAX_DISTANCE).toFixed(3);
}

export function SelectsScene() {
  const { allowVideoPreview, allowMotion } = useMediaCapability();
  const isPhone = useIsPhone();
  const [isTouch] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const [hovered, setHovered] = useState<number | null>(null);

  const panned = allowMotion && !isPhone && !isTouch;
  const { frameRef, boardRef } = usePointerPan({
    enabled: panned,
    columns: GRID_COLUMNS,
    rows: GRID_ROWS,
    onHover: setHovered,
  });

  return (
    <div ref={frameRef} className="relative h-full w-full overflow-hidden">
      {panned ? (
        <>
          <div
            ref={boardRef}
            className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 gap-3 md:gap-4"
            style={{
              width: `${BOARD_SCALE * 100}%`,
              height: `${BOARD_SCALE * 100}%`,
              gridTemplateColumns: `repeat(${GRID_COLUMNS}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${GRID_ROWS}, minmax(0, 1fr))`,
            }}
          >
            {gridWorks.map((work, index) => (
              <div
                key={work.slug}
                aria-hidden="true"
                data-hot={hovered === index ? 'true' : 'false'}
                className="select-tile relative overflow-hidden bg-ink-raise"
                style={{ '--edge': edgeness(index) } as CSSProperties}
              >
                <MicroPreview
                  id={`grid-${work.slug}`}
                  previewSrc={work.previewSources?.h264 || ''}
                  posterSrc={work.posterAvif}
                  sizes="35vw"
                  trigger="controlled"
                  wanted={allowVideoPreview && hovered === index}
                />
              </div>
            ))}
          </div>
          <div
            aria-hidden="true"
            className="select-vignette pointer-events-none absolute inset-0"
          />
        </>
      ) : (
        <DriftBoard columns={isPhone ? 2 : 4} />
      )}

      <SceneTitle
        title="Real days, kept forever"
        note={`${works.length} films${panned ? ' / hover to play' : ''}`}
      />

      {/* The tiles are decorative, so the whole board is one control. */}
      <Link
        to="/work"
        aria-label={`See all work — ${works.length} films`}
        className="group absolute inset-0 z-20 flex items-start justify-between gap-4 px-6 md:px-10 pt-24 md:pt-28 focus-visible:outline-2 focus-visible:outline-safelight focus-visible:-outline-offset-4"
      >
        <span className="metadata bg-ink/80 px-2 py-1 text-xs md:text-sm text-bone-dim uppercase tracking-widest">
          SEQ 02 — SELECTS
        </span>
        <span className="metadata whitespace-nowrap text-sm md:text-base text-halation border border-safelight/60 bg-ink/85 px-4 py-2 transition-colors group-hover:bg-safelight group-hover:text-ink">
          All work ▸
        </span>
      </Link>
    </div>
  );
}
