import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { ReceiptField } from '@/features/finance/payments';
import { apiErrorText } from '@/features/finance/subscriptions';
import { AddCategory } from '@/features/finance/expenses/AddCategory';
import { ExpenseFields } from '@/features/finance/expenses/ExpenseFields';
import type { ExpenseDialogProps } from './ExpenseDialog.types';
import { useExpenseDialog } from './use-expense-dialog';

/** Add or edit an expense (R-RPT-02). */
export function ExpenseDialog(props: ExpenseDialogProps) {
  const d = useExpenseDialog(props);
  const errors = { ...t.expenses.error, ...t.finance.error, ...t.payments.error };
  return (
    <Dialog
      title={props.expense ? t.common.edit : t.expenses.add}
      onClose={props.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={d.formId} disabled={d.save.isPending}>
            {d.save.isPending ? t.common.saving : t.common.save}
          </Button>
        </>
      }
    >
      <form id={d.formId} className="grid gap-4" onSubmit={d.submit} noValidate>
        <ExpenseFields
          form={d.form}
          set={d.patch}
          categories={d.categories}
          amountError={d.amountError}
        />
        <AddCategory onAdded={(key) => d.patch({ category: key })} />
        <ReceiptField file={d.file} onChange={d.setFile} error={d.problem} />
        {d.save.isError && <FormAlert>{apiErrorText(d.save.error, errors)}</FormAlert>}
      </form>
    </Dialog>
  );
}
