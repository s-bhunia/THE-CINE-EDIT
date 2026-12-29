import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { ClipBlock } from './ClipBlock';
import { chronological, whenOf } from './chronology';
import { site, TRACKS, works } from '@/content';
import { Button } from '@/components/ui/Button';
import { Meta } from '@/components/seo/Meta';
import { useIsPhone } from '@/hooks/useIsPhone';
import { scrollToPosition } from '@/lib/scroll';
import { PhoneTimeline } from './PhoneTimeline';

const ORIGIN_YEAR = 2018;
const THIS_YEAR = new Date().getFullYear();
const SPAN = THIS_YEAR + 2 - ORIGIN_YEAR;
const PX_PER_YEAR = 380;
const REEL_PX = SPAN * PX_PER_YEAR;
const YEARS = Array.from({ length: SPAN }, (_, index) => ORIGIN_YEAR + index);
/** Every clip gets the same stretch of scroll, however far apart the years are. */
const STOPS = chronological.map((_, index) => index / (chronological.length - 1));
const PLAYHEAD_AT = 0.32;

const FACTS = [
  [`${site.stats.projectsDelivered}+`, 'projects delivered'],
  [`${site.stats.clients}+`, 'happy clients'],
  [String(works.length), 'films on this site'],
] as const;

const pxOf = (year: number) => (year - ORIGIN_YEAR) * PX_PER_YEAR;

const META = (
  <Meta
    title="Experience"
    description="Career timeline across wedding films, cinematic work, colour grading and studio collaborations."
    breadcrumbs={[
      { name: 'Reel', path: '/' },
      { name: 'Experience', path: '/experience' },
    ]}
  />
);

function ScrubTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(1000);
  const [index, setIndex] = useState(0);
  const active = chronological[index]!;

  useEffect(() => {
    const node = viewRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setView(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });
  const slides = chronological.map(({ startYear }) =>
    Math.min(0, Math.max(view - REEL_PX, view * PLAYHEAD_AT - pxOf(startYear))),
  );
  const heads = chronological.map(
    ({ startYear }, position) => pxOf(startYear) + slides[position]!,
  );
  const x = useTransform(scrollYProgress, STOPS, slides);
  const playhead = useTransform(scrollYProgress, STOPS, heads);
  useMotionValueEvent(scrollYProgress, 'change', (progress) =>
    setIndex(Math.round(progress * (chronological.length - 1))),
  );

  const seekTo = (id: string) => {
    const node = containerRef.current;
    if (!node) return;
    const stop = STOPS[chronological.findIndex((entry) => entry.id === id)] ?? 0;
    scrollToPosition(node.offsetTop + stop * (node.offsetHeight - window.innerHeight));
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: `${100 + chronological.length * 55}vh` }}
    >
      {META}
      <h1 className="sr-only">Experience</h1>
      <div className="sticky top-0 flex h-screen w-full flex-col overflow-hidden bg-ink pt-20">
        <div className="relative z-10 flex border-b border-ink-line bg-ink">
          <div className="z-20 w-40 flex-none border-r border-ink-line bg-ink pt-10 lg:w-52">
            {TRACKS.map((track) => (
              <div key={track.id} className="flex h-14 items-center px-6 lg:h-16">
                <span className="metadata text-xs text-bone-dim lg:text-sm">
                  {track.label}
                </span>
              </div>
            ))}
          </div>

          <div ref={viewRef} className="relative flex-1 overflow-hidden">
            <motion.div style={{ x, width: REEL_PX }}>
              <div className="flex h-10 border-b border-ink-line">
                {YEARS.map((year) => (
                  <div
                    key={year}
                    className="flex items-end border-l border-ink-line pb-1 pl-2"
                    style={{ width: PX_PER_YEAR }}
                  >
                    <span className="metadata text-xs text-bone-dim">{year}</span>
                  </div>
                ))}
              </div>
              {TRACKS.map((track) => (
                <div
                  key={track.id}
                  className="relative h-14 border-b border-ink-line/50 lg:h-16"
                >
                  {chronological
                    .filter((entry) => entry.track === track.id)
                    .map((entry) => (
                      <ClipBlock
                        key={entry.id}
                        title={entry.title}
                        startPx={pxOf(entry.startYear)}
                        widthPx={
                          pxOf(entry.endYear ?? THIS_YEAR + 1) - pxOf(entry.startYear) - 4
                        }
                        active={entry.id === active.id}
                        onClick={() => seekTo(entry.id)}
                      />
                    ))}
                </div>
              ))}
            </motion.div>
            <motion.span
              aria-hidden="true"
              style={{ x: playhead }}
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-px bg-halation"
            />
          </div>
        </div>

        <div className="relative flex-1">
          <div key={active.id} className="absolute inset-0">
            {active.image && (
              <img
                src={active.image}
                alt=""
                className="end-card book-backdrop absolute inset-y-0 right-0 h-full w-3/4 object-cover !opacity-75"
              />
            )}
            <div
              aria-live="polite"
              className="relative flex h-full flex-col justify-center gap-3 px-6 pb-20 lg:px-16"
            >
              <span className="metadata text-sm text-safelight">
                {whenOf(active)} / {active.role}
              </span>
              <h2 className="gilt max-w-[20ch] text-4xl leading-tight lg:text-6xl">
                {active.title}
              </h2>
              <p className="max-w-[52ch] text-base text-bone">{active.detail}</p>
              {active.film && (
                <Button to={active.film} variant="gold" className="mt-2 self-start">
                  Watch the film ▸
                </Button>
              )}
            </div>
          </div>

          <dl className="metadata absolute bottom-6 left-6 flex gap-8 text-xs text-bone-dim lg:left-16">
            {FACTS.map(([figure, label]) => (
              <div key={label} className="flex items-baseline gap-2">
                <dt className="order-2">{label}</dt>
                <dd className="text-lg text-halation">{figure}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}

export function TimelineRoute() {
  if (!useIsPhone('(max-width: 767px), (max-height: 560px)')) return <ScrubTimeline />;

  return (
    <div className="pt-24 pb-12 min-h-screen">
      {META}
      <h1 className="sr-only">Experience</h1>
      <PhoneTimeline />
    </div>
  );
}
