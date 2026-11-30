import { PAYMENT_METHODS } from '@ab/catalog';
import { Field, Input, Select, t } from '@ab/web-kit';
import { paidAtDay } from '@/features/finance/payments';
import { methodOr } from './method-or';
import type { PayStatementFieldsProps } from './PayStatementFields.types';

/** How and when the statement was paid, with an optional note. */
export function PayStatementFields(props: PayStatementFieldsProps) {
  const { method, setMethod, day, setDay, note, setNote } = props;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t.payments.method}>
        {(p) => (
          <Select
            {...p}
            value={method}
            onChange={(e) => setMethod(methodOr(e.target.value, method))}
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
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        )}
      </Field>
      <Field label={t.payments.note}>
        {(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
    </div>
  );
}
