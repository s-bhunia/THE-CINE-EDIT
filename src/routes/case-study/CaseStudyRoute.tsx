import { useState } from 'react';
import { useLocation, useParams, Navigate } from 'react-router';
import { works } from '@/content/works';
import { Meta } from '@/components/seo/Meta';
import { Button } from '@/components/ui/Button';
import { Still } from '@/components/ui/Still';
import { FilmPlayer } from './FilmPlayer';
import { AdjacentClips } from './AdjacentClips';
import { analyticsEvents } from '@/lib/analytics';
import { toIsoDate } from '@/lib/format/date';

const UNNAMED_CLIENT = 'Private commission';

export function CaseStudyRoute() {
  const { slug } = useParams();
  const { state } = useLocation();
  const [copied, setCopied] = useState(false);
  const workIndex = works.findIndex((w) => w.slug === slug);
  const work = works[workIndex];

  if (!work) return <Navigate to="/404" replace />;

  const prev = works[(workIndex - 1 + works.length) % works.length]!;
  const next = works[(workIndex + 1) % works.length]!;

  const handleShare = async () => {
    const url = window.location.href;
    analyticsEvents.caseStudyShare(work.slug);

    if (navigator.share) {
      await navigator.share({ title: work.title, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article className="min-h-screen bg-ink pt-20">
      <Meta
        title={work.title}
        description={work.body[0]}
        image={`/og/${work.slug}.jpg`}
        type="video.movie"
        breadcrumbs={[
          { name: 'Reel', path: '/' },
          { name: 'Selects', path: '/work' },
          { name: work.title, path: `/work/${work.slug}` },
        ]}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'VideoObject',
          name: work.title,
          description: work.body[0],
          thumbnailUrl: `${window.location.origin}${work.posterAvif}`,
          uploadDate: toIsoDate(work.year),
          contentUrl: `${window.location.origin}${work.videoSrc}`,
          duration: `PT${Math.floor(work.runtimeSeconds / 60)}M${work.runtimeSeconds % 60}S`,
        }}
      />

      <FilmPlayer
        key={work.slug}
        work={work}
        next={next}
        autoPlay={Boolean((state as { play?: boolean } | null)?.play)}
      />

      {work.transcript && work.transcript.length > 0 ? (
        <details className="border-b border-ink-line">
          <summary className="metadata text-sm text-bone-dim hover:text-safelight transition-colors cursor-pointer px-6 py-6 max-w-[1920px] mx-auto">
            TRANSCRIPT
          </summary>
          <div className="max-w-[1920px] mx-auto px-6 pb-12">
            <dl className="flex flex-col border-t border-ink-line max-w-[90ch]">
              {work.transcript.map((cue) => (
                <div
                  key={cue.time}
                  className="grid grid-cols-1 sm:grid-cols-6 gap-2 sm:gap-6 border-b border-ink-line py-4"
                >
                  <dt className="metadata text-sm text-bone-dim sm:col-span-1">
                    {cue.time}
                  </dt>
                  <dd className="text-bone/90 sm:col-span-5">{cue.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </details>
      ) : null}

      <div className="max-w-[1920px] mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-6">
        <div className="lg:col-span-4 lg:col-start-2">
          <div className="sticky top-32">
            <h1 className="gilt text-4xl md:text-5xl leading-tight mb-8">{work.title}</h1>
            <div className="flex flex-col gap-4 metadata text-sm border-t border-ink-line pt-6">
              {work.client !== UNNAMED_CLIENT && (
                <div className="grid grid-cols-3">
                  <span className="text-bone-dim">Client</span>
                  <span className="col-span-2 text-bone">{work.client}</span>
                </div>
              )}
              <div className="grid grid-cols-3">
                <span className="text-bone-dim">Type</span>
                <span className="col-span-2 text-bone">{work.category}</span>
              </div>
              <div className="grid grid-cols-3">
                <span className="text-bone-dim">Venue</span>
                <span className="col-span-2 text-bone">{work.venue}</span>
              </div>
              <div className="grid grid-cols-3">
                <span className="text-bone-dim">Year</span>
                <span className="col-span-2 text-bone">{work.year}</span>
              </div>

              <div className="w-full h-px bg-ink-line my-4" />

              {Object.entries(work.credits).map(([key, val]) => (
                <div key={key} className="grid grid-cols-3">
                  <span className="text-bone-dim">{key}</span>
                  <span className="col-span-2 text-bone">{val}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/contact" variant="gold">
                Book a film like this
              </Button>
              <Button onClick={handleShare} variant="ghost">
                {copied ? 'Link copied' : 'Share'}
              </Button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-12">
          {work.body.map((paragraph, idx) => (
            <p key={idx} className="text-lg text-bone/90 max-w-[68ch]">
              {paragraph}
            </p>
          ))}

          <div className="flex flex-col gap-6 mt-8">
            {work.frameGrabs.map((grab, idx) => (
              <Still
                key={grab}
                src={grab}
                sizes="(min-width: 1024px) 50vw, 100vw"
                width={1600}
                height={900}
                alt={`${work.title}, frame ${idx + 1}`}
                className="h-auto w-full bg-ink-raise"
              />
            ))}
          </div>
        </div>
      </div>

      <AdjacentClips prev={prev} next={next} />
    </article>
  );
}
