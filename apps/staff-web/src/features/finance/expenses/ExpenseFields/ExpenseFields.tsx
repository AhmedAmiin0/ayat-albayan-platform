import { CheckField } from '@/components/settings/fields/CheckField';
import { t } from '@ab/web-kit';
import { CategorySelect } from './CategorySelect';
import { CurrencyField } from './CurrencyField';
import type { ExpenseFieldsProps } from './ExpenseFields.types';
import { ExpenseText } from './ExpenseText';
import { MethodSelect } from './MethodSelect';

export function ExpenseFields({ form, set, categories, amountError }: ExpenseFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <CategorySelect
        value={form.category}
        categories={categories}
        onChange={(category) => set({ category })}
      />
      <ExpenseText
        label={t.expenses.amount}
        input={{ type: 'text', inputMode: 'decimal', dir: 'ltr' }}
        error={amountError}
        value={form.amount}
        onChange={(amount) => set({ amount })}
        required
      />
      <CurrencyField value={form.currency} onChange={(currency) => set({ currency })} />
      <ExpenseText
        label={t.finance.paidOn}
        input={{ type: 'date', dir: 'ltr' }}
        value={form.paidOn}
        onChange={(paidOn) => set({ paidOn })}
      />
      <ExpenseText
        label={t.finance.vendor}
        value={form.vendor}
        onChange={(vendor) => set({ vendor })}
      />
      <MethodSelect value={form.method} onChange={(method) => set({ method })} />
      <ExpenseText label={t.expenses.note} value={form.note} onChange={(note) => set({ note })} />
      <CheckField
        label={t.finance.recurringLabel}
        checked={form.recurring}
        onChange={(recurring) => set({ recurring })}
        hint={t.finance.recurringHint}
      />
    </div>
  );
}
