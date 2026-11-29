import { DataTable } from '@/components/data-table/DataTable';
import { FormAlert, Pager, t } from '@ab/web-kit';
import { VoidPaymentDialog } from '@/features/finance/teacher-earnings/payments/VoidPaymentDialog';
import type { PaymentsHistoryProps } from './PaymentsHistory.types';
import { ReceiptDialog } from './ReceiptDialog';
import { usePaymentsHistory } from './use-payments-history';

/**
 * Payments made to the teacher (newest first unless sorted): server sort and filters (R-NFR-08)
 * kept in component state, since this page also holds the sessions table (one URL `sort` each
 * would clash).
 */
export function PaymentsHistory({ scope }: PaymentsHistoryProps) {
  const h = usePaymentsHistory({ scope });

  return (
    <section aria-label={t.earnings.history}>
      <h2 className="mb-3 text-base font-semibold text-ink">{t.earnings.history}</h2>
      {h.failed && <FormAlert>{t.common.error}</FormAlert>}
      {h.bare && <p className="py-4 text-center text-ink-3">{t.earnings.noPayments}</p>}
      {h.data && !h.bare && (
        <DataTable
          stacked
          columns={h.columns}
          data={h.data.items}
          getRowId={(p) => p.id}
          emptyText={t.earnings.noPayments}
          sort={h.sort}
          filters={h.filters}
          toolbar={{ total: h.data.total }}
        />
      )}
      {h.data && (
        <Pager
          page={h.data.page}
          total={h.data.total}
          pageSize={h.data.pageSize}
          onPage={h.setPage}
        />
      )}
      {h.receipt && <ReceiptDialog scope={scope} payment={h.receipt} onClose={h.closeReceipt} />}
      {h.voiding && <VoidPaymentDialog payment={h.voiding} onClose={h.closeVoid} />}
    </section>
  );
}
