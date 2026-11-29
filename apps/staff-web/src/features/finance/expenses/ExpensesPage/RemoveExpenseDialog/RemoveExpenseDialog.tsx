import { t } from '@ab/web-kit';
import { ConfirmDialog } from '@/features/finance/payments';
import { Amount } from '@/features/finance/subscriptions';
import type { RemoveExpenseDialogProps } from './RemoveExpenseDialog.types';

export function RemoveExpenseDialog({ expense, label, failed, ...on }: RemoveExpenseDialogProps) {
  return (
    <ConfirmDialog
      title={t.expenses.deleteConfirm}
      confirmLabel={t.common.delete}
      pending={on.pending}
      error={failed ? t.common.error : null}
      onConfirm={on.onConfirm}
      onClose={on.onClose}
    >
      <p className="text-sm text-ink-2">
        {label(expense.category)} · <Amount amount={expense.amount} currency={expense.currency} />
      </p>
    </ConfirmDialog>
  );
}
