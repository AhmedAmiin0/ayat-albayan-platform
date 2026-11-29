import { Field, Select, t } from '@ab/web-kit';
import { currencyOptions } from '@/features/finance/payments/record/RecordPaymentDialog/record-payment.helpers';
import type { CurrencyFieldProps } from './CurrencyField.types';

export function CurrencyField({ packageCurrency, value, onChange }: CurrencyFieldProps) {
  const hint =
    value === packageCurrency
      ? undefined
      : t.finance.convertedHint.replace('{currency}', packageCurrency);
  return (
    <Field label={t.payments.currency} hint={hint}>
      {(p) => (
        <Select
          {...p}
          className="max-w-[180px]"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {currencyOptions(packageCurrency).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
