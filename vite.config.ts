import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import sharp from 'sharp';
import { site } from './src/content/site.ts';
import { works } from './src/content/works.ts';

const SOURCE_ONLY_PUBLIC_DIRS = ['assets/video', 'assets/photo', 'assets/hero/backup'];
export const BUILD_MANIFEST_PATH = '.build-manifest.json';

const PAGES = [
  {
    path: '',
    title: site.name,
    description: 'Wedding films, cut like cinema. Watch the reel and book the edit.',
  },
  {
    path: 'work',
    title: 'Selects',
    description: 'Wedding teasers, pre-wedding films, highlights and colour grading.',
  },
  {
    path: 'stills',
    title: 'Light Table',
    description: 'Photography and frame grabs from the archive.',
  },
  {
    path: 'experience',
    title: 'Experience',
    description: 'The career timeline behind The Cine Edit.',
  },
  {
    path: 'about',
    title: 'The Editor',
    description: `${site.editor}, wedding and cinematic film editor.`,
  },
  {
    path: 'contact',
    title: 'The Slate',
    description: `Book ${site.editor} for your wedding film.`,
  },
];

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** WhatsApp and Facebook never run the app, so each page ships its own preview tags. */
function pageHtml(
  shell: string,
  page: { path: string; title: string; description: string; image: string },
) {
  const title = page.title === site.name ? site.name : `${page.title} — ${site.name}`;
  const tags = Object.entries({
    'og:title': title,
    'og:description': page.description,
    'og:image': `${site.origin}${page.image}`,
    'og:url': `${site.origin}/${page.path}`,
    'og:type': 'website',
    'twitter:card': 'summary_large_image',
  }).map(
    ([name, content]) =>
      `<meta data-prerendered property="${name}" content="${escapeHtml(content)}" />`,
  );
  tags.push(
    `<meta data-prerendered name="description" content="${escapeHtml(page.description)}" />`,
  );
  return shell
    .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
    .replace('<!--page-meta-->', () => tags.join('\n    '));
}

interface ManifestChunk {
  name?: string;
  file: string;
  imports?: string[];
  isEntry?: boolean;
  isDynamicEntry?: boolean;
}

/** Every file each lazy chunk needs beyond the entry bundle; read by lazyRetry.ts. */
function lazyChunkFiles(manifest: Record<string, ManifestChunk>) {
  const graph = (key: string, seen = new Set<string>()): Set<string> => {
    const chunk = manifest[key];
    if (!chunk || seen.has(chunk.file)) return seen;
    seen.add(chunk.file);
    chunk.imports?.forEach((child) => graph(child, seen));
    return seen;
  };
  const entry = Object.keys(manifest).find((key) => manifest[key]?.isEntry) ?? '';
  const loaded = graph(entry);
  return Object.fromEntries(
    Object.entries(manifest)
      .filter(([, chunk]) => chunk.isDynamicEntry)
      .map(([key, chunk]) => [
        chunk.name,
        [...graph(key)].filter((file) => !loaded.has(file)).map((file) => `/${file}`),
      ]),
  );
}

function assembleSite(): Plugin {
  return {
    name: 'assemble-site',
    apply: 'build',
    async closeBundle() {
      const outDir = path.resolve('dist');
      await cp(path.resolve('public'), outDir, {
        recursive: true,
        filter: (source) =>
          !SOURCE_ONLY_PUBLIC_DIRS.some((dir) =>
            source.replaceAll('\\', '/').endsWith(`/public/${dir}`),
          ),
      });

      // The manifest exists only so scripts/check-budgets.mjs can walk the chunk
      // graph. Lift it out of dist so the deployment does not serve it.
      const manifest = path.join(outDir, '.vite', 'manifest.json');
      const chunks = lazyChunkFiles(JSON.parse(await readFile(manifest, 'utf8')));
      await copyFile(manifest, path.resolve(BUILD_MANIFEST_PATH));
      await rm(path.join(outDir, '.vite'), { recursive: true, force: true });

      const template = await readFile(path.join(outDir, 'index.html'), 'utf8');
      const shell = template.replace(
        '<!--chunks-->',
        () => `<script>window.__chunks=${JSON.stringify(chunks)}</script>`,
      );
      const films = works.map((work) => ({
        path: `work/${work.slug}`,
        title: work.title,
        description: work.body[0] ?? work.title,
        image: `/og/${work.slug}.jpg`,
      }));
      await Promise.all([
        ...works.map((work) =>
          sharp(path.join('public', work.posterAvif))
            .resize(1200, 630)
            .jpeg({ quality: 78 })
            .toFile(path.join(outDir, 'og', `${work.slug}.jpg`)),
        ),
        ...[
          ...PAGES.map((page) => ({ ...page, image: '/og/default.jpg' })),
          ...films,
        ].map(async (page) => {
          const dir = path.join(outDir, page.path);
          await mkdir(dir, { recursive: true });
          await writeFile(path.join(dir, 'index.html'), pageHtml(shell, page));
        }),
      ]);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), assembleSite()],
  server: {
    port: process.env.PORT ? Number(process.env.PORT) : 5173,
    strictPort: false,
  },
  preview: {
    port: process.env.PORT ? Number(process.env.PORT) : 4173,
    strictPort: false,
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  build: {
    // assembleSite copies public/ itself, leaving out gigabytes of source footage.
    copyPublicDir: false,
    manifest: true,
    modulePreload: {
      resolveDependencies: (_filename, deps) =>
        deps.filter((dep) => !dep.includes('motion') && !dep.includes('hls')),
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/hls\.js/.test(id)) return 'hls';
        },
      },
    },
    target: 'esnext',
    minify: 'oxc',
  },
});
