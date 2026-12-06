import { Dialog, formErrorText, t } from '@ab/web-kit';
import { CancelActions, ReceiptField } from '@/features/finance/payments';
import { AddCategory } from '@/features/finance/expenses/AddCategory';
import { ExpenseFields } from './ExpenseFields';
import type { ExpenseDialogProps } from './ExpenseDialog.types';
import { useExpenseDialog } from './use-expense-dialog';

export function ExpenseDialog(props: ExpenseDialogProps) {
  const { form, formId, messages, categories, title } = useExpenseDialog(props);
  return (
    <form.AppForm>
      <Dialog
        title={title}
        onClose={props.onClose}
        actions={
          <CancelActions onClose={props.onClose}>
            <form.FormSubmit form={formId} label={t.common.save} busyLabel={t.common.saving} />
          </CancelActions>
        }
      >
        <form.FormFrame id={formId} messages={messages}>
          <ExpenseFields form={form} categories={categories} messages={messages} />
          <AddCategory onAdded={(key) => form.setFieldValue('category', key)} />
          <form.Field name="file">
            {(f) => (
              <ReceiptField
                file={f.state.value}
                onChange={f.handleChange}
                error={formErrorText(f.state.meta.errors, messages)}
              />
            )}
          </form.Field>
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
