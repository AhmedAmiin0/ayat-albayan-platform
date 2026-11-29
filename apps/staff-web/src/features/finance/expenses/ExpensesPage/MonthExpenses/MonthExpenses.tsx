import { DataTable } from '@/components/data-table/DataTable';
import { TableBox } from '@/components/data-table/TableBox';
import { EmptyState, ListSkeleton, t } from '@ab/web-kit';
import { Amount } from '@/features/finance/subscriptions';
import { totalsByCurrency } from '@/features/finance/expenses/api';
import type { MonthExpensesProps } from './MonthExpenses.types';

/** The month's rows with their totals per currency (drafts are left out of the sums). */
export function MonthExpenses({ pending, loaded, rows, columns }: MonthExpensesProps) {
  const some = rows.length > 0;
  return (
    <>
      {pending && <ListSkeleton />}
      {loaded && !some && (
        <TableBox center>
          <EmptyState title={t.expenses.empty} />
        </TableBox>
      )}
      {some && (
        <DataTable
          fill
          stacked
          clientSort
          clientFilter
          columns={columns}
          data={rows}
          getRowId={(e) => e.id}
        />
      )}
      {some && (
        <p className="mt-3 flex flex-wrap justify-end gap-x-4 border-t border-rule pt-3 text-sm">
          <span className="text-ink-3">{t.expenses.total}</span>
          {totalsByCurrency(rows).map(([currency, amount]) => (
            <Amount key={currency} amount={amount} currency={currency} className="font-semibold" />
          ))}
        </p>
      )}
    </>
  );
}
