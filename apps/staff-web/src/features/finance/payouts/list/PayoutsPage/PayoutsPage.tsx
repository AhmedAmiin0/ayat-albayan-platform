import { DataTable } from '@/components/data-table/DataTable';
import { TableBox } from '@/components/data-table/TableBox';
import { EmptyState, FormAlert, QueryState, t } from '@ab/web-kit';
import { apiErrorText } from '@/features/finance/subscriptions';
import { MissingRates } from '@/features/finance/payouts/list/MissingRates';
import { PayoutDialogs } from '@/features/finance/payouts/pay/PayoutDialogs';
import { TeacherDuesSummary } from '@/features/finance/payouts/list/TeacherDuesSummary';
import { PayoutsHead } from './PayoutsHead';
import type { PayoutsPageProps } from './PayoutsPage.types';
import { PayoutsTotal } from './PayoutsTotal';
import { usePayoutsPage } from './use-payouts-page';

/**
 * /admin/payouts (R-PAY-02, R-TCH-04, E3): what every teacher is owed, then a month's drafts:
 * approve, pay, correct, CSV.
 */
export function PayoutsPage({ month, onMonth }: PayoutsPageProps) {
  const p = usePayoutsPage(month);
  return (
    <>
      <TeacherDuesSummary />
      <PayoutsHead
        month={month}
        onMonth={onMonth}
        hasRows={p.rows.length > 0}
        csv={{ pending: p.csv.isPending, run: () => p.csv.mutate() }}
        ledger={{ pending: p.ledger.isPending, run: () => p.ledger.mutate() }}
        generate={{ pending: p.generate.isPending, run: () => p.generate.mutate(month) }}
      />
      {p.error && (
        <FormAlert>{apiErrorText(p.error, { ...t.payouts.error, ...t.earnings.error })}</FormAlert>
      )}
      {p.dialog && <PayoutDialogs open={p.dialog} onClose={p.closeDialog} />}
      {p.csvFailed && <FormAlert>{t.common.error}</FormAlert>}
      <MissingRates items={p.missing} />
      <QueryState
        query={p.list}
        isEmpty={(data) => data.length === 0}
        empty={
          <TableBox center>
            <EmptyState title={t.payouts.empty} />
          </TableBox>
        }
      >
        {(data) => (
          <>
            <DataTable
              fill
              stacked
              clientSort
              clientFilter
              columns={p.columns}
              data={data}
              getRowId={(r) => r.id}
            />
            <PayoutsTotal total={p.total} />
          </>
        )}
      </QueryState>
    </>
  );
}
