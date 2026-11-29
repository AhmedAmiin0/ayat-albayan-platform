import { DataTable } from '@/components/data-table/DataTable';
import { EmptyState, FormAlert, Pager, SegmentedControl, ListSkeleton, t } from '@ab/web-kit';
import { PickContext } from '@/features/finance/teacher-earnings/session-columns';
import type { SessionsPanelProps } from './SessionsPanel.types';
import { useSessionsPanel } from './use-sessions-panel';

/**
 * The sessions table with a status filter, server sort, a pager and (admin) ticks for the pay
 * dialog. Sort/filter/page stay in component state: the page holds two server tables (sessions and
 * payments), and one URL `sort` could not serve both.
 */
export function SessionsPanel(props: SessionsPanelProps) {
  const {
    status,
    onStatus,
    filterOptions,
    list,
    filled,
    emptyTitle,
    rows,
    pick,
    columns,
    sort,
    setPage,
  } = useSessionsPanel(props);

  return (
    <section aria-label={t.earnings.sessions} className="mb-7">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold text-ink">{t.earnings.sessions}</h2>
        <SegmentedControl
          className="ms-auto"
          label={t.earnings.status}
          value={status}
          onChange={onStatus}
          options={filterOptions}
        />
      </div>
      {list.isError && <FormAlert>{t.common.error}</FormAlert>}
      {list.isPending && <ListSkeleton />}
      {list.data?.total === 0 && <EmptyState title={emptyTitle} />}
      {filled && (
        <>
          <PickContext.Provider value={pick}>
            <DataTable stacked columns={columns} data={rows} getRowId={(r) => r.id} sort={sort} />
          </PickContext.Provider>
          <Pager
            page={filled.page}
            total={filled.total}
            pageSize={filled.pageSize}
            onPage={setPage}
          />
        </>
      )}
    </section>
  );
}
