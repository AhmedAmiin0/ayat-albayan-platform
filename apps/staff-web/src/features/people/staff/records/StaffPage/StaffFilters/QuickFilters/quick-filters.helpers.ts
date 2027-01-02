import { t } from '@ab/web-kit';
import type { FilterPatch } from '@/features/people/staff/records/StaffPage/StaffPage.types';
import type { QuickFiltersProps } from './QuickFilters.types';

const Q = t.hr.list.quick;

interface QuickFilter {
  label: string;
  count: number;
  on: boolean;
  /** What a press sets: its own filter, or none when it is on. */
  patch: FilterPatch;
}

/**
 * The questions asked every day; one whose count the server left out is not there. The counts
 * are of those who work now, so the papers go back to them.
 */
export function quickFilters({ search, counts }: Omit<QuickFiltersProps, 'onFilter'>) {
  const papers = search.papers === 'ending';
  const waiting = search.papers === 'waiting';
  const away = search.state === 'away';
  const all: (Omit<QuickFilter, 'count'> & { count: number | undefined })[] = [
    {
      label: Q.papers,
      count: counts.papers_ending,
      on: papers,
      patch: { papers: papers ? undefined : 'ending', state: undefined },
    },
    {
      label: Q.waiting,
      count: counts.papers_waiting,
      on: waiting,
      patch: { papers: waiting ? undefined : 'waiting', state: undefined },
    },
    {
      label: Q.away,
      count: counts.away_today,
      on: away,
      patch: { state: away ? undefined : 'away' },
    },
  ];
  return all.flatMap(({ count, ...one }): QuickFilter[] =>
    count === undefined ? [] : [{ ...one, count }],
  );
}
