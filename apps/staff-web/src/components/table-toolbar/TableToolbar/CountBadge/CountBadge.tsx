import { t } from '@ab/web-kit';
import type { CountBadgeProps } from './CountBadge.types';

export function CountBadge({ count }: CountBadgeProps) {
  if (count === 0) return null;
  return (
    <>
      <span
        aria-hidden="true"
        className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-2xs leading-none text-primary-foreground tabular-nums"
      >
        {count}
      </span>
      <span className="sr-only">{t.table.activeCount.replace('{n}', String(count))}</span>
    </>
  );
}
