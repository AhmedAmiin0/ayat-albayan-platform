import { DataTable } from '@/components/data-table/DataTable';
import { TableBox } from '@/components/data-table/TableBox';
import { EmptyState, FormAlert, QueryState, Toast, t } from '@ab/web-kit';
import { Amount, apiErrorText } from '@/features/finance/subscriptions';
import { MissingRates } from '@/features/finance/payouts/list/MissingRates';
import { PayoutDialogs } from '@/features/finance/payouts/pay/PayoutDialogs';
import { MonthActions } from './MonthActions';
import type { PayoutsMonthProps } from './PayoutsMonth.types';
import { usePayoutsMonth } from './use-payouts-month';

/** A month's statements: its picker and actions sit with the one table they change. */
export function PayoutsMonth({ month, onMonth }: PayoutsMonthProps) {
  const v = usePayoutsMonth({ month });
  return (
    <>
      <MonthActions
        month={month}
        onMonth={onMonth}
        hasRows={v.rows.length > 0}
        canGenerate={v.canGenerate}
        generating={v.generate.isPending}
        onGenerate={() => v.generate.mutate(month)}
      />
      {v.error && (
        <FormAlert>{apiErrorText(v.error, { ...t.payouts.error, ...t.earnings.error })}</FormAlert>
      )}
      {v.dialog && <PayoutDialogs open={v.dialog} onClose={v.closeDialog} />}
      <MissingRates items={v.missing} />
      <QueryState
        query={v.list}
        isEmpty={v.isEmpty}
        empty={
          <TableBox center>
            <EmptyState title={t.payouts.empty}>
              {v.canGenerate && t.payouts.emptyHint}
            </EmptyState>
          </TableBox>
        }
      >
        {(data) => (
          <DataTable
            fill
            stacked
            clientSort
            clientFilter
            columns={v.columns}
            data={data}
            getRowId={(r) => r.id}
            summary={(shown) => (
              <p className="mt-3 flex justify-end gap-2 text-sm">
                <span className="text-ink-3">{t.expenses.total}</span>
                <Amount amount={v.totalOf(shown)} currency="EGP" className="font-semibold" />
              </p>
            )}
          />
        )}
      </QueryState>
      {v.approve.notice && <Toast message={v.approve.notice} onDismiss={v.approve.closeNotice} />}
    </>
  );
}
