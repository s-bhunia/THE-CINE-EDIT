import { useEffect, useRef, useState } from 'react';
import type { Work } from '@/types/content';
import { EndCard } from '@/components/media/EndCard';
import { audioEngine } from '@/lib/audio/engine';
import { renditionsOf } from '@/lib/video/renditions';
import { useAdaptiveVideo } from '@/lib/video/useAdaptiveVideo';

interface FilmPlayerProps {
  work: Work;
  next: Work;
  autoPlay: boolean;
}

export function FilmPlayer({ work, next, autoPlay }: FilmPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ended, setEnded] = useState(false);
  const { buffering } = useAdaptiveVideo(videoRef, renditionsOf(work));

  // Films start with sound on, and whichever way the visitor sets it here is the
  // way the next player they open starts.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = audioEngine.isMediaMuted();
    const remember = () => audioEngine.setMediaMuted(video.muted);
    video.addEventListener('volumechange', remember);
    if (autoPlay) void video.play().catch(() => {});
    return () => video.removeEventListener('volumechange', remember);
  }, [autoPlay]);

  return (
    <div
      className="relative mx-auto w-full bg-black"
      style={{ aspectRatio: work.aspect.replace(':', '/'), maxHeight: '82vh' }}
    >
      <video
        ref={videoRef}
        controls
        playsInline
        preload="none"
        poster={work.posterAvif}
        onPlay={() => setEnded(false)}
        onEnded={() => setEnded(true)}
        className="h-full w-full object-contain"
      >
        {work.captionsVtt ? (
          <track
            kind="captions"
            src={work.captionsVtt}
            srcLang="en"
            label="English (sound descriptions)"
            default
          />
        ) : null}
      </video>

      {buffering && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <span className="buffer-ring" />
          <span className="sr-only">Buffering</span>
        </div>
      )}

      {ended && (
        <EndCard
          to={`/work/${next.slug}`}
          label="Play next"
          title={next.title}
          poster={next.posterAvif}
          onReplay={() => void videoRef.current?.play()}
        />
      )}
    </div>
  );
}
