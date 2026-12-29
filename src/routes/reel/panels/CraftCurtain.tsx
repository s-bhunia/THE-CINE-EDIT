import { serviceCategories, editCraft } from '@/content/packages';
import { useInView } from '@/hooks/useInView';
import { RiseIn } from '@/components/ui/RiseIn';
import { GradeSlider } from '@/components/grade/GradeSlider';
import { CURTAIN_BAND, PANEL_BODY } from '@/routes/reel/curtain/Act';
import { cn } from '@/lib/cn';
import { Slate } from './Slate';

export function CraftCurtain() {
  const { ref, inView } = useInView<HTMLDivElement>({
    once: false,
    rootMargin: CURTAIN_BAND,
  });

  return (
    <div ref={ref} className={cn(PANEL_BODY, 'gap-5 tight:gap-3 md:gap-10')}>
      <div>
        <Slate shown={inView}>SEQ 03 — THE CRAFT — 24 FPS</Slate>
        <RiseIn shown={inView} delayMs={80} variant="gate">
          <h2 className="gilt mt-3 text-4xl leading-tight tracking-tight md:text-6xl">
            Drag to see the grade
          </h2>
        </RiseIn>
      </div>

      <div className="grid gap-5 md:gap-12 lg:grid-cols-2 lg:items-center">
        <RiseIn shown={inView} delayMs={160}>
          <GradeSlider shown={inView} />
        </RiseIn>

        <div className="flex flex-col gap-5 md:gap-8">
          <ul className="metadata grid grid-cols-2 gap-x-6 text-xs md:text-sm">
            {editCraft.map((craft, index) => (
              <li key={craft.id}>
                <RiseIn shown={inView} delayMs={240 + index * 60}>
                  <span className="block border-b border-ink-line py-2 text-bone md:py-3">
                    {craft.name}
                  </span>
                </RiseIn>
              </li>
            ))}
          </ul>

          <RiseIn shown={inView} delayMs={420} className="tight:hidden">
            <p className="text-sm leading-relaxed text-bone-dim md:text-base">
              <span className="text-halation">Every kind of day: </span>
              {serviceCategories.map((category) => category.name).join(', ')}.
            </p>
          </RiseIn>
        </div>
      </div>
    </div>
  );
}
