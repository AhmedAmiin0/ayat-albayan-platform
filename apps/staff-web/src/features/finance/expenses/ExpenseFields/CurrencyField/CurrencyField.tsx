import { Field, Select, t } from '@ab/web-kit';
import { currencySymbol } from '@/features/finance/subscriptions';
import { EXPENSE_CURRENCIES } from '@/features/finance/expenses/ExpenseFields/expense-currencies';
import type { CurrencyFieldProps } from './CurrencyField.types';

export function CurrencyField({ value, onChange }: CurrencyFieldProps) {
  return (
    <Field label={t.expenses.currency}>
      {(p) => (
        <Select {...p} value={value} onChange={(e) => onChange(e.target.value)}>
          {EXPENSE_CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {`${currencySymbol(c)} (${c})`}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
