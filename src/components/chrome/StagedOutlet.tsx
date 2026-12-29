import { useEffect, useRef, useState } from 'react';
import { useLocation, useOutlet } from 'react-router';
import { audioEngine } from '@/lib/audio/engine';
import { scrollToTop } from '@/lib/scroll';
import { bootStore } from '@/store/boot';
import { curtain } from '@/store/curtain';

/** Sits inside the page's Suspense boundary, so it runs once the page is really there. */
function PageReady() {
  useEffect(() => {
    if (bootStore.getSnapshot()) void curtain.open();
    else bootStore.markRouteReady();
  }, []);
  return null;
}

/**
 * Keeps the outgoing page on stage until the curtain has closed over it, then
 * swaps in the next one behind it. The curtain stays shut until that page is ready.
 */
export function StagedOutlet() {
  const outlet = useOutlet();
  const { pathname, hash } = useLocation();
  const [staged, setStaged] = useState(pathname);
  const page = useRef(outlet);
  if (staged === pathname) page.current = outlet;

  const closing = useRef(false);
  const next = useRef(pathname);
  next.current = pathname;

  useEffect(() => {
    if (staged === pathname) {
      // Turned back before the curtain had closed: this page is still on stage.
      if (closing.current) void curtain.open();
      closing.current = false;
      return;
    }
    let cancelled = false;
    const swap = () => {
      if (cancelled) return;
      closing.current = false;
      if (!hash) scrollToTop();
      setStaged(next.current);
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      swap();
      return;
    }
    closing.current = true;
    void audioEngine.init().then(() => audioEngine.play('reel-spool'));
    void curtain.close().then(swap);
    return () => {
      cancelled = true;
    };
  }, [pathname, staged, hash]);

  return (
    <>
      {page.current}
      <PageReady key={staged} />
    </>
  );
}
