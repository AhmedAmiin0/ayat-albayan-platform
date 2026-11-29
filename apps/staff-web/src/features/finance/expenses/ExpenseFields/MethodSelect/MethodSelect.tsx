import { PAYMENT_METHODS } from '@ab/catalog';
import { Field, Select, t } from '@ab/web-kit';
import type { ExpenseForm } from '@/features/finance/expenses/expense-form';
import type { MethodSelectProps } from './MethodSelect.types';

export function MethodSelect({ value, onChange }: MethodSelectProps) {
  return (
    <Field label={t.payments.method}>
      {(p) => (
        <Select
          {...p}
          value={value}
          onChange={(e) => onChange(e.target.value as ExpenseForm['method'])}
        >
          <option value="">—</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {t.enums.paymentMethod[m]}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
