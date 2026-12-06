import { formErrorText, t } from '@ab/web-kit';
import { MethodSelect, ReceiptField } from '@/features/finance/payments';
import { currencySymbol } from '@/features/finance/subscriptions';
import type { PayFieldsProps } from './PayFields.types';

/** The amount, method, day and note, then the receipt, each bound to the pay form. */
export function PayFields({ form, messages, today, dayHint }: PayFieldsProps) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <form.AppField name="amount">
          {(f) => (
            <f.TextField
              label={`${t.payments.amount} (${currencySymbol('EGP')})`}
              type="text"
              inputMode="decimal"
              dir="ltr"
              messages={messages}
              required
            />
          )}
        </form.AppField>
        <form.Field name="method">
          {(f) => <MethodSelect value={f.state.value} onChange={f.handleChange} />}
        </form.Field>
        <form.AppField name="day">
          {(f) => (
            <f.TextField
              type="date"
              dir="ltr"
              max={today}
              label={t.payments.paidAt}
              hint={dayHint}
            />
          )}
        </form.AppField>
        <form.AppField name="note">{(f) => <f.TextField label={t.payments.note} />}</form.AppField>
      </div>
      <p className="text-xs text-ink-3">{t.earnings.allocation}</p>
      <form.Field name="file">
        {(f) => (
          <ReceiptField
            file={f.state.value}
            onChange={f.handleChange}
            error={formErrorText(f.state.meta.errors, messages)}
          />
        )}
      </form.Field>
    </>
  );
}
