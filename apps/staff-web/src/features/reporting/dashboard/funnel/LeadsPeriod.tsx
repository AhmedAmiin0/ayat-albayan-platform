import { t } from '@ab/web-kit';
import type { DashboardResponse } from '@ab/money';
import { FunnelChart } from './FunnelChart';
import { SourceTable } from './SourceTable';

const sub = 'text-sm font-semibold text-ink-2';

/** The Leads tab's period body: the funnel with the active count, then leads by source. */
export function LeadsPeriod({ data }: { data: DashboardResponse }) {
  return (
    <>
      <div className="grid grid-cols-1 content-start gap-2">
        <h3 className={sub}>
          {t.dashboard.funnel}
          <span className="ms-3 font-normal text-ink-3">
            {t.dashboard.activeStudents}:{' '}
            <span className="font-semibold tabular-nums text-ink">{data.active_students}</span>
          </span>
        </h3>
        <FunnelChart funnel={data.funnel} />
      </div>
      <div className="grid grid-cols-1 gap-2">
        <h3 className={sub}>{t.dashboard.bySource}</h3>
        <SourceTable rows={data.finance.by_source} />
      </div>
    </>
  );
}
