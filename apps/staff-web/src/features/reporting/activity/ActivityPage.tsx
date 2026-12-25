import { useQuery } from '@tanstack/react-query';
import { DataTable } from '@/components/data-table/DataTable';
import { TableBox } from '@/components/data-table/TableBox';
import { Cartouche, EmptyState, PageHead, Pager, QueryState, t } from '@ab/web-kit';
import { useHrPartOn } from '@/features/people/staff';
import type { ListUrlState } from '@/lib/list/list-url';
import { activityControls } from './activity-controls';
import { activityQuery } from './activity.api';
import { activityColumns } from './activityColumns';

export interface ActivityPageProps {
  /** Page, column sort and filters, kept in the route search (R-NFR-08). */
  search: ListUrlState;
  onSearch: (next: ListUrlState) => void;
}

/** Every change made through the API, newest first; admin only. */
export function ActivityPage({ search, onSearch }: ActivityPageProps) {
  const activity = useQuery(activityQuery(search));
  const data = activity.data;
  const columns = activityColumns(useHrPartOn('staff_file'));
  // Nothing logged at all: the empty state; no match under a filter keeps the filter row.
  const none = data?.total === 0 && Object.keys(search.filters).length === 0;
  const controls = activityControls(search, onSearch);
  return (
    <>
      <PageHead>
        <Cartouche>{t.activity.title}</Cartouche>
        {data && (
          <span className="text-sm text-ink-3 tabular-nums">
            {t.activity.count.replace('{n}', String(data.total))}
          </span>
        )}
      </PageHead>
      <QueryState query={activity} errorText={t.common.error}>
        {(page) => (
          <>
          {none ? (
            <TableBox center><EmptyState title={t.activity.empty} /></TableBox>
          ) : (
            <DataTable
              fill
              stacked
              columns={columns}
              data={page.items}
              getRowId={(r) => r.id}
              emptyText={t.common.notFound}
              sort={controls.sort}
              filters={controls.filters}
              toolbar={{ total: page.total }}
            />
          )}
          <Pager
            page={search.page}
            total={page.total}
            pageSize={page.pageSize}
            onPage={(n) => onSearch({ ...search, page: n })}
          />
          </>
        )}
      </QueryState>
    </>
  );
}
