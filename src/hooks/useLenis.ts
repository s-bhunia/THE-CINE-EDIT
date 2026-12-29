import { useEffect } from 'react';
import Lenis from 'lenis';
import { registerLenis } from '@/lib/scroll';

export function useLenis() {
  useEffect(() => {
    // Lenis smooths the mouse wheel. Touch already scrolls smoothly on its own.
    if (window.matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches)
      return;

    const lenis = new Lenis({
      lerp: 0.09,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
    });
    registerLenis(lenis);

    let frame = requestAnimationFrame(function raf(time: number) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    });

    return () => {
      cancelAnimationFrame(frame);
      registerLenis(null);
      lenis.destroy();
    };
  }, []);
}
