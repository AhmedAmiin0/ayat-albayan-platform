import { EmptyState, FormAlert, QueryState, Toast, t } from '@ab/web-kit';
import { TableBox } from '@/components/data-table/TableBox';
import { PaymentDialogs } from '@/features/finance/payments/PaymentDialogs';
import { PeriodTotals } from '@/features/finance/payments/PeriodTotals';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { PaymentsHead } from './PaymentsHead';
import type { PaymentsPageProps } from './PaymentsPage.types';
import { PaymentsTable } from './PaymentsTable';
import { usePaymentsPage } from './use-payments-page';

/** /admin/payments (R-PAY-01): filters, sort, period total, CSV, record, edit, delete. */
export function PaymentsPage(props: PaymentsPageProps) {
  const p = usePaymentsPage(props);
  const empty = (
    <TableBox center>
      <EmptyState title={t.payments.empty} />
    </TableBox>
  );
  const saved = () => {
    p.setRecording(false);
    p.setToast(t.payments.saved);
  };
  return (
    <>
      <PaymentsHead
        onRecord={() => p.setRecording(true)}
        onCsv={() => p.csv.mutate()}
        csvPending={p.csv.isPending}
      />
      {p.list.data && <PeriodTotals totals={p.list.data.totals} />}
      {p.csv.isError && <FormAlert>{t.common.error}</FormAlert>}
      <QueryState query={p.list} isEmpty={() => p.bare} empty={empty}>
        {(data) => <PaymentsTable view={p} data={data} />}
      </QueryState>
      {p.recording && <RecordPaymentDialog onClose={() => p.setRecording(false)} onSaved={saved} />}
      {p.open && (
        <PaymentDialogs
          payment={p.open.payment}
          action={p.open.action}
          onClose={() => p.setOpen(null)}
          onDone={p.setToast}
        />
      )}
      {p.toast && <Toast message={p.toast} onDismiss={() => p.setToast(null)} />}
    </>
  );
}
