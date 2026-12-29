import { ExperienceEntrySchema, type ExperienceEntry } from './schema';

export const TRACKS: { id: ExperienceEntry['track']; label: string }[] = [
  { id: 'V2', label: 'V2 — FILMS' },
  { id: 'V1', label: 'V1 — STUDIO' },
  { id: 'R1', label: 'R1 — REELS' },
  { id: 'FX', label: 'FX — COLOUR' },
];

const experienceData = [
  {
    id: 'doc-feature-assembly',
    track: 'V2' as const,
    title: 'Doc Feature Assembly',
    role: 'Assembly Editor',
    startYear: 2019,
    endYear: 2020.5,
    detail:
      'Cut the first assembly pass on a feature-length documentary from 40 hours of interview and verite footage down to a 3-hour selects reel for the director.',
    image: '/assets/process/ingest.avif',
  },
  {
    id: 'freelance-studio-a',
    track: 'V1' as const,
    title: 'Freelance Editor — Studio A',
    role: 'Freelance Editor',
    startYear: 2018.25,
    endYear: 2020.25,
    detail:
      'Cut wedding highlight films and same-day-edit pieces for a regional studio, establishing the pacing and sound-design approach later carried into independent work.',
    image: '/assets/banners/process-1920.avif',
  },
  {
    id: 'senior-editor-cine-edit',
    track: 'V1' as const,
    title: 'Senior Editor — The Cine Edit',
    role: 'Senior Editor',
    startYear: 2023,
    endYear: undefined,
    detail:
      'Leading edit and color on wedding films and commercial work end to end: ingest, assembly, grade, and delivery, with a documentary-first approach to structuring a couple’s day. Cut in Premiere Pro and DaVinci Resolve, finished in After Effects and Photoshop.',
    image: '/assets/process/timeline.avif',
  },
  {
    id: 'riya-tarun',
    track: 'V2' as const,
    title: 'Riya Weds Tarun',
    role: 'Wedding teaser, edit and grade',
    when: '2025',
    startYear: 2025,
    endYear: 2025.5,
    detail:
      'From the turmeric morning to the sacred fire: a full Bengali wedding held in two and a half minutes, graded warm around the reds and golds of the day.',
    image: '/assets/banners/timeline-riya.avif',
    film: '/work/riya-weds-tarun',
  },
  {
    id: 'slog3-grades',
    track: 'FX' as const,
    title: 'S-Log3 to Final Grade',
    role: 'Colour grading series',
    when: '2025',
    startYear: 2025.25,
    endYear: 2026,
    detail:
      'Before-and-after reels that wipe the flat camera picture into the finished colour, shot by shot, so couples and studios can see exactly what the grade adds.',
    image: '/assets/grade/graded-1280.avif',
    film: '/work/slog3-colour-grade',
  },
  {
    id: 'biki-debashrita',
    track: 'V2' as const,
    title: 'Biki & Debashrita',
    role: 'Pre-wedding film, edit and grade',
    when: '2025',
    startYear: 2025.5,
    endYear: 2026,
    detail:
      'A shoreline pre-wedding film cut to breathe: driftwood, wind and two people who forgot the camera was there.',
    image: '/assets/banners/timeline-biki.avif',
    film: '/work/biki-debashrita-prewedding',
  },
  {
    id: 'sonu-subhechchha',
    track: 'V2' as const,
    title: 'Sonu × Subhechchha',
    role: 'Engagement and save-the-date film',
    when: '22 November 2026',
    startYear: 2026.89,
    endYear: 2027.5,
    detail:
      'The film that opens this site. Black and white gives way to a red dress at the water’s edge, and the date is written in the sand.',
    image: '/assets/banners/timeline-sonu.avif',
    film: '/',
  },
  {
    id: 'studio-reels',
    track: 'R1' as const,
    title: 'Reels for Other Studios',
    role: 'Edit and grade credits on Instagram',
    when: 'November to December 2026',
    startYear: 2026.9,
    endYear: 2027.5,
    detail:
      'Editing and colour for fellow wedding studios, among them the “Sajna” reel for Mon Chitra on 6 December and joint posts with Biswajit Photography.',
    image: '/assets/banners/words-900.avif',
  },
];

export const experience = experienceData.map((entry) =>
  ExperienceEntrySchema.parse(entry),
);
