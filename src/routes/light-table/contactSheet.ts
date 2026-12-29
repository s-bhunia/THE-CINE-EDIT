import { stills } from '@/content/stills';
import { works } from '@/content/works';

const NOT_A_CLEAN_FRAME = new Set([
  'colour-grade-comparison',
  'colour-grade-seaside',
  'slog3-colour-grade',
  'prewedding-film-riverside',
]);

/** The studio stills, then two frames out of each finished film. */
export const contactSheet = [
  ...stills.map(({ src, frame }) => ({ src, frame })),
  ...works
    .filter((work) => !NOT_A_CLEAN_FRAME.has(work.slug))
    .flatMap((work) => work.frameGrabs.slice(1)),
].map((entry, index) =>
  typeof entry === 'string'
    ? { src: entry, frame: `${String(index + 1).padStart(2, '0')}A` }
    : entry,
);
