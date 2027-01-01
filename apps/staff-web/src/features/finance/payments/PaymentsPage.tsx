import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import { TableBox } from '@/components/data-table/TableBox';
import { EmptyState, Pager, QueryState, t, Toast } from '@ab/web-kit';
import { toSortSearch } from '@/lib/list/list-search';
import { filterParams, paymentsQuery, type PaymentFilters, type PaymentView } from './api';
import { paymentColumns } from './payment-columns';
import type { PaymentAction } from './payment-menu';
import { PaymentDialogs } from './PaymentDialogs';
import { PaymentsHead } from './PaymentsHead';
import { PeriodTotals } from './PeriodTotals';
import { RecordPaymentDialog } from './record/RecordPaymentDialog';
import { paymentsView, type PaymentsUrlSearch } from './search';
import { usePaymentFilters } from './use-payment-filters';
import { usePermissions } from '@/features/people/auth';

/** A filter or sort change goes back to page 1 (the route drops `page: undefined`). */
type Props = { search: PaymentsUrlSearch; onSearch: (patch: Partial<PaymentsUrlSearch>) => void };

/** /admin/payments (R-PAY-01): filters and sort (URL), the period total, CSV, record / edit / delete, receipts. */
export function PaymentsPage({ search, onSearch }: Props) {
  const page = search.page ?? 1;
  const { filters, sort } = paymentsView(search);
  const list = useQuery(paymentsQuery(page, filters, sort));
  const [recording, setRecording] = useState(false);
  const [open, setOpen] = useState<{ payment: PaymentView; action: PaymentAction } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const canWrite = usePermissions().can('payments.write');
  const columns = useMemo(
    () => paymentColumns({ onAction: (payment, action) => setOpen({ payment, action }), canWrite }),
    [setOpen, canWrite],
  );
  const reset = (patch: Partial<PaymentsUrlSearch>) => onSearch({ ...patch, page: undefined });
  const items = list.data?.items ?? [];
  const extra = usePaymentFilters({
    value: filters,
    studentName: items[0]?.student.name,
    onChange: reset,
  });
  // A filter that matches nothing keeps the table (its toolbar and chips) on screen.
  const bare = list.data?.total === 0 && Object.keys(filterParams(filters)).length === 0;

  return (
    <>
      <PaymentsHead filters={filters} onRecord={() => setRecording(true)} />
      {list.data && <PeriodTotals totals={list.data.totals} />}
      <QueryState
        query={list}
        isEmpty={() => bare}
        empty={
          <TableBox center>
            <EmptyState title={t.payments.empty} />
          </TableBox>
        }
      >
        {(data) => (
          <>
            <DataTable
              fill
              stacked
              columns={columns}
              data={items}
              getRowId={(r) => r.id}
              emptyText={t.payments.empty}
              sort={{
                key: sort.sort,
                dir: sort.dir,
                onChange: (next) => reset(toSortSearch(next)),
              }}
              filters={{
                values: { method: search.f_method ?? '' },
                onChange: (_, v) =>
                  reset({ f_method: (v || undefined) as PaymentFilters['method'] }),
              }}
              toolbar={{ extra, total: list.isPlaceholderData ? undefined : list.data?.total }}
            />
            <Pager
              page={data.page}
              total={data.total}
              pageSize={data.pageSize}
              onPage={(p) => onSearch({ page: p > 1 ? p : undefined })}
            />
          </>
        )}
      </QueryState>
      {recording && (
        <RecordPaymentDialog
          onClose={() => setRecording(false)}
          onSaved={() => {
            setRecording(false);
            setToast(t.payments.saved);
          }}
        />
      )}
      {open && (
        <PaymentDialogs
          payment={open.payment}
          action={open.action}
          onClose={() => setOpen(null)}
          onDone={setToast}
        />
      )}
      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </>
  );
}
