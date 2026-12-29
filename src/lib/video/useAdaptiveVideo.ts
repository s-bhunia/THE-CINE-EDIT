import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { linkTier } from '@/lib/network';
import type { Renditions } from './renditions';

const STALL_MS = 1800;

/**
 * Owns the element's src: starts on the rendition the connection can carry and
 * steps down, keeping the position, whenever playback stalls.
 */
export function useAdaptiveVideo(
  ref: RefObject<HTMLVideoElement | null>,
  renditions: Renditions,
) {
  const { high, mid, low } = renditions;
  const rungs = useMemo(() => [...new Set([high, mid, low])], [high, mid, low]);
  const [src, setSrc] = useState(() => renditions[linkTier()]);
  const [buffering, setBuffering] = useState(false);
  const resume = useRef<number | null>(null);

  const active = rungs.includes(src) ? src : renditions[linkTier()];

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let stall: ReturnType<typeof setTimeout> | undefined;

    const settle = () => {
      clearTimeout(stall);
      setBuffering(false);
    };
    const wait = () => {
      if (video.paused) return;
      setBuffering(true);
      clearTimeout(stall);
      stall = setTimeout(() => {
        const next = rungs[rungs.indexOf(active) + 1];
        if (!next || video.paused) return;
        resume.current ??= video.currentTime;
        setSrc(next);
      }, STALL_MS);
    };
    const restore = () => {
      if (resume.current !== null) video.currentTime = resume.current;
      resume.current = null;
    };

    video.addEventListener('loadedmetadata', restore);
    video.addEventListener('play', wait);
    video.addEventListener('waiting', wait);
    for (const name of ['playing', 'pause', 'ended', 'error'] as const) {
      video.addEventListener(name, settle);
    }
    video.src = active;
    if (resume.current !== null) {
      video.preload = 'auto';
      void video.play().catch(() => {});
    }

    return () => {
      clearTimeout(stall);
      video.removeEventListener('loadedmetadata', restore);
      video.removeEventListener('play', wait);
      video.removeEventListener('waiting', wait);
      for (const name of ['playing', 'pause', 'ended', 'error'] as const) {
        video.removeEventListener(name, settle);
      }
    };
  }, [ref, rungs, active]);

  useEffect(() => {
    const video = ref.current;
    return () => {
      if (!video) return;
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [ref]);

  return { buffering };
}
