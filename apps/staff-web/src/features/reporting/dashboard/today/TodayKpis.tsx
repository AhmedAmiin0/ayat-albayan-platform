import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { Skeleton, t, usePublicConfig, cn } from '@ab/web-kit';

export interface TodayKpisProps {
  /** Today's lessons not yet held or closed, as /admin/classrooms lists them; undefined loading. */
  today: { lessons: number; live: number } | undefined;
  /** From GET /dashboard/summary (this week); undefined while it loads. */
  needsConfirmation: number | undefined;
  unpaid: number | undefined;
  /** Saturday of the summary's week: the confirmation tile opens that week, the set it counts. */
  week: string;
}

const tile =
  'ab-lift grid content-between gap-2 rounded-md border border-rule bg-page p-4 no-underline min-h-[104px] hover:bg-sunk/60';

function Tile({
  value,
  label,
  act,
  live,
}: {
  value: number | undefined;
  label: string;
  act?: boolean;
  live?: boolean;
}): ReactNode {
  return (
    <>
      <span className="flex items-center gap-2 text-sm text-ink-2">
        {live && value !== undefined && value > 0 && (
          <span aria-hidden="true" className="size-2 rounded-full bg-ok motion-safe:animate-pulse" />
        )}
        {label}
      </span>{' '}
      {value === undefined ? (
        <Skeleton className="h-8 w-12" />
      ) : (
        <span className={cn('text-[32px] leading-none font-bold tabular-nums', act && value > 0 ? 'text-act' : 'text-ink')}>{value}</span>
      )}
    </>
  );
}

/** The confirmation tile shows only while confirmation is required; highlighted only with work. */
export function TodayKpis({ today, needsConfirmation, unpaid, week }: TodayKpisProps) {
  const required = usePublicConfig().lesson_confirmation_required;
  return (
    <section aria-label={t.dashboard.home.today}>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
        {required && (
          <li>
            <Link to="/admin/schedule" search={{ status: 'scheduled', week }} className={tile}>
              <Tile value={needsConfirmation} label={t.enums.lessonStatus.scheduled} act />
            </Link>
          </li>
        )}
        <li>
          <Link to="/admin" search={(prev) => ({ ...prev, tab: 'work', work: 'unpaid' })} className={tile}>
            <Tile value={unpaid} label={t.dashboard.unpaidSubscriptions} act />
          </Link>
        </li>
      </ul>
    </section>
  );
}
