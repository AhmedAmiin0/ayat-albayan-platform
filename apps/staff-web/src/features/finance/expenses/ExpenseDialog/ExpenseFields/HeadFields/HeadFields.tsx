import { t } from '@ab/web-kit';
import {
  categoryOptions,
  currencyOptions,
} from '@/features/finance/expenses/ExpenseDialog/ExpenseFields/expense-options';
import { OptionSelect } from '@/features/finance/expenses/ExpenseDialog/ExpenseFields/OptionSelect';
import type { HeadFieldsProps } from './HeadFields.types';

/** The category, amount and currency: the first row pair of the expense grid. */
export function HeadFields({ form, categories, messages }: HeadFieldsProps) {
  return (
    <>
      <form.Field name="category">
        {(f) => (
          <OptionSelect
            label={t.expenses.category}
            value={f.state.value}
            options={categoryOptions(categories, f.state.value)}
            onChange={f.handleChange}
          />
        )}
      </form.Field>
      <form.AppField name="amount">
        {(f) => (
          <f.TextField
            label={t.expenses.amount}
            type="text"
            inputMode="decimal"
            dir="ltr"
            messages={messages}
            required
          />
        )}
      </form.AppField>
      <form.Field name="currency">
        {(f) => (
          <OptionSelect
            label={t.expenses.currency}
            value={f.state.value}
            options={currencyOptions()}
            onChange={f.handleChange}
          />
        )}
      </form.Field>
    </>
  );
}
