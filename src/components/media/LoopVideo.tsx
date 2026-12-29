import { useCallback, useEffect, useRef, useState } from 'react';
import { useMediaCapability } from '@/hooks/useMediaCapability';
import { bootStore } from '@/store/boot';
import { secondsNeeded } from '@/lib/network';

interface LoopVideoProps {
  loops: { wide: string; tall: string };
  posterSrc: string;
  onVideoElement?: (element: HTMLVideoElement | null) => void;
  plateHidden?: boolean;
  /** Held false while the boot splash covers the screen, so the loop is not
   *  already mid-shot by the time anyone can see it. */
  startWhen?: boolean;
  /** True once something opaque is over the plate. Pausing also idles the GL
   *  plate, which only runs its rAF while the video is playing. */
  paused?: boolean;
  /** Keeps the boot splash up until the poster is decoded and the clip can
   *  play through, so the plate is never revealed black. */
  holdsBoot?: boolean;
}

const UPRIGHT_PHONE = '(max-width: 768px) and (orientation: portrait)';
const HAVE_METADATA = 1;
const HAVE_CURRENT_DATA = 2;
const HAVE_ENOUGH_DATA = 4;
/** A download that has not moved for this long is not going to finish. */
const GIVE_UP_AFTER_MS = 12000;
/** Browsers stop downloading once they are content, well short of the whole clip. */
const SETTLED_AFTER_MS = 2500;

export function LoopVideo({
  loops,
  posterSrc,
  onVideoElement,
  plateHidden = false,
  startWhen = true,
  paused = false,
  holdsBoot = false,
}: LoopVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);
  // Decided once: only the hard load that shows the splash waits on this clip.
  const [booting] = useState(() => holdsBoot && !bootStore.getSnapshot());
  const { allowHeroVideo } = useMediaCapability();
  const [showVideo, setShowVideo] = useState(false);
  const [src] = useState(() =>
    window.matchMedia(UPRIGHT_PHONE).matches ? loops.tall : loops.wide,
  );
  // The poster goes first: on a thin connection the clip would starve it.
  const [posterReady, setPosterReady] = useState(false);

  const attemptPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const started = video.play();
    if (!started) return;
    void started.catch(() => {
      // A refusal here is usually a backgrounded tab rather than a starved
      // buffer, and reloading would throw away data already held — with no
      // autoplay attribute left to fall back on, nothing would restart it.
      // The visibilitychange handler below covers that case, so only force a
      // fetch when the media genuinely has nothing to play.
      if (video.readyState >= HAVE_CURRENT_DATA) return;
      video.preload = 'auto';
      video.load();
      video.addEventListener('canplay', () => void video.play().catch(() => {}), {
        once: true,
      });
    });
  }, []);

  // Read through a ref so a change of heart about playback never re-runs the
  // effect below — its cleanup strips the src, which would throw away the
  // buffer and hand GlCanvas a null element mid-scene.
  const startWhenRef = useRef(startWhen);
  startWhenRef.current = startWhen;

  useEffect(() => {
    const video = videoRef.current;
    onVideoElement?.(video);
    if (!video || !allowHeroVideo) return;

    const reveal = () => setShowVideo(true);
    video.addEventListener('playing', reveal);
    if (!video.paused) reveal();

    const syncWithVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (startWhenRef.current) attemptPlay();
      } else {
        video.pause();
      }
    };
    document.addEventListener('visibilitychange', syncWithVisibility);

    return () => {
      video.removeEventListener('playing', reveal);
      document.removeEventListener('visibilitychange', syncWithVisibility);
      video.pause();
      video.removeAttribute('src');
      video.load();
      onVideoElement?.(null);
    };
  }, [allowHeroVideo, onVideoElement, attemptPlay]);

  useEffect(() => {
    const poster = posterRef.current;
    if (!poster) return;
    const hold = booting ? bootStore.hold() : null;
    const done = () => {
      setPosterReady(true);
      hold?.release();
    };
    if (poster.complete) {
      done();
      return;
    }
    poster.addEventListener('load', done, { once: true });
    poster.addEventListener('error', done, { once: true });
    return () => {
      poster.removeEventListener('load', done);
      poster.removeEventListener('error', done);
      hold?.release();
    };
  }, [booting]);

  // The splash waits until the clip can play to its end without stopping.
  useEffect(() => {
    const video = videoRef.current;
    if (!booting || !video || !allowHeroVideo) return;
    const hold = bootStore.hold();
    let startedAt = 0;
    let giveUp: ReturnType<typeof setTimeout> | undefined;

    const measure = () => {
      const { buffered, duration } = video;
      const enough = video.readyState >= HAVE_ENOUGH_DATA;
      // Safari can be ready to play without ever saying what it has buffered.
      if (enough && buffered.length === 0) return hold.release();
      if (!duration || buffered.length === 0) return;
      startedAt ||= performance.now();
      const ahead = buffered.end(buffered.length - 1);
      const needed = secondsNeeded(ahead, performance.now() - startedAt, duration);
      if (enough && ahead >= needed) return hold.release();
      hold.progress(ahead / needed);
      clearTimeout(giveUp);
      giveUp = setTimeout(hold.release, enough ? SETTLED_AFTER_MS : GIVE_UP_AFTER_MS);
    };
    const events = ['progress', 'loadeddata', 'canplay', 'canplaythrough'] as const;
    for (const name of events) video.addEventListener(name, measure);
    video.addEventListener('error', hold.release);
    giveUp = setTimeout(hold.release, GIVE_UP_AFTER_MS * 2);
    measure();

    return () => {
      for (const name of events) video.removeEventListener(name, measure);
      video.removeEventListener('error', hold.release);
      clearTimeout(giveUp);
      hold.release();
    };
  }, [booting, allowHeroVideo]);

  // iPhones buffer nothing until playback has been asked for.
  useEffect(() => {
    const video = videoRef.current;
    if (!booting || !posterReady || !video || startWhenRef.current) return;
    void video
      .play()
      .then(() => {
        if (!startWhenRef.current) video.pause();
      })
      .catch(() => {});
  }, [booting, posterReady]);

  // Playback is deliberately not an autoplay attribute: it starts here, rewound,
  // once the splash has lifted, and stops again whenever the plate is covered.
  // The rewind is guarded so it only happens on that first start — scrolling
  // back up to an uncovered hero should resume, not jump to the head of the clip.
  const hasStarted = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !allowHeroVideo || !startWhen || !posterReady) return;

    if (paused) {
      video.pause();
      return;
    }

    video.preload = 'auto';
    if (!hasStarted.current) {
      hasStarted.current = true;
      if (video.readyState >= HAVE_METADATA && video.currentTime > 0) {
        video.currentTime = 0;
      }
    }
    attemptPlay();
  }, [allowHeroVideo, startWhen, paused, posterReady, attemptPlay]);

  return (
    <div className="relative w-full h-full bg-ink">
      <img
        ref={posterRef}
        src={posterSrc}
        alt=""
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {allowHeroVideo && (
        <video
          ref={videoRef}
          loop
          muted
          playsInline
          preload={posterReady ? 'auto' : 'none'}
          aria-hidden="true"
          tabIndex={-1}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${showVideo && !plateHidden ? 'opacity-100' : 'opacity-0'}`}
        >
          <source src={src} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
