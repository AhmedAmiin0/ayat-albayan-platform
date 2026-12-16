import { cn } from '@ab/web-kit/lib/utils';
import { RING } from './rosette.helpers';
import type { RosetteProps } from './Rosette.types';

// Verse-end rosette (docs/07 §5, motif-rosette-number.svg). It ONLY ever holds a number: the
// current page in the pager, a section number. Never a status, a bullet or struck through.
export function Rosette({ value, className }: RosetteProps) {
  return (
    // size-9: the pager's desktop page button is 36px; a larger ring spills past the page frame.
    <span className={cn('relative grid size-9 place-items-center', className)}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="absolute inset-0 size-full text-gold">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
          vectorEffect="non-scaling-stroke"
          d={RING}
        />
        <circle
          cx="8"
          cy="8"
          r="4.6"
          fill="none"
          stroke="currentColor"
          strokeWidth=".8"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <b className="relative font-bold tabular-nums text-ink">{value}</b>
    </span>
  );
}
