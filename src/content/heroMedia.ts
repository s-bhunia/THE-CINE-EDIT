/**
 * /assets/** is served immutable for a year, so bump this on every hero
 * re-encode and keep the poster preload in index.html on the same value.
 */
export const HERO_MEDIA_VERSION = '3';

const query = `?v=${HERO_MEDIA_VERSION}`;

export const heroMedia = {
  /** Always full quality: 1080 lines either way, the upright one cropped for phones. */
  loops: {
    wide: `/assets/hero/loop-1080p.mp4${query}`,
    tall: `/assets/hero/loop-tall.mp4${query}`,
  },
  poster: `/assets/hero/poster.avif${query}`,
};
