import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import type { QueryRead } from '@ab/client-core';
import { QueryState, t } from '@ab/web-kit';
import { sectionTitle } from '@/features/reporting/dashboard/shared/Bar';
import { PendingReportsList } from '@/features/reporting/dashboard/today/PendingReportsList';
import type { DashboardWork, WorkList, WorkTab } from '@ab/money';
import { TasksList } from './TasksList';
import { UnpaidList } from '@/features/reporting/dashboard/today/UnpaidList';

const TABS: Record<
  WorkTab,
  {
    title: string;
    list: (w: DashboardWork) => WorkList<unknown>;
    view: (w: DashboardWork) => ReactNode;
    /** The full list behind the queue; null until one exists (UX-R2-4 /admin/work). */
    rest: '/admin/receivables' | null;
  }
> = {
  reports: {
    title: t.dashboard.pendingReports,
    list: (w) => w.pending_reports,
    view: (w) => <PendingReportsList items={w.pending_reports.items} />,
    rest: null,
  },
  unpaid: {
    title: t.dashboard.unpaidSubscriptions,
    list: (w) => w.unpaid,
    view: (w) => <UnpaidList items={w.unpaid.items} />,
    rest: '/admin/receivables',
  },
  tasks: {
    title: t.dashboard.tasks,
    list: (w) => w.tasks,
    view: (w) => <TasksList items={w.tasks.items} />,
    rest: null,
  },
};

/** The queue the KPI strip filters to: one list at a time, the oldest WORK_ITEMS first. */
export function WorkPanel({ tab, query }: { tab: WorkTab; query: QueryRead<DashboardWork> }) {
  const { title, list, view, rest } = TABS[tab];
  const more = query.data ? list(query.data).total - list(query.data).items.length : 0;
  const moreLine = t.dashboard.more.replace('{n}', String(more));
  return (
    <section aria-labelledby="dash-work" aria-live="polite" className="grid grid-cols-1 gap-1">
      <h2 id="dash-work" className={sectionTitle}>
        {title}
      </h2>
      <QueryState query={query} rows={3}>
        {view}
      </QueryState>
      {more > 0 &&
        (rest ? (
          <Link
            to={rest}
            className="inline-flex min-h-11 items-center text-sm text-lapis underline underline-offset-4"
          >
            {moreLine}
          </Link>
        ) : (
          <p className="text-xs text-ink-3">{moreLine}</p>
        ))}
    </section>
  );
}
