export type Tier = 'low' | 'mid' | 'high';

const LOW_BELOW_KBPS = 700;
const MID_BELOW_KBPS = 2500;

export function tierFor(kbps: number): Tier {
  if (kbps < LOW_BELOW_KBPS) return 'low';
  return kbps < MID_BELOW_KBPS ? 'mid' : 'high';
}

/** Speed of the boot download itself, which also works where navigator.connection does not. */
function measuredKbps(): number {
  const boot = (
    performance.getEntriesByType('resource') as PerformanceResourceTiming[]
  ).filter((entry) => /\.(js|css|woff2)/.test(entry.name) && entry.transferSize > 0);
  const bytes = boot.reduce((sum, entry) => sum + entry.transferSize, 0);
  if (bytes < 60_000) return Infinity;
  const start = Math.min(...boot.map((entry) => entry.requestStart));
  const end = Math.max(...boot.map((entry) => entry.responseEnd));
  return (bytes * 8) / Math.max(1, end - start);
}

let measured: number | null = null;

export function linkTier(): Tier {
  const { connection } = navigator as Navigator & {
    connection?: { downlink?: number; saveData?: boolean };
  };
  if (connection?.saveData) return 'low';
  measured ??= measuredKbps();
  return tierFor(Math.min(measured, (connection?.downlink || Infinity) * 1000));
}

const HEAD_START_S = 2;

/** Seconds of video that must be in hand for the rest to arrive before it is played. */
export function secondsNeeded(
  ahead: number,
  elapsedMs: number,
  duration: number,
): number {
  const secondsPerSecond = ahead / Math.max(0.001, elapsedMs / 1000);
  const shortfall = duration * (1 - secondsPerSecond) * 1.1;
  return Math.min(duration - 0.2, Math.max(HEAD_START_S, shortfall));
}
