import { site } from '@/content/site';
import { about } from '@/content/about';
import { Meta } from '@/components/seo/Meta';
import { ReelStage } from '@/components/gl/ReelStage';
import { SocialRow } from '@/components/ui/SocialRow';
import { PortraitDissolve } from './PortraitDissolve';

export function AboutRoute() {
  return (
    <article className="pt-32 lg:pt-28 px-6 pb-24 max-w-[1920px] mx-auto min-h-screen">
      <Meta
        title="The Editor"
        description={`${site.editor} — wedding and cinematic film editor profile, philosophy, and technical workflow.`}
      />

      <div className="mb-12 lg:mb-8 border-b border-ink-line pb-4">
        <span className="metadata text-bone-dim">THE EDITOR — PROFILE</span>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-center gap-12 lg:gap-[5vw]">
        <div className="portrait-fit gilt-frame flex-none self-center lg:self-start lg:sticky lg:top-[5.5rem] bg-ink-raise overflow-hidden">
          <PortraitDissolve alt={site.editor} />

          <div className="absolute -bottom-[9%] -right-[9%] w-[48%] aspect-square z-20 hidden lg:block pointer-events-none">
            <ReelStage />
          </div>
        </div>

        <div className="min-w-0 lg:flex-1 lg:max-w-3xl flex flex-col gap-12 lg:gap-8 pt-8 lg:pt-4">
          <h1 className="text-4xl text-bone tracking-tight uppercase metadata">
            {site.editor}
          </h1>

          <div className="flex flex-col gap-6 text-lg text-bone/90 max-w-[60ch]">
            {about.bio.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          <SocialRow />

          <blockquote className="my-12 lg:my-4">
            <p className="font-display gilt text-4xl lg:text-5xl leading-tight tracking-tight">
              &ldquo;{about.philosophy}&rdquo;
            </p>
          </blockquote>

          <div className="mt-12 border-t border-ink-line pt-8">
            <span className="metadata text-bone-dim mb-6 block">
              STUDIO SPECIFICATIONS
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 metadata text-sm">
              {Object.entries(about.gear).map(([key, value]) => (
                <div
                  key={key}
                  className="flex justify-between border-b border-ink-raise pb-2"
                >
                  <span className="text-bone-dim">{key}</span>
                  <span className="text-bone">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-ink-line pt-8">
            <span className="metadata text-bone-dim mb-6 block">FOR PRODUCERS</span>
            <div className="grid grid-cols-1 gap-y-4 metadata text-sm">
              {Object.entries(about.producerNotes).map(([key, value]) => (
                <div
                  key={key}
                  className="grid grid-cols-3 border-b border-ink-raise pb-2"
                >
                  <span className="text-bone-dim">{key}</span>
                  <span className="col-span-2 text-bone">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
