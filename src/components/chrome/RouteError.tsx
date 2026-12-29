import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';

const reload = () => window.location.reload();

export function RouteError() {
  useEffect(() => {
    window.addEventListener('online', reload);
    return () => window.removeEventListener('online', reload);
  }, []);

  return (
    <div
      role="alert"
      className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center"
    >
      <h1 className="font-display gilt text-4xl md:text-6xl">The reel slipped.</h1>
      <p className="max-w-[40ch] text-bone-dim">
        This page did not finish loading, most likely because the connection dropped. It
        will reload by itself when you are back online.
      </p>
      <Button onClick={reload}>Try again</Button>
    </div>
  );
}
