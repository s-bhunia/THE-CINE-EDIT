import { site } from '@/content/site';
import { useInView } from '@/hooks/useInView';
import { Button } from '@/components/ui/Button';
import { RiseIn } from '@/components/ui/RiseIn';
import { WhatsAppLink } from '@/components/ui/WhatsAppLink';
import { CURTAIN_BAND, PANEL_BODY } from '@/routes/reel/curtain/Act';
import { cn } from '@/lib/cn';
import { Slate } from './Slate';

const BACKDROP = '/assets/works/riya-weds-tarun/grab-3';

export function BookCurtain() {
  const { ref, inView } = useInView<HTMLDivElement>({
    once: false,
    rootMargin: CURTAIN_BAND,
  });

  return (
    <>
      <img
        src={`${BACKDROP}.avif`}
        srcSet={`${BACKDROP}-640.avif 640w, ${BACKDROP}.avif 1600w`}
        sizes="100vw"
        alt=""
        loading="lazy"
        decoding="async"
        className="book-backdrop absolute inset-0 h-full w-full object-cover"
      />
      <div ref={ref} className={cn(PANEL_BODY, 'gap-6 md:gap-8')}>
        <Slate shown={inView}>SEQ 07 — THE SLATE</Slate>

        <RiseIn shown={inView} delayMs={80} variant="gate">
          <h2 className="gilt max-w-[12ch] text-5xl leading-[1.02] tracking-tight md:text-7xl lg:text-8xl">
            Your day deserves a premiere.
          </h2>
        </RiseIn>

        <RiseIn shown={inView} delayMs={200}>
          <p className="max-w-[44ch] text-bone">
            Tell me the date and the shape of the day. I will come back with what the edit
            needs and what it costs.
          </p>
        </RiseIn>

        <RiseIn shown={inView} delayMs={280}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <Button to="/contact" variant="gold">
              Book the slot ▸
            </Button>
            <WhatsAppLink
              label="Ask on WhatsApp"
              className="metadata text-sm text-bone"
            />
          </div>
        </RiseIn>

        <RiseIn shown={inView} delayMs={340}>
          <span className="metadata text-sm text-safelight">{site.availability}</span>
        </RiseIn>
      </div>
    </>
  );
}
