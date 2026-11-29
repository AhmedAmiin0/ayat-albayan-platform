import { Pager, t } from '@ab/web-kit';
import { DataTable } from '@/components/data-table/DataTable';
import { toSortSearch } from '@/lib/list/list-search';
import type { PaymentsTableProps } from './PaymentsTable.types';

export function PaymentsTable({ view, data }: PaymentsTableProps) {
  const { list, sort, reset } = view;
  return (
    <>
      <DataTable
        fill
        stacked
        columns={view.columns}
        data={view.items}
        getRowId={(r) => r.id}
        emptyText={t.payments.empty}
        sort={{ key: sort.sort, dir: sort.dir, onChange: (next) => reset(toSortSearch(next)) }}
        filters={{ values: { method: view.method ?? '' }, onChange: (_, v) => view.onMethod(v) }}
        toolbar={{
          extra: view.extra,
          total: list.isPlaceholderData ? undefined : list.data?.total,
        }}
      />
      <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={view.onPage} />
    </>
  );
}
