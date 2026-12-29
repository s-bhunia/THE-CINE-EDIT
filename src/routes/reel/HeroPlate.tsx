import { Suspense, useRef, useState } from 'react';
import { lazyExtra } from '@/lib/lazyRetry';
import { LoopVideo } from '@/components/media/LoopVideo';
import { CssFallbackGrain } from '@/components/gl/CssFallbackGrain';
import { useMediaCapability } from '@/hooks/useMediaCapability';
import { useIntroDone } from '@/hooks/useIntroDone';
import { useScrolledPast } from '@/hooks/useScrolledPast';
import { heroMedia } from '@/content/heroMedia';
import { site } from '@/content/site';
import { showreel } from '@/content/showreel';
import { analyticsEvents } from '@/lib/analytics';

const OverlayPlayer = lazyExtra('OverlayPlayer', () =>
  import('@/components/media/OverlayPlayer').then((m) => ({ default: m.OverlayPlayer })),
);

const GlCanvas = lazyExtra('GlCanvas', () =>
  import('@/components/gl/GlCanvas').then((m) => ({ default: m.GlCanvas })),
);

export function HeroPlate() {
  const [showReel, setShowReel] = useState(false);
  const [heroVideo, setHeroVideo] = useState<HTMLVideoElement | null>(null);
  const [plateLive, setPlateLive] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { allowWebgl } = useMediaCapability();
  const introDone = useIntroDone();
  // By here the first curtain has pinned over the plate, so there is nothing
  // to see and no reason to keep decoding frames or running the GL pass.
  const covered = useScrolledPast('90vh');

  return (
    <section
      data-hero-plate
      // min-h as well as h-full: with reduced motion the pin above is auto
      // height, and a percentage height against that resolves to nothing.
      className="relative w-full h-full min-h-[100svh] overflow-hidden bg-ink-raise"
    >
      {/*
       * Full-bleed: the plate used to be an inset 2.39:1 frame floating in 5%
       * padding, and now fills the viewport edge to edge. The 16:9 source is
       * object-cover'd, so a phone crops in hard on the centre of frame.
       */}
      <div className="absolute inset-0">
        <LoopVideo
          loops={heroMedia.loops}
          posterSrc={heroMedia.poster}
          holdsBoot
          onVideoElement={setHeroVideo}
          plateHidden={plateLive}
          startWhen={introDone}
          paused={covered}
        />

        {allowWebgl && heroVideo ? (
          <Suspense fallback={<CssFallbackGrain />}>
            <GlCanvas video={heroVideo} onContextChange={setPlateLive} />
          </Suspense>
        ) : (
          <CssFallbackGrain />
        )}

        {/*
         * The title itself is the header's lockup, which sits large over this
         * plate and settles into the nav bar on scroll — see Wordmark. What is
         * left here is the document's heading for assistive tech and the bottom
         * row, whose padding clears the corner furniture: the WhatsApp button,
         * the audio meter, and on a phone the row of grade looks.
         */}
        {/* Keeps the header lockup and nav legible over bright skies, without
            dimming the frame itself. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[38%] bg-gradient-to-b from-ink/70 via-ink/25 to-transparent"
        />

        <h1 className="sr-only font-mono tracking-[0.06em]">{site.name}</h1>

        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            setShowReel(true);
            analyticsEvents.reelPlay();
          }}
          className="group metadata absolute bottom-32 right-6 z-10 flex md:bottom-24 items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-bone md:rounded-full md:bg-ink/60 md:pl-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-safelight"
        >
          <span className="max-md:sr-only">Play showreel</span>
          <span
            aria-hidden="true"
            className="grid h-12 w-12 place-items-center rounded-full border border-halation/70 bg-ink/35 pl-0.5 text-sm text-halation transition-[background-color,color,transform] duration-280 group-hover:scale-105 group-hover:bg-safelight group-hover:text-ink motion-reduce:transition-none"
          >
            ▸
          </span>
        </button>
      </div>

      {showReel && (
        <Suspense fallback={null}>
          <OverlayPlayer
            assetId="showreel-2026"
            endCard={{ to: '/work', label: 'Watch the films' }}
            label={showreel.title}
            sources={showreel.sources}
            poster={showreel.poster.jpg}
            durationSeconds={showreel.durationSeconds}
            onClose={() => {
              setShowReel(false);
              triggerRef.current?.focus();
            }}
          />
        </Suspense>
      )}
    </section>
  );
}
