import { DataTable } from '@/components/data-table/DataTable';
import { TableBox } from '@/components/data-table/TableBox';
import { EmptyState, FormAlert, ListSkeleton, Pager, t } from '@ab/web-kit';
import type { SubscriptionsListProps } from './SubscriptionsList.types';

/** The packages table with its pager, or the loading, error and empty states. */
export function SubscriptionsList({ page }: SubscriptionsListProps) {
  const { list, table, bare } = page;
  return (
    <>
      {list.isError && <FormAlert>{t.common.error}</FormAlert>}
      {list.isPending && <ListSkeleton />}
      {bare && (
        <TableBox center>
          <EmptyState title={t.subscriptions.emptyList} />
        </TableBox>
      )}
      {list.data && !bare && (
        <>
          <DataTable
            fill
            stacked
            columns={page.columns}
            data={list.data.items}
            getRowId={(r) => r.id}
            emptyText={t.subscriptions.emptyList}
            sort={{ key: table.sort.sort, dir: table.sort.dir, onChange: page.onSort }}
            filters={{ values: page.filterValues, onChange: page.onFilter }}
            toolbar={{
              extra: page.extra,
              total: list.isPlaceholderData ? undefined : list.data.total,
            }}
          />
          <Pager
            page={list.data.page}
            total={list.data.total}
            pageSize={list.data.pageSize}
            onPage={page.onPage}
          />
        </>
      )}
    </>
  );
}
