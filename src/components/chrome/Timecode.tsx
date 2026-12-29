import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { fromScrollProgress } from '@/lib/format/timecode';

const REEL_SECONDS = 120;
const FPS = 24;

/** The gold playhead along the top edge, plus the running timecode on the home reel. */
export function Timecode() {
  const { pathname } = useLocation();
  const lineRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    let travel = 0;
    const showsCode = window.matchMedia('(min-width: 768px)').matches;
    const drivenByCss = CSS.supports('animation-timeline: scroll()');
    if (drivenByCss && !showsCode) return;

    const write = () => {
      frame = 0;
      const progress = travel > 0 ? Math.min(1, Math.max(0, window.scrollY / travel)) : 0;
      if (!drivenByCss && lineRef.current)
        lineRef.current.style.transform = `scaleX(${progress})`;
      if (showsCode && codeRef.current) {
        codeRef.current.textContent = fromScrollProgress(progress, REEL_SECONDS, FPS);
      }
    };
    const request = () => {
      frame ||= requestAnimationFrame(write);
    };

    // Reading the page height forces a layout, so it is only read when it changes.
    const observer = new ResizeObserver(() => {
      travel = document.documentElement.scrollHeight - window.innerHeight;
      request();
    });
    observer.observe(document.body);
    window.addEventListener('scroll', request, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', request);
    };
  }, [pathname]);

  return (
    <>
      <div
        ref={lineRef}
        aria-hidden="true"
        className="scroll-line pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-safelight"
      />
      {pathname === '/' && (
        <span
          ref={codeRef}
          aria-hidden="true"
          className="metadata pointer-events-none fixed bottom-6 left-6 z-50 hidden text-xs tracking-widest text-bone-dim md:block short:hidden"
        />
      )}
    </>
  );
}
