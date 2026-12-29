import { cn } from '@/lib/cn';

interface ClipBlockProps {
  title: string;
  startPx: number;
  widthPx: number;
  active: boolean;
  onClick: () => void;
}

export function ClipBlock({ title, startPx, widthPx, active, onClick }: ClipBlockProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'absolute inset-y-2 flex cursor-pointer items-center overflow-hidden border border-l-4 border-safelight/40 border-l-safelight px-4 transition-colors duration-280 focus-visible:outline-2 focus-visible:outline-halation',
        active ? 'bg-maroon' : 'bg-maroon/35 hover:bg-maroon/60',
      )}
      style={{ left: startPx, width: widthPx }}
    >
      <span className="metadata sticky left-4 truncate text-sm text-bone">{title}</span>
    </button>
  );
}
