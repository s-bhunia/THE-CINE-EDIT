import { useState } from 'react';
import { LoupeImage } from './LoupeImage';
import { Lightbox } from './Lightbox';
import { contactSheet } from './contactSheet';
import { Meta } from '@/components/seo/Meta';

export function LightTableRoute() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <div className="pt-32 px-6 pb-24 max-w-[1920px] mx-auto min-h-screen">
      <Meta
        title="Light Table"
        description="Photography and frame grabs from the archive, presented as a contact sheet."
        breadcrumbs={[
          { name: 'Reel', path: '/' },
          { name: 'Light Table', path: '/stills' },
        ]}
      />
      <div className="mb-12 border-b border-ink-line pb-4">
        <span className="metadata text-bone-dim block mb-2">LIGHT TABLE — 35MM</span>
        <h1 className="gilt text-5xl md:text-7xl">Light Table</h1>
      </div>

      <div className="columns-2 gap-3 md:columns-3 md:gap-4 xl:columns-4">
        {contactSheet.map((still, idx) => (
          <div key={still.src} className="mb-4 flex break-inside-avoid flex-col gap-1">
            <LoupeImage
              src={still.src}
              alt={`Frame ${still.frame}`}
              onClick={() => setActiveIndex(idx)}
            />
            <span className="metadata text-xs text-bone-dim px-1">{still.frame}</span>
          </div>
        ))}
      </div>

      {activeIndex !== null && (
        <Lightbox
          items={contactSheet.map((s) => ({ src: s.src, alt: `Frame ${s.frame}` }))}
          index={activeIndex}
          onClose={() => setActiveIndex(null)}
          onNavigate={setActiveIndex}
        />
      )}
    </div>
  );
}
