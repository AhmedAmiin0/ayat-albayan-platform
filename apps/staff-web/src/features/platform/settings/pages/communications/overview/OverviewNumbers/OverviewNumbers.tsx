import { Link } from '@tanstack/react-router';
import { Skeleton, t } from '@ab/web-kit';
import { LINK } from '@/features/platform/settings/pages/communications/overview/overview-table';
import { NumbersTable } from './NumbersTable';
import { useOverviewNumbers } from './use-overview-numbers';

/** Read-only from the same query the numbers page edits (docs/23 §2d). */
export function OverviewNumbers() {
  const numbers = useOverviewNumbers();
  return (
    <section aria-labelledby="overview-numbers" className="grid min-w-0 gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="overview-numbers" className="text-h4 font-bold">
          {t.communicationsHub.numbersTitle}
        </h2>
        <Link to="/admin/settings/communications" search={{ tab: 'numbers' }} className={LINK}>
          {t.communicationsHub.numbersOpen}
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
        {numbers.isError && <p className="text-sm text-ink-2">{t.numbers.loadError}</p>}
        {numbers.data?.length === 0 && (
          <p className="text-sm text-ink-2">{t.communicationsHub.numbersEmpty}</p>
        )}
      </div>
      {numbers.data && numbers.data.length > 0 && <NumbersTable numbers={numbers.data} />}
    </section>
  );
}
