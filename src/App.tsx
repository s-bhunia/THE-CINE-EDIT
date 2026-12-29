import { useLocation } from 'react-router';
import { Suspense, useEffect } from 'react';
import { AppLoader } from '@/components/chrome/AppLoader';
import { Header } from '@/components/chrome/Header';
import { Footer } from '@/components/chrome/Footer';
import { SafeAreaGuides } from '@/components/chrome/SafeAreaGuides';
import { Timecode } from '@/components/chrome/Timecode';
import { AudioToggle } from '@/components/chrome/AudioToggle';
import { WhatsAppFab } from '@/components/chrome/WhatsAppFab';
import { StageCurtain } from '@/components/chrome/StageCurtain';
import { StagedOutlet } from '@/components/chrome/StagedOutlet';
import { RouteProgress } from '@/components/chrome/RouteProgress';
import { useLenis } from '@/hooks/useLenis';
import { useIntroDone } from '@/hooks/useIntroDone';
import { bootStore } from '@/store/boot';
import { lazyExtra, prefetchRoutes } from '@/lib/lazyRetry';
import { linkTier } from '@/lib/network';
import { initAnalytics, trackPageview } from '@/lib/analytics';

const PREFETCH_AFTER_MS = { high: 1500, mid: 6000, low: 15000 };

const MediaDiagnostics = lazyExtra('MediaDiagnostics', () =>
  import('@/components/media/MediaDiagnostics').then((m) => ({
    default: m.MediaDiagnostics,
  })),
);

export default function App() {
  useLenis();
  const location = useLocation();
  const showDiagnostics = new URLSearchParams(location.search).get('diag') === 'media';
  // Only false for the life of a hard page load — client-side navigation keeps
  // App mounted and swaps just the routed <Outlet>, so the splash never replays.
  const introDone = useIntroDone();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    if (!introDone) return;
    const timer = setTimeout(prefetchRoutes, PREFETCH_AFTER_MS[linkTier()]);
    return () => clearTimeout(timer);
  }, [introDone]);

  useEffect(() => {
    trackPageview(location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-ink text-bone selection:bg-safelight selection:text-ink">
      {!introDone && <AppLoader onDone={bootStore.markIntroDone} />}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-safelight focus:text-ink focus:px-4 focus:py-2 metadata"
      >
        Skip to content
      </a>
      <RouteProgress />
      <StageCurtain />
      <SafeAreaGuides />
      <Header />
      <Timecode />
      <AudioToggle />
      <WhatsAppFab />

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 w-full min-h-screen focus:outline-none"
      >
        <Suspense fallback={<div className="min-h-screen bg-ink" />}>
          <StagedOutlet />
        </Suspense>
      </main>

      {showDiagnostics && (
        <Suspense fallback={null}>
          <MediaDiagnostics />
        </Suspense>
      )}
      <Footer />
    </div>
  );
}
