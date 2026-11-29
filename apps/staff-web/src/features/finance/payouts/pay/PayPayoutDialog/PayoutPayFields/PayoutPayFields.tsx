import { PAYMENT_METHODS, type PaymentMethod } from '@ab/catalog';
import { Field, Input, Select, t } from '@ab/web-kit';
import { paidAtDay } from '@/features/finance/payments';
import type { PayoutPayFieldsProps } from './PayoutPayFields.types';

export function PayoutPayFields({ form, set }: PayoutPayFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t.payments.method}>
        {(p) => (
          <Select
            {...p}
            value={form.method}
            onChange={(e) => set({ method: e.target.value as PaymentMethod })}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {t.enums.paymentMethod[m]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t.payments.paidAt}>
        {(p) => (
          <Input
            {...p}
            type="date"
            dir="ltr"
            max={paidAtDay()}
            value={form.day}
            onChange={(e) => set({ day: e.target.value })}
          />
        )}
      </Field>
      <Field label={t.payments.note}>
        {(p) => <Input {...p} value={form.note} onChange={(e) => set({ note: e.target.value })} />}
      </Field>
    </div>
  );
}
