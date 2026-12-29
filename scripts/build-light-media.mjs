import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';

const run = promisify(execFile);
const force = process.argv.includes('--force');
const works = readdirSync('public/assets/works').map(
  (slug) => `public/assets/works/${slug}`,
);

const RUNGS = {
  low: { width: 426, height: 240, kbps: 230, audio: 48 },
  mid: { width: 854, height: 480, kbps: 800, audio: 96 },
};
const MID_WORTH_IT_KBPS = 1200;
const IMAGE_WIDTH = 640;
/** The pictures on the home page's film reel, in order. */
const RIBBON = [
  'banners/why-1920',
  'works/wedding-highlights-reel/grab-2',
  'works/prewedding-film-riverside/grab-1',
  'banners/craft-1920',
  'works/prewedding-reel-golden-hour/grab-3',
  'banners/words-1920',
  'works/wedding-reel-sangeet/grab-3',
  'works/wedding-reel-ceremony/grab-2',
];

async function kbpsOf(file) {
  const { stdout } = await run('ffprobe', [
    ...['-v', 'error', '-show_entries', 'format=bit_rate', '-of', 'csv=p=0', file],
  ]);
  return Number(stdout) / 1000;
}

async function encode(source, target, { width, height, kbps, audio }) {
  if (existsSync(target) && !force) return;
  await run('ffmpeg', [
    ...['-v', 'error', '-y', '-i', source, '-threads', '4'],
    ...['-vf', `scale=${width}:${height}:flags=lanczos,format=yuv420p`, '-r', '30'],
    ...['-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'main', '-g', '60'],
    ...['-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps * 1.2)}k`],
    ...['-bufsize', `${kbps * 2}k`],
    ...(audio ? ['-c:a', 'aac', '-b:a', `${audio}k`, '-ac', '2'] : ['-an']),
    ...['-movflags', '+faststart', target],
  ]);
  console.log(target);
}

/** Phones get the full 1080 lines, cropped upright, rather than a smaller picture. */
async function encodeUprightHero() {
  const target = 'public/assets/hero/loop-tall.mp4';
  if (existsSync(target) && !force) return;
  await run('ffmpeg', [
    ...['-v', 'error', '-y', '-i', 'public/assets/hero/loop-1080p.mp4', '-an'],
    ...['-vf', 'crop=720:1080,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryslow'],
    ...['-tune', 'film', '-profile:v', 'high', '-crf', '25.5', '-maxrate', '1450k'],
    ...['-bufsize', '2900k', '-g', '100', '-movflags', '+faststart', target],
  ]);
}

async function buildVideos() {
  await encodeUprightHero();
  const jobs = [
    [
      'public/assets/showreel/showreel-1080p.mp4',
      'public/assets/showreel/showreel-low.mp4',
      RUNGS.low,
    ],
    [
      'public/assets/showreel/showreel-1080p.mp4',
      'public/assets/showreel/showreel-mid.mp4',
      RUNGS.mid,
    ],
  ];
  for (const dir of works) {
    const full = `${dir}/full.mp4`;
    jobs.push([full, `${dir}/low.mp4`, RUNGS.low]);
    if ((await kbpsOf(full)) > MID_WORTH_IT_KBPS)
      jobs.push([full, `${dir}/mid.mp4`, RUNGS.mid]);
  }
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await encode(...job);
  };
  await Promise.all([worker(), worker()]);
}

/** Cut to the reel's own texture size: resizing in the browser stalls the scroll. */
async function buildRibbon() {
  mkdirSync('public/assets/ribbon', { recursive: true });
  for (const [index, name] of RIBBON.entries()) {
    const target = `public/assets/ribbon/${index + 1}.avif`;
    if (existsSync(target) && !force) continue;
    await sharp(`public/assets/${name}.avif`)
      .resize(960, 540)
      .avif({ quality: 55 })
      .toFile(target);
  }
}

async function buildImages() {
  await buildRibbon();
  const folders = [...works, 'public/assets/stills'];
  const placeholders = {};
  for (const dir of folders) {
    for (const file of readdirSync(dir)) {
      if (!/\.avif$/.test(file) || file.includes(`-${IMAGE_WIDTH}`)) continue;
      const source = path.posix.join(dir, file);
      const small = source.replace('.avif', `-${IMAGE_WIDTH}.avif`);
      if (!existsSync(small) || force) {
        await sharp(source).resize(IMAGE_WIDTH).avif({ quality: 50 }).toFile(small);
      }
      const tiny = await sharp(source).resize(16).webp({ quality: 30 }).toBuffer();
      placeholders[source.replace('public', '')] = tiny.toString('base64');
    }
  }
  writeFileSync(
    'src/content/placeholders.json',
    `${JSON.stringify(placeholders, null, 2)}\n`,
  );
}

await Promise.all([
  process.argv.includes('--images') || buildVideos(),
  process.argv.includes('--videos') || buildImages(),
]);
