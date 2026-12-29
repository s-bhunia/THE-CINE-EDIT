import { Link } from 'react-router';
import { TRACKS } from '@/content';
import { RiseIn } from '@/components/ui/RiseIn';
import { useInView } from '@/hooks/useInView';
import { chronological, whenOf } from './chronology';
import { PhoneSectionHead } from './PhoneSectionHead';

const CLIP_STAGGER_MS = 130;

export function PhoneTimeline() {
  const { ref, inView } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      id="experience"
      className="scroll-mt-20 py-16 border-t border-ink-line"
    >
      <PhoneSectionHead slate="SEQ 05 — EXPERIENCE" title="Timeline" shown={inView}>
        The road so far, clip by clip.
      </PhoneSectionHead>

      <div className="mt-8 px-6 flex flex-col gap-3">
        {chronological.map((entry, index) => (
          <RiseIn
            key={entry.id}
            shown={inView}
            delayMs={Math.min(index, 3) * CLIP_STAGGER_MS}
          >
            <article className="flex flex-col gap-2 border-l-2 border-safelight bg-ink-raise p-4">
              {entry.image && (
                <img
                  src={entry.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="-mx-4 -mt-4 mb-2 aspect-video w-[calc(100%+2rem)] max-w-none object-cover"
                />
              )}
              <div className="flex items-baseline justify-between gap-3">
                <span className="metadata text-[10px] uppercase tracking-widest text-safelight">
                  {TRACKS.find((track) => track.id === entry.track)?.label}
                </span>
                <span className="metadata text-[10px] text-bone-dim tabular-nums">
                  {whenOf(entry)}
                </span>
              </div>
              <h3 className="font-display text-xl text-bone leading-tight">
                {entry.title}
              </h3>
              <span className="metadata text-[11px] text-bone-dim">{entry.role}</span>
              <p className="text-bone/80 text-sm mt-1">{entry.detail}</p>
              {entry.film && (
                <Link to={entry.film} className="metadata py-2 text-xs text-halation">
                  Watch the film ▸
                </Link>
              )}
            </article>
          </RiseIn>
        ))}
      </div>
    </section>
  );
}
