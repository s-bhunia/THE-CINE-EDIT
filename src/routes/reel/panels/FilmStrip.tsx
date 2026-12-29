import type { CSSProperties, RefObject } from 'react';
import { stills } from '@/content/stills';
import { Still } from '@/components/ui/Still';
import { useReelTransport } from './useReelTransport';

/** The curl travels with the frame, and repeats once per pass so the loop has no seam. */
const tiltOf = (index: number) =>
  `${(Math.sin(((index % stills.length) / stills.length) * Math.PI * 2) * 1.7).toFixed(2)}deg`;

/** The flat strip, for browsers without WebGL and visitors who asked for less motion. */
export function FilmStrip({
  rootRef,
  moving,
}: {
  rootRef: RefObject<HTMLDivElement | null>;
  moving: boolean;
}) {
  const stripRef = useReelTransport(rootRef, moving);

  return (
    <div className="reel-stage absolute inset-0 flex items-center">
      <div className="reel-strip flex-1 overflow-hidden">
        <div className="reel-tilt">
          <div ref={stripRef} className="reel-film w-max pl-[26vmin] md:pl-[32vmin]">
            <div className="reel-rail" />
            <div className="flex items-stretch gap-[5px] px-[5px]">
              {[...stills, ...stills].map((still, index) => (
                <figure
                  key={index}
                  style={{ '--tilt': tiltOf(index) } as CSSProperties}
                  className="reel-frame relative h-[28svh] md:h-[38vmin] aspect-[16/10] flex-none overflow-hidden bg-black"
                >
                  <Still
                    src={still.src}
                    sizes="(min-width: 768px) 61vmin, 45svh"
                    className="h-full w-full object-cover"
                  />
                </figure>
              ))}
            </div>
            <div className="reel-rail" />
          </div>
        </div>
      </div>
    </div>
  );
}
