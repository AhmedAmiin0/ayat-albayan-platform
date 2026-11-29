import { FormAlert, Toast, t } from '@ab/web-kit';
import { ExpenseDialog } from '@/features/finance/expenses/ExpenseDialog';
import { ExpenseYearTable } from '@/features/finance/expenses/ExpenseYearTable';
import { ExpensesHead } from './ExpensesHead';
import type { ExpensesPageProps } from './ExpensesPage.types';
import { MonthExpenses } from './MonthExpenses';
import { RemoveExpenseDialog } from './RemoveExpenseDialog';
import { useExpensesPage } from './use-expenses-page';

/** /admin/expenses (R-RPT-02, E4): a month's expenses (drafts to confirm) or the 12-month table. */
export function ExpensesPage({ month, onMonth }: ExpensesPageProps) {
  const p = useExpensesPage(month);
  return (
    <>
      <ExpensesHead
        month={month}
        onMonth={onMonth}
        year={p.year}
        onToggleYear={p.toggleYear}
        csvPending={p.csv.isPending}
        onCsv={() => p.csv.mutate()}
        onAdd={() => p.setEditing('new')}
      />
      {p.failed && <FormAlert>{t.common.error}</FormAlert>}
      {p.year ? (
        <ExpenseYearTable year={month.slice(0, 4)} />
      ) : (
        <MonthExpenses
          pending={p.list.isPending}
          loaded={p.list.isSuccess}
          rows={p.rows}
          columns={p.columns}
        />
      )}
      {p.editing && (
        <ExpenseDialog
          month={month}
          expense={p.editing === 'new' ? null : p.editing}
          onClose={() => p.setEditing(null)}
          onSaved={p.onSaved}
        />
      )}
      {p.removing && (
        <RemoveExpenseDialog
          expense={p.removing}
          label={p.label}
          pending={p.remove.isPending}
          failed={p.remove.isError}
          onConfirm={p.confirmRemove}
          onClose={() => p.setRemoving(null)}
        />
      )}
      {p.toast && <Toast message={p.toast} onDismiss={() => p.setToast(null)} />}
    </>
  );
}
