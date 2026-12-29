import { useEffect, useState, useSyncExternalStore } from 'react';
import { routePending } from '@/lib/lazyRetry';
import { LoaderMark } from './LoaderMark';

/** Quick pages should not flash a loader behind the curtain. */
const SHOW_AFTER_MS = 350;

export function RouteProgress() {
  const pending = useSyncExternalStore(routePending.subscribe, routePending.getSnapshot);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setShown(true), SHOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setShown(false);
    };
  }, [pending]);

  if (!shown) return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="end-card pointer-events-none fixed inset-0 z-[295] grid place-items-center"
    >
      <LoaderMark />
    </div>
  );
}
