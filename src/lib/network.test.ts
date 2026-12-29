import { describe, expect, it } from 'vitest';
import { showreel } from '@/content/showreel';
import { heroMedia } from '@/content/heroMedia';
import { works } from '@/content/works';
import { renditionsOf } from '@/lib/video/renditions';
import { secondsNeeded, tierFor } from './network';

const encoded = Object.keys(
  import.meta.glob('/public/assets/{works,hero,showreel}/**/*.mp4'),
);

describe('tierFor', () => {
  it('maps link speed onto a rendition', () => {
    expect(tierFor(400)).toBe('low');
    expect(tierFor(1600)).toBe('mid');
    expect(tierFor(6000)).toBe('high');
    expect(tierFor(Infinity)).toBe('high');
  });
});

describe('secondsNeeded', () => {
  it('asks for a short head start when the clip arrives faster than it plays', () => {
    expect(secondsNeeded(6, 2000, 33)).toBe(2);
  });

  it('asks for more of the clip the slower it arrives, and never more than there is', () => {
    expect(secondsNeeded(5, 10_000, 33)).toBeCloseTo(18.15);
    expect(secondsNeeded(1, 20_000, 33)).toBeCloseTo(32.8);
  });
});

describe('renditions', () => {
  it('points every tier at a file that exists', () => {
    const files = [...works.map(renditionsOf), showreel.sources, heroMedia.loops]
      .flatMap((set) => Object.values(set))
      .map((src) => `/public${src.split('?')[0]}`);
    expect(files.filter((file) => !encoded.includes(file))).toEqual([]);
  });
});
