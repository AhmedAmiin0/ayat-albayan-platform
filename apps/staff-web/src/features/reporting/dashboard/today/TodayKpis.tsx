import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { Skeleton, t } from '@ab/web-kit';

export interface TodayKpisProps {
  /** Today's lessons not yet held or closed, as /admin/classrooms lists them; undefined loading. */
  today: { lessons: number; live: number } | undefined;
}

const tile =
  'ab-lift grid h-full content-between gap-2 rounded-md border border-rule bg-page p-4 no-underline min-h-[104px] hover:bg-sunk/60';

function Tile({
  value,
  label,
  live,
}: {
  value: number | undefined;
  label: string;
  live?: boolean;
}): ReactNode {
  return (
    <>
      <span className="flex items-center gap-2 text-sm text-ink-2">
        {live && value !== undefined && value > 0 && (
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-ok motion-safe:animate-pulse"
          />
        )}
        {label}
      </span>{' '}
      {value === undefined ? (
        <Skeleton className="h-8 w-12" />
      ) : (
        <span className="text-[32px] leading-none font-bold text-ink tabular-nums">{value}</span>
      )}
    </>
  );
}

/**
 * Today's two facts. The confirmation and unpaid counts are work-queue facts: the work tab's strip
 * shows them, so they are not repeated here (docs/65 UX-8).
 */
export function TodayKpis({ today }: TodayKpisProps) {
  return (
    <section aria-label={t.dashboard.home.today}>
      <ul className="grid grid-cols-2 gap-3">
        <li>
          <Link to="/admin/classrooms" className={tile}>
            <Tile value={today?.lessons} label={t.dashboard.home.remainingToday} />
          </Link>
        </li>
        <li>
          <Link to="/admin/classrooms" className={tile}>
            <Tile value={today?.live} label={t.dashboard.home.openNow} live />
          </Link>
        </li>
      </ul>
    </section>
  );
}
