import { Link } from 'react-router';
import type { Work } from '@/types/content';
import { Still } from '@/components/ui/Still';
import { cn } from '@/lib/cn';

export function AdjacentClips({ prev, next }: { prev: Work; next: Work }) {
  return (
    <nav
      aria-label="Adjacent case studies"
      className="grid grid-cols-1 gap-px border-t border-ink-line bg-ink-line md:grid-cols-2"
    >
      {[
        { work: prev, label: '◂ PREV', side: 'items-start text-left' },
        { work: next, label: 'NEXT ▸', side: 'items-end text-right' },
      ].map(({ work, label, side }) => (
        <Link
          key={label}
          to={`/work/${work.slug}`}
          className={cn(
            'group relative flex min-h-56 flex-col justify-end gap-2 overflow-hidden bg-ink px-6 py-10 md:min-h-80',
            side,
          )}
        >
          <Still
            src={work.posterAvif}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="absolute inset-0 h-full w-full object-cover opacity-40 transition-[opacity,transform] duration-1000 ease-out group-hover:scale-105 group-hover:opacity-65 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
          <span className="metadata relative text-bone">{label}</span>
          <span className="font-display gilt relative text-2xl md:text-4xl">
            {work.title}
          </span>
        </Link>
      ))}
    </nav>
  );
}
