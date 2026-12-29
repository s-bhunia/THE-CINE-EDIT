import { experience } from '@/content';
import type { ExperienceEntry } from '@/types/content';

export const chronological = [...experience].sort((a, b) => a.startYear - b.startYear);

export function whenOf({ when, startYear, endYear }: ExperienceEntry) {
  return (
    when ?? `${Math.floor(startYear)} — ${endYear ? Math.floor(endYear) : 'PRESENT'}`
  );
}
