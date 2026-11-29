import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Skeleton, t } from '@ab/web-kit';
import { numbersQuery } from '@/features/messaging/numbers';
import { LINK } from '@/features/platform/settings/pages/communications/overview/overview-table';
import { NumbersTable } from './NumbersTable';

const h = t.communicationsHub;
const n = t.numbers;

/** Read-only from the same query the numbers page edits (docs/23 §2d). */
export function OverviewNumbers() {
  const numbers = useQuery(numbersQuery);
  return (
    <section aria-labelledby="overview-numbers" className="grid min-w-0 gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="overview-numbers" className="text-h4 font-bold">
          {h.numbersTitle}
        </h2>
        <Link to="/admin/settings/communications" search={{ tab: 'numbers' }} className={LINK}>
          {h.numbersOpen}
        </Link>
      </div>
      {numbers.isPending && (
        <div aria-busy="true" className="grid gap-2 py-2">
          <span className="sr-only">{t.common.loading}</span>
          <Skeleton className="w-2/3" />
          <Skeleton className="w-1/2" />
        </div>
      )}
      <div aria-live="polite">
        {numbers.isError && <p className="text-sm text-ink-2">{n.loadError}</p>}
        {numbers.data?.length === 0 && <p className="text-sm text-ink-2">{h.numbersEmpty}</p>}
      </div>
      {numbers.data && numbers.data.length > 0 && <NumbersTable numbers={numbers.data} />}
    </section>
  );
}
