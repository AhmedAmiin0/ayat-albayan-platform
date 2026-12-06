import { CheckField } from '@/components/settings/fields/CheckField';
import { t } from '@ab/web-kit';
import { expenseMethodSchema } from '@/features/finance/expenses/expense-form';
import { methodOptions } from './expense-options';
import type { ExpenseFieldsProps } from './ExpenseFields.types';
import { HeadFields } from './HeadFields';
import { OptionSelect } from './OptionSelect';

/** The expense's values, each bound to the expense form. */
export function ExpenseFields({ form, categories, messages }: ExpenseFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <HeadFields form={form} categories={categories} messages={messages} />
      <form.AppField name="paidOn">
        {(f) => <f.TextField label={t.finance.paidOn} type="date" dir="ltr" />}
      </form.AppField>
      <form.AppField name="vendor">{(f) => <f.TextField label={t.finance.vendor} />}</form.AppField>
      <form.Field name="method">
        {(f) => (
          <OptionSelect
            label={t.payments.method}
            value={f.state.value}
            options={methodOptions()}
            onChange={(v) => f.handleChange(expenseMethodSchema.parse(v))}
          />
        )}
      </form.Field>
      <form.AppField name="note">{(f) => <f.TextField label={t.expenses.note} />}</form.AppField>
      <form.Field name="recurring">
        {(f) => (
          <CheckField
            label={t.finance.recurringLabel}
            checked={f.state.value}
            onChange={f.handleChange}
            hint={t.finance.recurringHint}
          />
        )}
      </form.Field>
    </div>
  );
}
