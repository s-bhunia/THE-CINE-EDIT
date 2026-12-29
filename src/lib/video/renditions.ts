import type { Tier } from '@/lib/network';
import type { Work } from '@/content/schema';

export type Renditions = Record<Tier, string>;

/** Longer films are already encoded near the mid bitrate, so they have no mid.mp4. */
const HAS_MID_UNDER_SECONDS = 60;

export function renditionsOf(work: Work): Renditions {
  const file = (name: string) => work.videoSrc.replace('full.mp4', name);
  return {
    high: work.videoSrc,
    mid: work.runtimeSeconds < HAS_MID_UNDER_SECONDS ? file('mid.mp4') : work.videoSrc,
    low: file('low.mp4'),
  };
}
