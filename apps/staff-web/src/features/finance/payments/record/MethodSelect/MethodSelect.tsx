import { PAYMENT_METHODS } from '@ab/catalog';
import { Field, Select, t } from '@ab/web-kit';
import type { MethodSelectProps } from './MethodSelect.types';
import { payMethodSchema } from './pay-method.schemas';

/** The manual payment methods a staff money form offers. */
export function MethodSelect({ value, onChange }: MethodSelectProps) {
  return (
    <Field label={t.payments.method}>
      {(p) => (
        <Select
          {...p}
          value={value}
          onChange={(e) => onChange(payMethodSchema.parse(e.target.value))}
        >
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
