import { process } from '@/content/process';
import { useInView } from '@/hooks/useInView';
import { RiseIn } from '@/components/ui/RiseIn';
import { CURTAIN_BAND, PANEL_BODY } from '@/routes/reel/curtain/Act';
import { cn } from '@/lib/cn';
import { Slate } from './Slate';

export function ProcessScene() {
  const { ref, inView } = useInView<HTMLDivElement>({
    once: false,
    rootMargin: CURTAIN_BAND,
  });

  return (
    <div ref={ref} className={cn(PANEL_BODY, 'gap-6 tight:gap-3 md:gap-12')}>
      <div className="flex flex-wrap items-center gap-3">
        <img
          src="/assets/brand/mark-64.png"
          alt=""
          width={64}
          height={67}
          className="h-5 w-auto flex-none"
        />
        <Slate shown={inView}>SEQ 06 — PROCESS — 24 FPS</Slate>
      </div>

      <RiseIn shown={inView} delayMs={80} variant="gate">
        <h2 className="gilt text-4xl md:text-6xl leading-tight tracking-tight">
          How the cut happens
        </h2>
      </RiseIn>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 tight:gap-3 md:gap-8">
        {process.map((beat, index) => (
          <RiseIn key={beat.id} shown={inView} delayMs={160 + index * 110}>
            <article className="flex gap-4 md:flex-col">
              <div className="gilt-frame aspect-square w-24 tight:w-16 flex-none self-start overflow-hidden bg-ink-raise md:aspect-video md:w-full">
                <img
                  src={beat.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <h3 className="font-display text-xl md:text-2xl text-bone mb-1 md:mb-2">
                  <span className="metadata text-safelight text-sm mr-2">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {beat.label}
                </h3>
                <p className="text-[13px] text-bone-dim leading-snug md:max-w-[40ch] md:text-sm md:leading-relaxed">
                  {beat.body}
                </p>
              </div>
            </article>
          </RiseIn>
        ))}
      </div>
    </div>
  );
}
