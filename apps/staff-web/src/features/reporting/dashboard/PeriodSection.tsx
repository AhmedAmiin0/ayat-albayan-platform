import type { ReactNode } from 'react';
import type { QueryRead } from '@ab/client-core';
import { QueryState, t, cn } from '@ab/web-kit';
import { sectionTitle } from './shared/Bar';
import { PeriodFilter } from './PeriodFilter';
import type { DayRange } from './search';
import type { DashboardResponse } from '@ab/money';

export interface PeriodSectionProps {
  period: DayRange;
  onPeriod: (next: DayRange) => void;
  query: QueryRead<DashboardResponse>;
  /** A refetch for a new period: keep the old numbers, dimmed (no flash, no layout jump). */
  stale: boolean;
  /** The tab's part of the period (money or leads, R-RPT-01/02). */
  body: (data: DashboardResponse) => ReactNode;
}

/** The period block: one filter row, then the open tab's figures for that period. */
export function PeriodSection({ period, onPeriod, query, stale, body }: PeriodSectionProps) {
  return (
    <section aria-labelledby="dash-period" className="grid grid-cols-1 gap-5">
      <header className="grid grid-cols-1 gap-3">
        <h2 id="dash-period" className={sectionTitle}>
          {t.dashboard.range}
        </h2>
        <PeriodFilter key={`${period.from}_${period.to}`} value={period} onChange={onPeriod} />
      </header>
      <QueryState query={query} quiet>
        {(data) => (
          <div
            className={cn('grid grid-cols-1 gap-8 transition-opacity', stale && 'opacity-60')}
            aria-busy={stale || undefined}
          >
            {body(data)}
          </div>
        )}
      </QueryState>
    </section>
  );
}
