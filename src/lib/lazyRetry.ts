import { lazy, type ComponentType } from 'react';

type Importer<T> = () => Promise<{ default: T }>;

declare global {
  interface Window {
    /** Files behind each lazy chunk, written into index.html by the build. */
    __chunks?: Record<string, string[]>;
  }
}

const RETRY_DELAYS_MS = [600, 1500, 3500];

const routeNames: string[] = [];
const listeners = new Set<() => void>();
let pendingRoutes = 0;

const setPending = (delta: number) => {
  pendingRoutes += delta;
  listeners.forEach((listener) => listener());
};

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function download(file: string) {
  for (const delay of [...RETRY_DELAYS_MS, 0]) {
    try {
      const response = await fetch(file);
      if (response.ok) return void (await response.arrayBuffer());
    } catch {}
    await pause(delay);
  }
  throw new Error(`Could not download ${file}`);
}

/**
 * A browser never retries a module whose import() failed once, so the files are
 * first brought into the HTTP cache by fetch, which can be retried.
 */
const warm = (name: string) => Promise.all((window.__chunks?.[name] ?? []).map(download));

/** For extras the page can live without: if they never arrive, nothing renders. */
export function lazyExtra<T extends ComponentType<any>>(name: string, load: Importer<T>) {
  return lazy(async () => {
    try {
      await warm(name);
      return await load();
    } catch {
      return { default: (() => null) as unknown as T };
    }
  });
}

export function lazyRoute(name: string, load: Importer<ComponentType>) {
  routeNames.push(name);
  return lazy(async () => {
    setPending(1);
    try {
      await warm(name);
      return await load();
    } finally {
      setPending(-1);
    }
  });
}

export function prefetchRoutes() {
  routeNames.forEach((name) => void warm(name).catch(() => {}));
}

export const routePending = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => pendingRoutes > 0,
};
