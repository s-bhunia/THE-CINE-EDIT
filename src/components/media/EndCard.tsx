import { Button } from '@/components/ui/Button';

export interface EndCardProps {
  to: string;
  label: string;
  /** Shown above the actions, e.g. the name of the next film. */
  title?: string;
  poster?: string;
  onReplay: () => void;
}

export function EndCard({ to, label, title, poster, onReplay }: EndCardProps) {
  return (
    <div className="end-card absolute inset-0 z-10 grid place-items-center overflow-hidden bg-ink">
      {poster && (
        <img
          src={poster}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
      )}
      <div className="relative flex flex-col items-center gap-4 px-6 text-center">
        {title && (
          <>
            <span className="metadata text-xs text-bone">Up next</span>
            <p className="font-display gilt text-2xl leading-tight md:text-5xl">
              {title}
            </p>
          </>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <Button to={to} state={{ play: true }} variant="gold">
            {label} ▸
          </Button>
          <Button onClick={onReplay} variant="ghost" className="bg-ink/60">
            Watch again
          </Button>
        </div>
      </div>
    </div>
  );
}
